-- =============================================================================
-- Material Flask / Zotomic Store — Production Supabase Schema
-- Enforces: Strict Row Level Security (RLS), PII Isolation, Role Protection,
-- DevTools Tamper Resistance, Atomic Stock/Price Orders, and DB Rate Limiting
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Core Profiles (linked 1:1 with auth.users)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  name text not null default '',
  phone text not null default '',
  address text not null default '',
  city text not null default '',
  postal_code text not null default '',
  country text not null default '',
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles(role);

-- Safe admin helper (reads locked profiles table, never trusts JWT user_metadata)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Updated-at trigger helper
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Always assign 'customer' role on public signup regardless of client payload
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name, role)
  values (
    new.id,
    lower(new.email),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1)),
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Block non-admins from elevating their own role via DevTools / REST API.
-- SECURITY INVOKER so current_user reflects the caller: browser clients run as
-- anon / authenticated and are blocked unless already admin, while trusted
-- server-side tooling (service_role via the secret key, or postgres in the SQL
-- editor / Management API, e.g. scripts/setup-admin.mjs) may assign roles.
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.id is distinct from old.id then
    raise exception 'Operation not permitted';
  end if;
  if new.role is distinct from old.role
     and current_user not in ('service_role', 'postgres', 'supabase_admin')
     and not public.is_admin() then
    raise exception 'Operation not permitted';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_profiles_prevent_role_escalation on public.profiles;
create trigger trg_profiles_prevent_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_role_escalation();

-- -----------------------------------------------------------------------------
-- 2. Sliding-Window Rate Limiter Table + RPC
-- -----------------------------------------------------------------------------
create table if not exists public.rate_limits (
  bucket text not null,
  subject text not null,
  hit_count integer not null default 1,
  window_start timestamptz not null default now(),
  primary key (bucket, subject)
);

