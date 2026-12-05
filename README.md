# Apartman Aidat Yönetimi

Next.js (App Router + TypeScript + Tailwind CSS) ve Supabase PostgreSQL tabanlı apartman daire, sakin (malik/kiracı) ve dönemlik aidat takip uygulaması.

## Özellikler

- **Yetkili Girişi (Supabase Auth):** Kayıt ekranı kapalıdır; yalnızca yönetici tarafından Supabase üzerinden tanımlanan/onaylanan e-posta hesapları giriş yapabilir (`/giris`).
- **Daire ve Sakin Yönetimi:** Blok, kat, daire no, m², arsa payı, standart aylık aidat ve her daireye bağlı malik/kiracı kayıtları, birincil muhatap belirleme, arama ve filtreleme.
- **Aidat Takibi:** Seçili dönem için tüm dairelere toplu tahakkuk oluşturma, tam veya kısmi ödeme girişi, ödeme yöntemi ve durum rozetleri (`Bekliyor`, `Kısmi Ödeme`, `Ödendi`, `Gecikti`).
- **Supabase & Demo Desteği:** `.env.local` tanımlı olduğunda Supabase Auth + PostgreSQL kullanır; ortam değişkeni yoksa tarayıcı üzerinde demo modunda çalışır.

## Kurulum

1. Bağımlılıkları yükleyin:
   ```bash
   npm install
   ```

2. Supabase SQL Editor üzerinden `supabase/migrations/001_initial_schema.sql` ve `supabase/migrations/002_require_authenticated_rls.sql` dosyalarını (isteğe bağlı olarak `supabase/seed.sql` dosyasını) çalıştırın.

3. Supabase **Authentication → Sign In / Providers → Email** bölümünde **Allow new users to sign up** seçeneğini kapatın ve **Authentication → Users → Add user** üzerinden yalnızca izin verdiğiniz kullanıcıları oluşturun.

4. `.env.example` dosyasını `.env.local` olarak kopyalayıp kendi Supabase bilgilerinizi girin:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```

5. Geliştirme sunucusunu başlatın:
   ```bash
   npm run dev
   ```
