-- Faz 2: Büyük Tadilat Projeleri, Çoklu Usta Teklifleri, Sakin Oylaması ve Civar Maliyet Kıyaslaması

-- 1. Tadilat Projeleri
create table if not exists public.renovation_projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'diger',
  description text,
  status text not null default 'oylamada' check (status in ('oylamada', 'onaylandi', 'tamamlandi', 'iptal')),
  voting_deadline date,
  selected_quote_id uuid,
  final_cost numeric(12, 2),
  shared_to_benchmark boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_renovation_projects_updated_at on public.renovation_projects;
create trigger trg_renovation_projects_updated_at
before update on public.renovation_projects
for each row execute function public.set_updated_at();

-- 2. Usta / Firma Fiyat Teklifleri
create table if not exists public.renovation_quotes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.renovation_projects(id) on delete cascade,
  vendor_name text not null,
  vendor_phone text,
  amount numeric(12, 2) not null check (amount > 0),
  duration_days integer check (duration_days > 0),
  warranty_months integer check (warranty_months >= 0),
  scope_summary text,
  attachment_path text,
  attachment_name text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_renovation_quotes_project on public.renovation_quotes(project_id);

drop trigger if exists trg_renovation_quotes_updated_at on public.renovation_quotes;
create trigger trg_renovation_quotes_updated_at
before update on public.renovation_quotes
for each row execute function public.set_updated_at();

-- 3. Sakin Oylamaları (Her kullanıcı proje başına 1 teklife oy verebilir)
create table if not exists public.renovation_votes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.renovation_projects(id) on delete cascade,
  quote_id uuid not null references public.renovation_quotes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint renovation_votes_unique_user_project unique (project_id, user_id)
);

create index if not exists idx_renovation_votes_project on public.renovation_votes(project_id);

drop trigger if exists trg_renovation_votes_updated_at on public.renovation_votes;
create trigger trg_renovation_votes_updated_at
before update on public.renovation_votes
for each row execute function public.set_updated_at();

