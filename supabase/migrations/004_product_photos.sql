-- Product photos are public storefront assets. Only product staff may add them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('products', 'products', true, 12582912,
        array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'])
on conflict (id) do nothing;

-- Read the signed-in user's role without depending on profile visibility policies.
create schema if not exists private;
create or replace function private.can_edit_store_products()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid())
      and role in ('super_admin', 'admin', 'product_manager', 'product_editor', 'dev_frontend')
  );
$$;
revoke all on function private.can_edit_store_products() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.can_edit_store_products() to authenticated;

drop policy if exists "Product staff can upload gallery photos" on storage.objects;
create policy "Product staff can upload gallery photos" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'products' and (storage.foldername(name))[1] = 'gallery'
  and (select private.can_edit_store_products())
);

drop policy if exists "Product staff can add products" on public.products;
create policy "Product staff can add products" on public.products for insert to authenticated
with check ((select private.can_edit_store_products()));

drop policy if exists "Product staff can edit products" on public.products;
create policy "Product staff can edit products" on public.products for update to authenticated
using ((select private.can_edit_store_products()))
with check ((select private.can_edit_store_products()));
