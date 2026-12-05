# Apartman Aidat Yönetimi

Next.js (App Router + TypeScript + Tailwind CSS) ve Supabase PostgreSQL tabanlı apartman daire, sakin (malik/kiracı) ve dönemlik aidat takip uygulaması.

## Özellikler

- **Daire ve Sakin Yönetimi:** Blok, kat, daire no, m², arsa payı, standart aylık aidat ve her daireye bağlı malik/kiracı kayıtları, birincil muhatap belirleme, arama ve filtreleme.
- **Aidat Takibi:** Seçili dönem için tüm dairelere toplu tahakkuk oluşturma, tam veya kısmi ödeme girişi, ödeme yöntemi ve durum rozetleri (`Bekliyor`, `Kısmi Ödeme`, `Ödendi`, `Gecikti`).
- **Supabase & Demo Desteği:** `.env.local` tanımlı olduğunda doğrudan Supabase PostgreSQL veritabanını kullanır; ortam değişkeni yoksa tarayıcı üzerinde demo modunda çalışır.

## Kurulum

1. Bağımlılıkları yükleyin:
   ```bash
   npm install
   ```

2. Supabase SQL Editor üzerinden `supabase/migrations/001_initial_schema.sql` dosyasını (ve isteğe bağlı olarak `supabase/seed.sql` dosyasını) çalıştırın.

3. `.env.example` dosyasını `.env.local` olarak kopyalayıp kendi Supabase bilgilerinizi girin:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```

4. Geliştirme sunucusunu başlatın:
   ```bash
   npm run dev
   ```
