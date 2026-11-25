# SSN Platform

Fondasi aplikasi Central Kitchen SSN. P0b menyediakan tiga pratinjau template dengan data fiktif.

## Coba di laptop

1. Pasang Node.js 26 dan jalankan `npm install --global pnpm@12.23.0` untuk memasang pnpm.
2. Buka terminal di folder proyek, lalu jalankan `pnpm install`.
3. Jalankan `pnpm dev`. Buka [pratinjau gaya](http://localhost:3000/gaya/) untuk membandingkan tiga Beranda CK, Daftar Stok, dan Faktur Pembelian.
4. Untuk menjalankan Supabase lokal, buka Docker Desktop dan tunggu sampai siap. Di terminal proyek jalankan `pnpm exec supabase start`. Buka [Supabase Studio lokal](http://127.0.0.1:54323) untuk melihat database. Jalankan `pnpm exec supabase stop` setelah selesai.

Pratinjau gaya langsung bisa dicoba setelah langkah 3. Saat database digunakan nanti, nama variabel yang dibutuhkan ada di `.env.example`. Next.js membaca pengaturan lokal dari `apps/web/.env.local`.

## Cek hasil ekspor

Jalankan `pnpm build`, lalu `pnpm preview`. Buka [hasil ekspor statis](http://127.0.0.1:4173/gaya/). Berkas siap dihosting ada di `apps/web/out`.

Jalankan `pnpm typecheck`, `pnpm lint`, dan `pnpm test` untuk pengecekan kode. Untuk tes layar, jalankan `pnpm exec playwright install chromium webkit`, lalu `pnpm test:e2e` setelah build. Untuk mengambil ulang tangkapan layar Chromium, jalankan `P0B_SCREENSHOTS=1 pnpm test:e2e`.
