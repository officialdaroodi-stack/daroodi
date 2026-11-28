-- Existing products stay published. Editors can save unfinished products privately.
alter table public.products add column if not exists status text not null default 'published'
  check (status in ('draft', 'published'));
drop policy if exists "Public can view products" on public.products;
create policy "Public can view products" on public.products for select using (status = 'published');
drop policy if exists "Editors can view all products" on public.products;
create policy "Editors can view all products" on public.products for select to authenticated
using ((select private.can_edit_store_products()));
drop policy if exists "Editors can delete products" on public.products;
create policy "Editors can delete products" on public.products for delete to authenticated
using ((select private.can_edit_store_products()));

create or replace function private.can_edit_store_posts() returns boolean language sql stable
security definer set search_path = '' as $$
  select exists(select 1 from public.profiles where id = (select auth.uid())
    and role in ('super_admin','admin','dev_frontend','marketing_admin','product_editor'));
$$;
revoke all on function private.can_edit_store_posts() from public, anon;
grant execute on function private.can_edit_store_posts() to authenticated;
drop policy if exists "Editors can manage journal posts" on public.journal_posts;
create policy "Editors can manage journal posts" on public.journal_posts for all to authenticated
using ((select private.can_edit_store_posts())) with check ((select private.can_edit_store_posts()));
drop policy if exists "Editors can upload journal images" on storage.objects;
create policy "Editors can upload journal images" on storage.objects for insert to authenticated
with check (bucket_id = 'products' and (storage.foldername(name))[1] = 'journal' and (select private.can_edit_store_posts()));

-- These settings contain only information intentionally served to visitors.
drop policy if exists "Read storefront settings" on public.site_settings;
create policy "Read storefront settings" on public.site_settings for select
using (key in ('tracking', 'catalog_facebook', 'catalog_tiktok'));

create or replace function private.can_manage_store_finance() returns boolean language sql stable
security definer set search_path = '' as $$
  select exists(select 1 from public.profiles where id = (select auth.uid())
    and role in ('super_admin','admin','finance_manager'));
$$;
revoke all on function private.can_manage_store_finance() from public, anon;
grant execute on function private.can_manage_store_finance() to authenticated;
drop policy if exists "Read commissions" on public.commissions;
create policy "Read commissions" on public.commissions for select to authenticated
using (recipient_id = (select auth.uid()) or (select private.can_manage_store_finance()));
drop policy if exists "Read payouts" on public.payouts;
create policy "Read payouts" on public.payouts for select to authenticated
using (recipient_id = (select auth.uid()) or (select private.can_manage_store_finance()));

-- Only a pending commission may be decided, by an authorized finance user.
create or replace function public.decide_store_commission(commission_id text, decision text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.can_manage_store_finance() or decision not in ('approved', 'rejected') or decision is null then
    raise exception 'Invalid commission decision';
  end if;
  update public.commissions set status = decision, approved_by = auth.uid()
    where id = commission_id and status = 'pending_approval';
  if not found then raise exception 'This commission is no longer pending'; end if;
end;
$$;
revoke all on function public.decide_store_commission(text,text) from public, anon;
grant execute on function public.decide_store_commission(text,text) to authenticated;

-- Aggregate in the database so totals include every record, even beyond the REST page limit.
create or replace function public.store_sales_report(start_date date, end_date date)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select case when private.can_manage_store_finance() then jsonb_build_object(
    'months', coalesce((select jsonb_agg(to_jsonb(m) order by m.month, m.currency) from (
      select to_char(created_at at time zone 'UTC','YYYY-MM') as month, currency,
             count(*) orders, sum(grand_total) sales from public.orders
      where payment_status = 'paid' and status <> 'cancelled'
        and created_at >= (start_date::timestamp at time zone 'UTC') and created_at < (end_date::timestamp at time zone 'UTC')
      group by 1, 2) m), '[]'::jsonb),
    'approved', (select coalesce(sum(commission_amount),0) from public.commissions where status = 'approved'),
    'pending', (select count(*) from public.commissions where status = 'pending_approval'),
    'payouts', coalesce((select jsonb_agg(to_jsonb(p)) from (
       select currency,sum(amount) amount from public.payouts where status = 'completed' group by currency) p),'[]'::jsonb)
  ) end;
$$;
revoke all on function public.store_sales_report(date,date) from public, anon;
grant execute on function public.store_sales_report(date,date) to authenticated;

create or replace function public.store_partner_commission_total(commission_status text)
returns numeric language sql stable security invoker set search_path = '' as $$
  select coalesce(sum(commission_amount),0) from public.commissions
  where recipient_id = (select auth.uid()) and status = commission_status;
$$;
revoke all on function public.store_partner_commission_total(text) from public, anon;
grant execute on function public.store_partner_commission_total(text) to authenticated;

create or replace function public.record_store_payment_status(order_key text, previous_status text, new_status text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.can_manage_store_finance() or new_status is null or new_status not in ('paid','unpaid','refunded') then
    raise exception 'Permission or payment status invalid';
  end if;
  update public.orders set payment_status = new_status, updated_at = now()
    where id = order_key and payment_status = previous_status;
  if not found then raise exception 'Payment status has changed. Refresh the order.'; end if;
end;
$$;
revoke all on function public.record_store_payment_status(text,text,text) from public, anon;
grant execute on function public.record_store_payment_status(text,text,text) to authenticated;
