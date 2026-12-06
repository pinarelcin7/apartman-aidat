-- Faz 1: Rol Yetkilendirme (Yönetici / Sakin), Apartman Ayarları, Aylık Kasa ve Fatura Arşivi

-- 1. Apartman Genel Ayarları (Konum ve Devreden Bakiye)
create table if not exists public.building_settings (
  id integer primary key default 1 check (id = 1),
  building_name text not null default 'Apartmanım',
  city text not null default 'İstanbul',
  district text not null default 'Kadıköy',
  opening_balance numeric(12, 2) not null default 0,
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_building_settings_updated_at on public.building_settings;
create trigger trg_building_settings_updated_at
before update on public.building_settings
for each row execute function public.set_updated_at();

insert into public.building_settings (id, building_name, city, district, opening_balance)
values (1, 'Örnek Apartmanı', 'İstanbul', 'Kadıköy', 0)
on conflict (id) do nothing;

-- 2. Kullanıcı Profilleri ve Rolleri (yonetici / sakin)
create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  role text not null default 'sakin' check (role in ('yonetici', 'sakin')),
  apartment_id uuid references public.apartments(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_user_profiles_updated_at on public.user_profiles;
create trigger trg_user_profiles_updated_at
before update on public.user_profiles
for each row execute function public.set_updated_at();

-- Yönetici kontrol fonksiyonu (RLS içinde kullanılır)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_profiles
    where user_id = auth.uid()
      and role = 'yonetici'
  );
$$;

-- Giriş yapan kullanıcının profilini otomatik oluştur / getir.
-- Sistemde henüz hiç yönetici yoksa ilk giriş yapan kullanıcıyı otomatik 'yonetici' yapar.
create or replace function public.ensure_my_profile()
returns public.user_profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_profile public.user_profiles;
  v_has_admin boolean;
begin
  if v_uid is null then
    raise exception 'Oturum bulunamadı.';
  end if;

  select * into v_profile from public.user_profiles where user_id = v_uid;
  if found then
    return v_profile;
  end if;

  select email into v_email from auth.users where id = v_uid;
  select exists (select 1 from public.user_profiles where role = 'yonetici') into v_has_admin;

  insert into public.user_profiles (user_id, email, role)
  values (v_uid, coalesce(v_email, ''), case when v_has_admin then 'sakin' else 'yonetici' end)
  returning * into v_profile;

  return v_profile;
end;
$$;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.ensure_my_profile() to authenticated;

-- 3. Kasa Hareketleri (Giderler, Tadilat/Tamirat Harcamaları, Ek Gelirler ve Faturalar)
create table if not exists public.cash_transactions (
  id uuid primary key default gen_random_uuid(),
  tx_type text not null check (tx_type in ('gider', 'ek_gelir')),
  category text not null default 'yonetim_diger',
  title text not null,
  vendor_name text,
  amount numeric(10, 2) not null check (amount > 0),
  tx_date date not null default current_date,
  period_year integer not null check (period_year between 2000 and 2100),
  period_month integer not null check (period_month between 1 and 12),
  payment_method text check (payment_method in ('nakit', 'havale_eft', 'kredi_karti', 'otomatik')),
  invoice_path text,
  invoice_name text,
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_cash_tx_period on public.cash_transactions(period_year, period_month);
create index if not exists idx_cash_tx_type on public.cash_transactions(tx_type);

drop trigger if exists trg_cash_transactions_updated_at on public.cash_transactions;
create trigger trg_cash_transactions_updated_at
before update on public.cash_transactions
for each row execute function public.set_updated_at();

-- 4. RLS Politikaları (Okuma: Tüm giriş yapmış kullanıcılar | Yazma/Silme: Sadece Yönetici)
alter table public.building_settings enable row level security;
alter table public.user_profiles enable row level security;
alter table public.cash_transactions enable row level security;

-- building_settings
drop policy if exists "Read building settings" on public.building_settings;
create policy "Read building settings"
  on public.building_settings for select to authenticated using (true);

drop policy if exists "Manage building settings" on public.building_settings;
create policy "Manage building settings"
  on public.building_settings for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- user_profiles
drop policy if exists "Read profiles" on public.user_profiles;
create policy "Read profiles"
  on public.user_profiles for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Manage profiles" on public.user_profiles;
create policy "Manage profiles"
  on public.user_profiles for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- cash_transactions
drop policy if exists "Read cash transactions" on public.cash_transactions;
create policy "Read cash transactions"
  on public.cash_transactions for select to authenticated using (true);

drop policy if exists "Manage cash transactions" on public.cash_transactions;
create policy "Manage cash transactions"
  on public.cash_transactions for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Mevcut tablolarda yazma yetkisini yalnızca yöneticiye kısıtla
drop policy if exists "Allow authenticated access to apartments" on public.apartments;
drop policy if exists "Read apartments" on public.apartments;
drop policy if exists "Manage apartments" on public.apartments;
create policy "Read apartments" on public.apartments for select to authenticated using (true);
create policy "Manage apartments" on public.apartments for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Allow authenticated access to residents" on public.residents;
drop policy if exists "Read residents" on public.residents;
drop policy if exists "Manage residents" on public.residents;
create policy "Read residents" on public.residents for select to authenticated using (true);
create policy "Manage residents" on public.residents for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Allow authenticated access to dues_records" on public.dues_records;
drop policy if exists "Read dues records" on public.dues_records;
drop policy if exists "Manage dues records" on public.dues_records;
create policy "Read dues records" on public.dues_records for select to authenticated using (true);
create policy "Manage dues records" on public.dues_records for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant select, insert, update, delete on table public.building_settings to authenticated;
grant select, insert, update, delete on table public.user_profiles to authenticated;
grant select, insert, update, delete on table public.cash_transactions to authenticated;

-- 5. Fatura Dosyaları için Supabase Storage Bucket ('invoices')
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'invoices',
  'invoices',
  false,
  10485760,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

drop policy if exists "Authenticated users can read invoices" on storage.objects;
create policy "Authenticated users can read invoices"
  on storage.objects for select to authenticated
  using (bucket_id = 'invoices');

drop policy if exists "Admins can upload invoices" on storage.objects;
create policy "Admins can upload invoices"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'invoices' and public.is_admin());

drop policy if exists "Admins can update invoices" on storage.objects;
create policy "Admins can update invoices"
  on storage.objects for update to authenticated
  using (bucket_id = 'invoices' and public.is_admin());

drop policy if exists "Admins can delete invoices" on storage.objects;
create policy "Admins can delete invoices"
  on storage.objects for delete to authenticated
  using (bucket_id = 'invoices' and public.is_admin());
