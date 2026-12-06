-- Sakin Gizliliği: Her sakin yalnızca kendi atandığı daireyi, sakin bilgisini ve aidat/borç kaydını görebilir.
-- Yönetici (is_admin() = true) tüm apartman verilerini görmeye ve yönetmeye devam eder.

create or replace function public.my_apartment_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select apartment_id
  from public.user_profiles
  where user_id = auth.uid();
$$;

grant execute on function public.my_apartment_id() to authenticated;

-- Ortak kasa özetini bireysel daire borçlarını ifşa etmeden döndüren güvenli fonksiyon
create or replace function public.get_building_treasury_totals(
  p_year integer,
  p_month integer
)
returns table (
  total_dues_collected_all numeric,
  period_dues_collected numeric
)
language sql
stable
security definer
set search_path = public
as $$
  select
    coalesce(sum(amount_paid), 0) as total_dues_collected_all,
    coalesce(sum(amount_paid) filter (where period_year = p_year and period_month = p_month), 0) as period_dues_collected
  from public.dues_records;
$$;

grant execute on function public.get_building_treasury_totals(integer, integer) to authenticated;

-- 1. Daireler: Yönetici tümünü görür, Sakin sadece kendi dairesini görür
drop policy if exists "Read apartments" on public.apartments;
create policy "Read apartments"
  on public.apartments for select to authenticated
  using (public.is_admin() or id = public.my_apartment_id());

-- 2. Sakinler: Yönetici tümünü görür, Sakin sadece kendi dairesindeki kayıtları görür
drop policy if exists "Read residents" on public.residents;
create policy "Read residents"
  on public.residents for select to authenticated
  using (public.is_admin() or apartment_id = public.my_apartment_id());

-- 3. Aidat & Borçlar: Yönetici tümünü görür, Sakin sadece kendi dairesinin aidatlarını görür
drop policy if exists "Read dues records" on public.dues_records;
create policy "Read dues records"
  on public.dues_records for select to authenticated
  using (public.is_admin() or apartment_id = public.my_apartment_id());
