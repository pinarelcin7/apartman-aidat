-- Örnek Apartman Verileri (İsteğe bağlı test verisi)
-- 001_initial_schema.sql çalıştırıldıktan sonra çalıştırılabilir.

insert into public.apartments (block, floor, door_number, apartment_type, area_sqm, share_ratio, monthly_dues, is_occupied, notes)
values
  ('A', 1, '1', '2+1', 95, 1.00, 1250, true, 'Zemin üstü 1. kat daire'),
  ('A', 1, '2', '3+1', 120, 1.20, 1500, true, 'Köşe cephe'),
  ('A', 2, '3', '3+1', 120, 1.20, 1500, true, null),
  ('A', 2, '4', '2+1', 95, 1.00, 1250, false, 'Tadilat nedeniyle boş'),
  ('B', 1, '1', '3+1', 125, 1.25, 1500, true, 'Bahçe katı'),
  ('B', 2, '2', '4+1', 155, 1.50, 1850, true, 'Dubleks daire')
on conflict (block, door_number) do nothing;

-- Sakinler
with apt as (
  select id, block, door_number from public.apartments
)
insert into public.residents (apartment_id, full_name, role, phone, email, move_in_date, is_active, is_primary_contact)
select a.id, r.full_name, r.role, r.phone, r.email, r.move_in_date::date, r.is_active, r.is_primary_contact
from apt a
join (
  values
    ('A', '1', 'Ahmet Yılmaz', 'malik', '0532 410 22 11', 'ahmet.yilmaz@example.com', '2021-05-01', true, true),
    ('A', '2', 'Zeynep Kaya', 'malik', '0533 812 45 90', 'zeynep.kaya@example.com', '2020-03-15', true, false),
    ('A', '2', 'Mehmet Demir', 'kiraci', '0544 309 18 74', 'mehmet.demir@example.com', '2024-09-01', true, true),
    ('A', '3', 'Elif Arslan', 'malik', '0505 621 33 48', 'elif.arslan@example.com', '2022-11-10', true, true),
    ('A', '4', 'Hasan Çelik', 'malik', '0535 914 77 02', 'hasan.celik@example.com', '2019-01-20', true, true),
    ('B', '1', 'Fatma Şahin', 'kiraci', '0542 218 65 39', 'fatma.sahin@example.com', '2025-02-01', true, true),
    ('B', '2', 'Caner Aydın', 'malik', '0530 774 12 88', 'caner.aydin@example.com', '2023-06-15', true, true)
) as r(block, door_number, full_name, role, phone, email, move_in_date, is_active, is_primary_contact)
  on a.block = r.block and a.door_number = r.door_number;

-- 2026 Aralık Ayı Örnek Aidat Kayıtları
with apt as (
  select id, block, door_number, monthly_dues from public.apartments
)
insert into public.dues_records (apartment_id, period_year, period_month, title, amount_due, amount_paid, due_date, paid_at, payment_method, status)
select
  a.id,
  2026,
  12,
  'Aylık Aidat',
  a.monthly_dues,
  case
    when a.block = 'A' and a.door_number in ('1', '3') then a.monthly_dues
    when a.block = 'A' and a.door_number = '2' then 750
    when a.block = 'B' and a.door_number = '2' then a.monthly_dues
    else 0
  end,
  date '2026-12-15',
  case
    when a.block = 'A' and a.door_number in ('1', '3') then timezone('utc', now()) - interval '2 days'
    when a.block = 'A' and a.door_number = '2' then timezone('utc', now()) - interval '1 day'
    when a.block = 'B' and a.door_number = '2' then timezone('utc', now()) - interval '3 days'
    else null
  end,
  case
    when a.block = 'A' and a.door_number in ('1', '3') then 'havale_eft'
    when a.block = 'A' and a.door_number = '2' then 'nakit'
    when a.block = 'B' and a.door_number = '2' then 'otomatik'
    else null
  end,
  case
    when a.block = 'A' and a.door_number in ('1', '3') then 'odendi'
    when a.block = 'A' and a.door_number = '2' then 'kismi'
    when a.block = 'B' and a.door_number = '2' then 'odendi'
    else 'bekliyor'
  end
from apt a
on conflict (apartment_id, period_year, period_month, title) do nothing;
