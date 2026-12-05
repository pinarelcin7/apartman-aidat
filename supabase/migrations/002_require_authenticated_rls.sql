-- Veritabanını yalnızca giriş yapmış (authenticated) kullanıcılara kısıtlama
-- Anonim (giriş yapmamış) erişimi tamamen kapatır.

revoke all on table public.apartments from anon;
revoke all on table public.residents from anon;
revoke all on table public.dues_records from anon;

grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.apartments to authenticated;
grant select, insert, update, delete on table public.residents to authenticated;
grant select, insert, update, delete on table public.dues_records to authenticated;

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
