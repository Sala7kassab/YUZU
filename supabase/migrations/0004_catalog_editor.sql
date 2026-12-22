-- Supabase Auth: app_metadata is assigned by an operator, never user_metadata.
grant insert on public.products to authenticated;
drop policy if exists catalog_editor_insert on public.products;
create policy catalog_editor_insert on public.products for insert to authenticated
with check ((select auth.jwt()) -> 'app_metadata' ->> 'yuzu_catalog' = 'editor');