-- 4. Anonim Civar Site / Apartman Tadilat Maliyet Kıyaslama Havuzu
create table if not exists public.regional_renovation_benchmarks (
  id uuid primary key default gen_random_uuid(),
  city text not null,
  district text not null,
  category text not null,
  work_title text not null,
  apartment_count integer not null default 10 check (apartment_count > 0),
  total_cost numeric(12, 2) not null check (total_cost > 0),
  completed_year integer not null check (completed_year between 2020 and 2100),
  source_label text not null default 'Doğrulanmış Site Kaydı',
  notes text,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_benchmarks_location_cat
  on public.regional_renovation_benchmarks(city, district, category);

-- RLS Politikaları
alter table public.renovation_projects enable row level security;
alter table public.renovation_quotes enable row level security;
alter table public.renovation_votes enable row level security;
alter table public.regional_renovation_benchmarks enable row level security;

-- Projeler & Teklifler: Tüm giriş yapmış kullanıcılar okuyabilir, Yönetici yönetir
drop policy if exists "Read renovation projects" on public.renovation_projects;
create policy "Read renovation projects"
  on public.renovation_projects for select to authenticated using (true);

drop policy if exists "Manage renovation projects" on public.renovation_projects;
create policy "Manage renovation projects"
  on public.renovation_projects for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Read renovation quotes" on public.renovation_quotes;
create policy "Read renovation quotes"
  on public.renovation_quotes for select to authenticated using (true);

drop policy if exists "Manage renovation quotes" on public.renovation_quotes;
create policy "Manage renovation quotes"
  on public.renovation_quotes for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Oylar: Tüm giriş yapmış kullanıcılar oy sayılarını görebilir, yalnızca kendi oyununu ekleyip güncelleyebilir/silebilir
drop policy if exists "Read renovation votes" on public.renovation_votes;
create policy "Read renovation votes"
  on public.renovation_votes for select to authenticated using (true);

drop policy if exists "Insert own vote" on public.renovation_votes;
create policy "Insert own vote"
  on public.renovation_votes for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Update own vote" on public.renovation_votes;
create policy "Update own vote"
  on public.renovation_votes for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Delete own vote" on public.renovation_votes;
create policy "Delete own vote"
  on public.renovation_votes for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- Civar Kıyaslama Havuzu: Tüm giriş yapmış kullanıcılar okuyabilir, Yönetici anonim kayıt paylaşabilir
drop policy if exists "Read benchmarks" on public.regional_renovation_benchmarks;
create policy "Read benchmarks"
  on public.regional_renovation_benchmarks for select to authenticated using (true);

drop policy if exists "Manage benchmarks" on public.regional_renovation_benchmarks;
create policy "Manage benchmarks"
  on public.regional_renovation_benchmarks for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant select, insert, update, delete on table public.renovation_projects to authenticated;
grant select, insert, update, delete on table public.renovation_quotes to authenticated;
grant select, insert, update, delete on table public.renovation_votes to authenticated;
grant select, insert, update, delete on table public.regional_renovation_benchmarks to authenticated;

-- Çevre sitelerden örnek anonim maliyet verileri (yalnızca tablo boşsa eklenir)
insert into public.regional_renovation_benchmarks (city, district, category, work_title, apartment_count, total_cost, completed_year, source_label, notes)
select * from (
  values
    ('İstanbul', 'Kadıköy', 'cati_izolasyon', 'Çatı Aktarma & Su Yalıtımı (Membran)', 10, 145000::numeric, 2026, 'Kadıköy Site Ağı', 'Oluk yenileme + çift kat membran dahil'),
    ('İstanbul', 'Kadıköy', 'cati_izolasyon', 'Teras Çatı Isı & Su İzolasyonu', 16, 210000::numeric, 2025, 'Kadıköy Site Ağı', 'Poliüretan kaplama'),
    ('İstanbul', 'Kadıköy', 'dis_cephe', 'Dış Cephe Mantolama & Boya', 12, 460000::numeric, 2026, 'Kadıköy Site Ağı', '5 cm taş yünü + iskele dahil'),
    ('İstanbul', 'Kadıköy', 'asansor', 'Asansör Motor & Pano Revizyonu (Kırmızı Etiket)', 12, 132000::numeric, 2026, 'Kadıköy Site Ağı', '2 yıl garantili revizyon'),
    ('İstanbul', 'Kadıköy', 'ic_boya_merdiven', 'Apartman Boşluğu & Merdiven Komple Boya', 8, 44000::numeric, 2026, 'Kadıköy Site Ağı', 'Silikonlu boya + tavan dahil'),
    ('İstanbul', 'Kadıköy', 'tesisat_kazan', 'Ana Kolon Su Tesisatı & Hidrofor Değişimi', 14, 118000::numeric, 2025, 'Kadıköy Site Ağı', 'PPRC boru + çift pompalı hidrofor'),
    ('İstanbul', 'Beşiktaş', 'cati_izolasyon', 'Kiremit Çatı Yenileme & Dere Değişimi', 10, 168000::numeric, 2026, 'Beşiktaş Site Ağı', 'Ahşap karkas tamiri dahil'),
    ('İstanbul', 'Ataşehir', 'asansor', 'Asansör Kabin & Kapı Otomatik Sistem Yenileme', 20, 245000::numeric, 2026, 'Ataşehir Site Ağı', '8 durak tam revizyon'),
    ('Ankara', 'Çankaya', 'dis_cephe', 'Isı Yalıtım & Dış Cephe Yenileme', 16, 520000::numeric, 2026, 'Çankaya Site Ağı', 'İskele ve fileli sıva dahil'),
    ('İzmir', 'Karşıyaka', 'cati_izolasyon', 'Çatı Sandviç Panel Kaplama', 12, 155000::numeric, 2025, 'Karşıyaka Site Ağı', 'Yağmur iniş boruları dahil')
) as v(city, district, category, work_title, apartment_count, total_cost, completed_year, source_label, notes)
where not exists (select 1 from public.regional_renovation_benchmarks limit 1);
