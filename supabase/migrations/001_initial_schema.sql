-- Apartman Aidat Yönetimi - İlk Veritabanı Şeması
-- Bu dosyayı Supabase Dashboard -> SQL Editor üzerinden çalıştırabilirsiniz.

-- Ortak updated_at tetikleyici fonksiyonu
create or replace function public.set_updated_at()
returns trigger
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$
language plpgsql;

-- 1. Daireler Tablosu
create table if not exists public.apartments (
  id uuid primary key default gen_random_uuid(),
  block text not null default 'A',
  floor integer not null default 1,
  door_number text not null,
  apartment_type text not null default '3+1',
  area_sqm numeric(8, 2),
  share_ratio numeric(6, 2) not null default 1.00,
  monthly_dues numeric(10, 2) not null default 0,
  is_occupied boolean not null default true,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint apartments_block_door_unique unique (block, door_number)
);

drop trigger if exists trg_apartments_updated_at on public.apartments;
create trigger trg_apartments_updated_at
before update on public.apartments
for each row execute function public.set_updated_at();

-- 2. Sakinler Tablosu (Malik ve Kiracılar)
create table if not exists public.residents (
  id uuid primary key default gen_random_uuid(),
  apartment_id uuid not null references public.apartments(id) on delete cascade,
  full_name text not null,
  role text not null check (role in ('malik', 'kiraci')),
  phone text,
  email text,
  identity_no text,
  move_in_date date,
  move_out_date date,
  is_active boolean not null default true,
  is_primary_contact boolean not null default true,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_residents_apartment_id on public.residents(apartment_id);
create index if not exists idx_residents_is_active on public.residents(is_active);

drop trigger if exists trg_residents_updated_at on public.residents;
create trigger trg_residents_updated_at
before update on public.residents
for each row execute function public.set_updated_at();

-- 3. Aidat Tahakkuk ve Ödeme Kayıtları
create table if not exists public.dues_records (
  id uuid primary key default gen_random_uuid(),
  apartment_id uuid not null references public.apartments(id) on delete cascade,
  period_year integer not null check (period_year between 2000 and 2100),
  period_month integer not null check (period_month between 1 and 12),
  title text not null default 'Aylık Aidat',
  amount_due numeric(10, 2) not null check (amount_due >= 0),
  amount_paid numeric(10, 2) not null default 0 check (amount_paid >= 0),
  due_date date not null,
  paid_at timestamptz,
  payment_method text check (payment_method in ('nakit', 'havale_eft', 'kredi_karti', 'otomatik')),
  status text not null default 'bekliyor' check (status in ('bekliyor', 'kismi', 'odendi', 'gecikti')),
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint dues_records_unique_period unique (apartment_id, period_year, period_month, title)
);

create index if not exists idx_dues_records_apartment_id on public.dues_records(apartment_id);
create index if not exists idx_dues_records_period on public.dues_records(period_year, period_month);
create index if not exists idx_dues_records_status on public.dues_records(status);

drop trigger if exists trg_dues_records_updated_at on public.dues_records;
create trigger trg_dues_records_updated_at
before update on public.dues_records
for each row execute function public.set_updated_at();

-- RLS (Row Level Security)
-- Yalnızca Supabase Auth ile giriş yapmış (authenticated) kullanıcılar erişebilir.
alter table public.apartments enable row level security;
alter table public.residents enable row level security;
alter table public.dues_records enable row level security;

drop policy if exists "Allow all access to apartments" on public.apartments;
drop policy if exists "Allow authenticated access to apartments" on public.apartments;
create policy "Allow authenticated access to apartments"
  on public.apartments for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Allow all access to residents" on public.residents;
drop policy if exists "Allow authenticated access to residents" on public.residents;
create policy "Allow authenticated access to residents"
  on public.residents for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Allow all access to dues_records" on public.dues_records;
drop policy if exists "Allow authenticated access to dues_records" on public.dues_records;
create policy "Allow authenticated access to dues_records"
  on public.dues_records for all
  to authenticated
  using (true)
  with check (true);

grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.apartments to authenticated;
grant select, insert, update, delete on table public.residents to authenticated;
grant select, insert, update, delete on table public.dues_records to authenticated;
