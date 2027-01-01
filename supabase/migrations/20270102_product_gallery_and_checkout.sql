-- =============================================================================
-- 20270102_product_gallery_and_checkout.sql
--
-- 1. Product gallery hardening:
--    - Normalize every product's `gallery` JSONB array so that the cover
--      `image` is the first entry, duplicates are removed and empty entries
--      are dropped. This keeps the admin multi-image editor and the product
--      page gallery (which renders every entry) in sync.
--    - Enforce that `gallery` is always a JSON array of strings, non-null.
--
-- 2. Checkout quantity controls are client-side bag state only (no new
--    columns required); order creation already persists the final quantities
--    through the `create_order_atomic` RPC.
-- =============================================================================

-- Normalize existing rows: cover image first, then the remaining gallery
-- entries in their original order, deduplicated and with empty strings removed.
with expanded as (
  select
    p.id,
    p.image,
    p.gallery,
    case
      when jsonb_typeof(p.gallery) = 'array' then p.gallery
      else '[]'::jsonb
    end as safe_gallery
  from public.products p
),
entries as (
  select id, image as value, 0 as ord, 0 as source
  from expanded
  where image <> ''
  union all
  select
    e.id,
    t.value,
    t.ord,
    1 as source
  from expanded e
  cross join lateral jsonb_array_elements_text(e.safe_gallery) with ordinality as t(value, ord)
  where t.value <> ''
),
deduped as (
  select id, value, min(source * 100000 + ord) as sort_key
  from entries
  group by id, value
),
rebuilt as (
  select
    id,
    coalesce(
      jsonb_agg(value order by sort_key),
      '[]'::jsonb
    ) as new_gallery
  from deduped
  group by id
)
update public.products p
set gallery = coalesce(r.new_gallery, '[]'::jsonb)
from expanded e
left join rebuilt r on r.id = e.id
where p.id = e.id
  and p.gallery is distinct from coalesce(r.new_gallery, '[]'::jsonb);

-- Ensure every product still has a non-null array (even if it had no entries).
update public.products
set gallery = '[]'::jsonb
where gallery is null or jsonb_typeof(gallery) <> 'array';

alter table public.products
  alter column gallery set default '[]'::jsonb,
  alter column gallery set not null;

alter table public.products
  drop constraint if exists products_gallery_is_string_array;

alter table public.products
  add constraint products_gallery_is_string_array
  check (
    jsonb_typeof(gallery) = 'array'
    and not jsonb_path_exists(gallery, '$[*] ? (@.type() != "string")')
  );

comment on column public.products.gallery is
  'Ordered product image URLs for the product page gallery. The cover image (products.image) should be the first entry.';
