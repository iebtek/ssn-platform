# P6g · Pemantauan galat dengan Sentry gratis (langkah 16)

> Brief PM, 28 Nov 2026, owner "1 A, 2 A" (Sentry paket gratis, owner membuat akun). Untuk **C#3**. Cabang `codex/p6g` dari `main` (`d8dc178`), worktree `.worktrees/p5`, Supabase `ssn-ck-jalur-3`. Paralel dengan C#1 (15b) dan C#2 (P6k kecepatan).

## Tujuan
Galat di HP tim CK langsung tercatat dan owner mendapat email bila ada galat baru, tanpa menunggu laporan tim. Biaya Rp0 (paket gratis Sentry, ±5.000 galat/bulan).

## Lingkup
1. **Pasang Sentry di browser** untuk aplikasi web (ekspor statis). Pilih paket paling ringan yang cukup (mis. `@sentry/browser` atau `@sentry/react`, bukan fitur server Next.js). Tambahan JavaScript di muatan pertama ≤ 30 KB gzip; bila lebih, muat setelah halaman siap.
2. **Hanya aktif bila DSN diisi**: baca dari `NEXT_PUBLIC_SENTRY_DSN` saat build. Kosong = Sentry mati total, tanpa permintaan jaringan (lokal, CI, pratinjau tanpa DSN). Tambahkan nama variabelnya **tanpa nilai** ke `.env.example`.
3. **Yang ditangkap**: galat tak tertangani, error boundary React (layar putih), dan kegagalan simpan/baca CK yang **tidak** wajar. Galat validasi bisnis yang sudah ditampilkan ke pengguna dengan pesan jelas (stok minus, SKU dobel, foto wajib, dll.) tidak dikirim. Galat koneksi putus boleh dikirim sebagai peringatan, digabung supaya tidak menghabiskan jatah.
4. **Privasi** (wajib):
   - `sendDefaultPii: false`, tanpa Session Replay, tanpa performance tracing.
   - Konteks pengguna hanya **peran** dan id pengguna Supabase. Tanpa email, nama, atau nomor HP.
   - Bersihkan email/nomor HP dari pesan dan breadcrumb (pola regex) sebelum dikirim. Isi formulir dan badan permintaan tidak dikirim.
5. **Penanda lingkungan**: `environment` = `staging` untuk `stag.sngroup.workers.dev`, `pratinjau` untuk `*-stag.sngroup.workers.dev`, dan `production` untuk `app.sngroup.workers.dev`. `release` = commit build bila tersedia di variabel build Cloudflare.
6. **Panduan owner klik demi klik** di `docs/modul/platform/DEV-P6g.md`:
   - buat akun Sentry gratis dan proyek "Browser JavaScript" bernama `ssn-web`;
   - salin DSN;
   - isi `NEXT_PUBLIC_SENTRY_DSN` sebagai variabel build Worker `stag` di Cloudflare, lalu nanti `app` saat Prod;
   - atur notifikasi email untuk galat baru;
   - cara membaca satu laporan galat.

   Peta sumber (source map) **opsional** dan ditunda bila butuh token rahasia tambahan. Tulis langkahnya sebagai "nanti".

## Wilayah berkas
Boleh: `apps/web/package.json` dan `pnpm-lock.yaml` (paket Sentry saja, alasan di DEV), layout akar `apps/web/app/layout.tsx` dan berkas baru `apps/web/app/_galat/**`, pembungkus galat di `packages/db/src/**` (bagian penanganan galat saja), `.env.example`, `tests/p6g-*.spec.ts`, `docs/modul/platform/DEV-P6g.md`, `QA-P6g.md`.
Dilarang: `tests/**` yang sudah ada dan `playwright.config.ts` (sedang dipangkas C#1), layar CK `apps/web/app/central-kitchen/**` (wilayah C#2; bila perlu titik tangkap di layar, tanya PM), `.github/workflows/**`, semua yang menyentuh Prod. Tidak membuat akun, DSN, atau secret apa pun.

## Cara uji
- Tes `tests/p6g-*.spec.ts` dengan DSN contoh palsu saat build uji dan penyadapan permintaan ke `*.ingest.sentry.io` (dibalas palsu oleh Playwright, tidak keluar ke internet). Buktikan:
  - (a) galat tak tertangani terkirim dengan peran dan lingkungan yang benar, tanpa email/HP;
  - (b) galat validasi bisnis tidak terkirim;
  - (c) tanpa DSN tidak ada permintaan sama sekali.
- Catat ukuran tambahan JavaScript sebelum/sesudah di `QA-P6g.md`.

## Kriteria selesai
1. `pnpm typecheck && pnpm lint && pnpm test && pnpm build` lolos. Tes `p6g` lolos di `chromium-360`.
2. `DEV-P6g.md` bisa diikuti owner tanpa istilah teknis yang tidak dijelaskan.
3. Matikan Supabase jalur 3, push cabang, laporan singkat, berhenti.

## Di luar lingkup
Membuat akun Sentry (owner), mengisi variabel di Cloudflare (owner), pemantauan sisi database/Supabase, Prod.
