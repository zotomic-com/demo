-- =============================================================================
-- Migration: fully DB-driven storefront (Storage-backed media, tracking logs,
-- editorial seed content). Safe to re-run.
-- =============================================================================

-- 1. Public Storage bucket for all site media (hero, logo, product, showcase)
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

-- 2. Storage RLS: public read, admin-only upload/update/delete through the browser
drop policy if exists "site_media_public_read" on storage.objects;
create policy "site_media_public_read" on storage.objects
  for select using (bucket_id = 'site-media');

drop policy if exists "site_media_admin_insert" on storage.objects;
create policy "site_media_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'site-media' and public.is_admin());

drop policy if exists "site_media_admin_update" on storage.objects;
create policy "site_media_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'site-media' and public.is_admin())
  with check (bucket_id = 'site-media' and public.is_admin());

drop policy if exists "site_media_admin_delete" on storage.objects;
create policy "site_media_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'site-media' and public.is_admin());

-- 3. Reviews & comments: allow editorial seed rows without a linked auth user.
--    Live user-submitted rows still require auth.uid() = user_id via RLS.
alter table public.reviews alter column user_id drop not null;
alter table public.product_comments alter column user_id drop not null;

-- 4. Tracking logs: anonymous/authenticated visitors may append rate-limited
--    events; only admins can read or delete them.
drop policy if exists "tracking_logs_public_insert" on public.tracking_logs;
create policy "tracking_logs_public_insert" on public.tracking_logs
  for insert to anon, authenticated
  with check (public.enforce_rate_limit('tracking_log', 120, 60));
