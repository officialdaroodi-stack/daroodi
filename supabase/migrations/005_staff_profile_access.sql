-- The existing admin policy reads profiles while checking access to profiles.
-- Resolve only the current user's admin status outside that recursive policy.
create schema if not exists private;
create or replace function private.is_store_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role in ('super_admin', 'admin')
  );
$$;
revoke all on function private.is_store_admin() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_store_admin() to authenticated;

drop policy if exists "Admins can view all profiles" on public.profiles;
create policy "Admins can view all profiles" on public.profiles
for all to authenticated
using ((select private.is_store_admin()))
with check ((select private.is_store_admin()));