create or replace function public.enforce_rate_limit(
  p_bucket text,
  p_max_hits integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_subject text;
  v_now timestamptz := now();
  v_row public.rate_limits%rowtype;
begin
  v_subject := coalesce(auth.uid()::text, current_setting('request.headers', true)::jsonb ->> 'x-forwarded-for', 'anon');
  v_subject := left(v_subject, 128);

  select * into v_row
  from public.rate_limits
  where bucket = p_bucket and subject = v_subject
  for update;

  if not found or v_row.window_start + make_interval(secs => p_window_seconds) <= v_now then
    insert into public.rate_limits (bucket, subject, hit_count, window_start)
    values (p_bucket, v_subject, 1, v_now)
    on conflict (bucket, subject)
    do update set hit_count = 1, window_start = v_now;
    return true;
  end if;

  if v_row.hit_count >= p_max_hits then
    raise exception 'RATE_LIMIT_EXCEEDED';
  end if;

  update public.rate_limits
  set hit_count = hit_count + 1
  where bucket = p_bucket and subject = v_subject;

  return true;
end;
$$;

-- -----------------------------------------------------------------------------
-- 3. Products & Catalog
-- -----------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null check (char_length(name) between 1 and 140),
  category text not null check (char_length(category) between 1 and 60),
  sku text not null unique check (char_length(sku) between 1 and 64),
  price numeric(10, 2) not null check (price >= 0),
  cost numeric(10, 2) not null default 0 check (cost >= 0),
  stock integer not null default 0 check (stock >= 0),
  short_description text not null default '',
  description text not null default '',
  image text not null default '',
  gallery jsonb not null default '[]'::jsonb
    check (
      jsonb_typeof(gallery) = 'array'
      and not jsonb_path_exists(gallery, '$[*] ? (@.type() != "string")')
    ),
  finishes jsonb not null default '[]'::jsonb,
  sizes jsonb not null default '[]'::jsonb,
  specs jsonb not null default '[]'::jsonb,
  featured boolean not null default false,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_published on public.products(published, featured);

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 4. Wishlists (strictly private per user)
-- -----------------------------------------------------------------------------
create table if not exists public.wishlists (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

-- -----------------------------------------------------------------------------
-- 5. Product Reviews & Threaded Comments
-- -----------------------------------------------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  author_name text not null check (char_length(author_name) between 1 and 80),
  rating integer not null check (rating between 1 and 5),
  title text not null check (char_length(title) between 1 and 120),
  body text not null check (char_length(body) between 1 and 2000),
  verified_purchase boolean not null default false,
  helpful_count integer not null default 0 check (helpful_count >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_reviews_product on public.reviews(product_id, created_at desc);

create table if not exists public.product_comments (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  parent_id uuid references public.product_comments(id) on delete cascade,
  author_name text not null check (char_length(author_name) between 1 and 80),
  is_admin boolean not null default false,
  body text not null check (char_length(body) between 1 and 1500),
  created_at timestamptz not null default now()
);

create index if not exists idx_comments_product on public.product_comments(product_id, created_at asc);

-- -----------------------------------------------------------------------------
-- 6. Payment Gateways (public metadata only — NEVER store API secrets here!)
-- -----------------------------------------------------------------------------
create table if not exists public.payment_gateways (
  id text primary key check (id in ('paypal', 'stripe', 'bkash', 'nagad', 'cod')),
  name text not null check (char_length(name) between 1 and 80),
  description text not null default '',
  published boolean not null default false,
  mode text not null default 'sandbox' check (mode in ('sandbox', 'live')),
  account_label text not null default '',
  account_value text not null default '',
  instructions text not null default '',
  extra_fee numeric(10, 2) not null default 0 check (extra_fee >= 0),
  requires_trx_id boolean not null default false,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_gateways_updated_at on public.payment_gateways;
create trigger trg_gateways_updated_at
  before update on public.payment_gateways
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 7. Delivery Partners
-- -----------------------------------------------------------------------------
create table if not exists public.delivery_partners (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  fee numeric(10, 2) not null default 0 check (fee >= 0),
  eta text not null default '',
  coverage text not null default '',
  tracking_url_template text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_delivery_updated_at on public.delivery_partners;
create trigger trg_delivery_updated_at
  before update on public.delivery_partners
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 8. Orders, Line Items & Timeline
-- -----------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  tracking_code text not null unique,
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null check (char_length(customer_name) between 1 and 120),
  customer_email text not null check (char_length(customer_email) between 3 and 160),
  customer_phone text not null check (char_length(customer_phone) between 4 and 40),
  shipping_address text not null check (char_length(shipping_address) between 3 and 300),
  shipping_city text not null default '',
  shipping_postal_code text not null default '',
  shipping_country text not null default '',
  notes text not null default '',
  subtotal numeric(10, 2) not null check (subtotal >= 0),
  delivery_fee numeric(10, 2) not null default 0 check (delivery_fee >= 0),
  payment_fee numeric(10, 2) not null default 0 check (payment_fee >= 0),
  total numeric(10, 2) not null check (total >= 0),
  total_cost numeric(10, 2) not null default 0 check (total_cost >= 0),
  payment_method text not null references public.payment_gateways(id),
  payment_method_name text not null,
  payment_reference text not null default '',
  delivery_partner_id uuid references public.delivery_partners(id) on delete set null,
  delivery_partner_name text not null,
  status text not null default 'new' check (status in ('new', 'pending', 'processing', 'shipped', 'delivered', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_user on public.orders(user_id, created_at desc);
create index if not exists idx_orders_status on public.orders(status, created_at desc);

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.handle_updated_at();

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  name text not null,
  image text not null default '',
  finish_id text not null default '',
  finish_name text not null default '',
  size_label text not null default '',
  unit_price numeric(10, 2) not null check (unit_price >= 0),
  unit_cost numeric(10, 2) not null default 0 check (unit_cost >= 0),
  qty integer not null check (qty between 1 and 100)
);

create index if not exists idx_order_items_order on public.order_items(order_id);

create table if not exists public.order_timeline (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_order_timeline_order on public.order_timeline(order_id, created_at asc);

-- -----------------------------------------------------------------------------
-- 9. Site CMS Settings & Tracking Logs
-- -----------------------------------------------------------------------------
create table if not exists public.site_settings (
  key text primary key check (key in ('landing_cms', 'header_cms', 'footer_cms', 'tracking_config')),
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_site_settings_updated_at on public.site_settings;
create trigger trg_site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.handle_updated_at();

create table if not exists public.tracking_logs (
  id uuid primary key default gen_random_uuid(),
  channel text not null check (channel in ('GTM', 'Meta Pixel', 'TikTok Pixel')),
  event_name text not null check (char_length(event_name) between 1 and 64),
  detail text not null default '' check (char_length(detail) <= 300),
  created_at timestamptz not null default now()
);

-- =============================================================================
-- 10. Row Level Security (RLS) — ZERO trust for client / DevTools
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.rate_limits enable row level security;
alter table public.products enable row level security;
alter table public.wishlists enable row level security;
alter table public.reviews enable row level security;
alter table public.product_comments enable row level security;
alter table public.payment_gateways enable row level security;
alter table public.delivery_partners enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_timeline enable row level security;
alter table public.site_settings enable row level security;
alter table public.tracking_logs enable row level security;

-- rate_limits: locked completely (only SECURITY DEFINER RPC accesses it)
create policy "rate_limits_deny_all" on public.rate_limits
  for all using (false) with check (false);

-- profiles: strict PII isolation — own row or admin only
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (auth.uid() = id or public.is_admin());
create policy "profiles_update_own_or_admin" on public.profiles
  for update using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());
create policy "profiles_delete_admin" on public.profiles
  for delete using (public.is_admin());

-- products: public reads published only; ONLY admin can create/update/delete
create policy "products_select_published_or_admin" on public.products
  for select using (published = true or public.is_admin());
create policy "products_admin_insert" on public.products
  for insert with check (public.is_admin());
create policy "products_admin_update" on public.products
  for update using (public.is_admin()) with check (public.is_admin());
create policy "products_admin_delete" on public.products
  for delete using (public.is_admin());

-- wishlists: strictly private per user
create policy "wishlists_own_select" on public.wishlists
  for select using (auth.uid() = user_id);
create policy "wishlists_own_insert" on public.wishlists
  for insert with check (auth.uid() = user_id);
create policy "wishlists_own_delete" on public.wishlists
  for delete using (auth.uid() = user_id);

-- reviews: public read; authenticated users create own; owner/admin delete
create policy "reviews_public_select" on public.reviews
  for select using (true);
create policy "reviews_auth_insert" on public.reviews
  for insert with check (
    auth.uid() = user_id
    and public.enforce_rate_limit('review_create', 5, 300)
  );
create policy "reviews_owner_or_admin_delete" on public.reviews
  for delete using (auth.uid() = user_id or public.is_admin());

-- comments: public read; authenticated users insert (is_admin forced false for non-admins)
create policy "comments_public_select" on public.product_comments
  for select using (true);
create policy "comments_auth_insert" on public.product_comments
  for insert with check (
    auth.uid() = user_id
    and (is_admin = false or public.is_admin())
    and public.enforce_rate_limit('comment_create', 10, 300)
  );
create policy "comments_owner_or_admin_delete" on public.product_comments
  for delete using (auth.uid() = user_id or public.is_admin());

-- payment_gateways: public reads published only; ONLY admin edits/publishes/hides
create policy "gateways_select_published_or_admin" on public.payment_gateways
  for select using (published = true or public.is_admin());
create policy "gateways_admin_write" on public.payment_gateways
  for all using (public.is_admin()) with check (public.is_admin());

-- delivery_partners: public reads active only; ONLY admin edits
create policy "delivery_select_active_or_admin" on public.delivery_partners
  for select using (active = true or public.is_admin());
create policy "delivery_admin_write" on public.delivery_partners
  for all using (public.is_admin()) with check (public.is_admin());

-- orders: NO user can ever view another user's orders
create policy "orders_select_own_or_admin" on public.orders
  for select using (auth.uid() = user_id or public.is_admin());
create policy "orders_admin_update" on public.orders
  for update using (public.is_admin()) with check (public.is_admin());
create policy "orders_admin_delete" on public.orders
  for delete using (public.is_admin());

-- order_items: inherits parent order privacy
create policy "order_items_select_own_or_admin" on public.order_items
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and (o.user_id = auth.uid() or public.is_admin())
    )
  );
create policy "order_items_admin_write" on public.order_items
  for all using (public.is_admin()) with check (public.is_admin());

-- order_timeline: inherits parent order privacy
create policy "order_timeline_select_own_or_admin" on public.order_timeline
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and (o.user_id = auth.uid() or public.is_admin())
    )
  );
create policy "order_timeline_admin_write" on public.order_timeline
  for all using (public.is_admin()) with check (public.is_admin());

-- site_settings: public read for CMS; ONLY admin can update/insert/delete
create policy "site_settings_public_read" on public.site_settings
  for select using (true);
create policy "site_settings_admin_write" on public.site_settings
  for all using (public.is_admin()) with check (public.is_admin());

-- tracking_logs: ONLY admin reads/deletes; visitors may append rate-limited events
create policy "tracking_logs_admin_select" on public.tracking_logs
  for select using (public.is_admin());
create policy "tracking_logs_admin_delete" on public.tracking_logs
  for delete using (public.is_admin());
create policy "tracking_logs_public_insert" on public.tracking_logs
  for insert to anon, authenticated
  with check (public.enforce_rate_limit('tracking_log', 120, 60));

-- =============================================================================
-- 10b. Supabase Storage — public site media bucket with admin-only writes
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-media',
  'site-media',
  true,
  10485760,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "site_media_public_read" on storage.objects
  for select using (bucket_id = 'site-media');
create policy "site_media_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'site-media' and public.is_admin());
create policy "site_media_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'site-media' and public.is_admin())
  with check (bucket_id = 'site-media' and public.is_admin());
create policy "site_media_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'site-media' and public.is_admin());

-- =============================================================================
-- 11. Secure Server-Side RPCs (Tamper-Proof Checkout, Helpful Vote, Tracking)
-- =============================================================================

-- Public catalog view hiding internal wholesale cost from non-admins
create or replace view public.catalog_public as
select
  id, slug, name, category, sku, price, stock,
  short_description, description, image, gallery,
  finishes, sizes, specs, featured, published, created_at
from public.products
where published = true;

grant select on public.catalog_public to anon, authenticated;

-- Rate-limited helpful vote increment
create or replace function public.vote_review_helpful(p_review_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  perform public.enforce_rate_limit('review_helpful', 30, 60);
  update public.reviews
  set helpful_count = helpful_count + 1
  where id = p_review_id
  returning helpful_count into v_count;
  return coalesce(v_count, 0);
end;
$$;

-- Safe non-PII public order tracking lookup (rate-limited)
create or replace function public.track_order_public(p_query text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_timeline jsonb;
begin
  perform public.enforce_rate_limit('order_track', 20, 60);

  select * into v_order
  from public.orders
  where upper(order_number) = upper(trim(p_query))
     or upper(tracking_code) = upper(trim(p_query))
  limit 1;

  if not found then
    return null;
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object('status', status, 'note', note, 'timestamp', created_at)
    order by created_at asc
  ), '[]'::jsonb)
  into v_timeline
  from public.order_timeline
  where order_id = v_order.id;

  return jsonb_build_object(
    'orderNumber', v_order.order_number,
    'trackingCode', v_order.tracking_code,
    'deliveryPartnerName', v_order.delivery_partner_name,
    'paymentMethodName', v_order.payment_method_name,
    'status', v_order.status,
    'timeline', v_timeline
  );
end;
$$;

-- Atomic tamper-proof checkout (computes prices, costs, fees, stock server-side!)
create or replace function public.create_order_atomic(
  p_customer jsonb,
  p_payment_method text,
  p_payment_reference text,
  p_delivery_partner_id uuid,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_gw public.payment_gateways%rowtype;
  v_dp public.delivery_partners%rowtype;
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty integer;
  v_size_label text;
  v_unit_price numeric(10, 2);
  v_unit_cost numeric(10, 2);
  v_subtotal numeric(10, 2) := 0;
  v_total_cost numeric(10, 2) := 0;
  v_total numeric(10, 2) := 0;
  v_order_id uuid;
  v_order_num text;
  v_tracking text;
begin
  perform public.enforce_rate_limit('checkout_order', 6, 300);

  select * into v_gw
  from public.payment_gateways
  where id = p_payment_method and published = true;
  if not found then
    raise exception 'PAYMENT_UNAVAILABLE';
  end if;

  select * into v_dp
  from public.delivery_partners
  where id = p_delivery_partner_id and active = true;
  if not found then
    raise exception 'DELIVERY_UNAVAILABLE';
  end if;

  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'EMPTY_BAG';
  end if;

  if v_gw.requires_trx_id and coalesce(trim(p_payment_reference), '') = '' then
    raise exception 'PAYMENT_REFERENCE_REQUIRED';
  end if;

  v_order_num := 'MF-' || (1000 + floor(random() * 8999)::int)::text;
  v_tracking := 'TRK-' || (100000 + floor(random() * 899999)::int)::text;

  -- Pre-validate stock & authoritative pricing
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := greatest(1, least(100, coalesce((v_item ->> 'qty')::int, 1)));
    v_size_label := coalesce(v_item ->> 'sizeLabel', '');

    select * into v_product
    from public.products
    where id = (v_item ->> 'productId')::uuid and published = true
    for update;

    if not found then
      raise exception 'PRODUCT_UNAVAILABLE';
    end if;
    if v_product.stock < v_qty then
      raise exception 'INSUFFICIENT_STOCK';
    end if;

    v_unit_price := v_product.price;
    v_unit_cost := v_product.cost;

    -- Match variant size pricing strictly from server JSON
    if jsonb_typeof(v_product.sizes) = 'array' then
      select
        coalesce((sz ->> 'price')::numeric, v_product.price),
        coalesce((sz ->> 'cost')::numeric, v_product.cost)
      into v_unit_price, v_unit_cost
      from jsonb_array_elements(v_product.sizes) sz
      where sz ->> 'label' = v_size_label
      limit 1;
    end if;

    v_subtotal := v_subtotal + (v_unit_price * v_qty);
    v_total_cost := v_total_cost + (v_unit_cost * v_qty);
  end loop;

  v_total := v_subtotal + v_dp.fee + v_gw.extra_fee;

  insert into public.orders (
    order_number, tracking_code, user_id,
    customer_name, customer_email, customer_phone,
    shipping_address, shipping_city, shipping_postal_code, shipping_country, notes,
    subtotal, delivery_fee, payment_fee, total, total_cost,
    payment_method, payment_method_name, payment_reference,
    delivery_partner_id, delivery_partner_name, status
  )
  values (
    v_order_num, v_tracking, auth.uid(),
    left(trim(coalesce(p_customer ->> 'name', '')), 120),
    left(lower(trim(coalesce(p_customer ->> 'email', ''))), 160),
    left(trim(coalesce(p_customer ->> 'phone', '')), 40),
    left(trim(coalesce(p_customer ->> 'address', '')), 300),
    left(trim(coalesce(p_customer ->> 'city', '')), 80),
    left(trim(coalesce(p_customer ->> 'postalCode', '')), 30),
    left(trim(coalesce(p_customer ->> 'country', '')), 80),
    left(trim(coalesce(p_customer ->> 'notes', '')), 400),
    v_subtotal, v_dp.fee, v_gw.extra_fee, v_total, v_total_cost,
    v_gw.id, v_gw.name, left(trim(coalesce(p_payment_reference, '')), 120),
    v_dp.id, v_dp.name, 'new'
  )
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := greatest(1, least(100, coalesce((v_item ->> 'qty')::int, 1)));
    v_size_label := coalesce(v_item ->> 'sizeLabel', '');

    select * into v_product
    from public.products
    where id = (v_item ->> 'productId')::uuid;

    v_unit_price := v_product.price;
    v_unit_cost := v_product.cost;

    if jsonb_typeof(v_product.sizes) = 'array' then
      select
        coalesce((sz ->> 'price')::numeric, v_product.price),
        coalesce((sz ->> 'cost')::numeric, v_product.cost)
      into v_unit_price, v_unit_cost
      from jsonb_array_elements(v_product.sizes) sz
      where sz ->> 'label' = v_size_label
      limit 1;
    end if;

    insert into public.order_items (
      order_id, product_id, name, image,
      finish_id, finish_name, size_label,
      unit_price, unit_cost, qty
    )
    values (
      v_order_id, v_product.id, v_product.name, v_product.image,
      left(coalesce(v_item ->> 'finishId', ''), 40),
      left(coalesce(v_item ->> 'finishName', ''), 80),
      left(v_size_label, 60),
      v_unit_price, v_unit_cost, v_qty
    );

    update public.products
    set stock = stock - v_qty
    where id = v_product.id;
  end loop;

  insert into public.order_timeline (order_id, status, note)
  values (v_order_id, 'new', 'Order placed via ' || v_gw.name || '.');

  return jsonb_build_object(
    'id', v_order_id,
    'orderNumber', v_order_num,
    'trackingCode', v_tracking,
    'subtotal', v_subtotal,
    'deliveryFee', v_dp.fee,
    'paymentFee', v_gw.extra_fee,
    'total', v_total,
    'status', 'new'
  );
end;
$$;
