# DEV P168 · Gerak panel dan garis filter

## Perubahan

- Panel `faceted-content` sekarang memakai animasi masuk 120 ms `ease-out` dengan opacity, skala, dan pergeseran yang sama dengan popover. Mode `prefers-reduced-motion` mematikannya.
- Tombol filter pada Central Kitchen, gaya bersama, Outlet, pemilih tanggal, serta menu Kolom memakai garis utuh. Contoh tata letak mengikuti bilah filter pada Design System.
- Dialog yang memang diposisikan sebagai lembar bawah di HP memakai gerak 200 ms dari bawah. Dialog biasa tetap memakai gerak dialognya.
- Sheet sidebar mobile diberi penanda bersama. Laci bergeser dari kiri 28 px dalam 200 ms, latarnya memudar 160 ms, dan keduanya mati saat reduced motion.
- Isian lama sudah memakai `Input`/`rupa-isian` bersama dengan transisi fokus 120 ms. Tes P168 mengukur durasinya tanpa menambah pola per halaman.

## Berkas yang berubah

- `apps/web/app/globals.css`
- `packages/ui/src/components/sheet.tsx`
- pemakai filter Central Kitchen, gaya, dan Outlet
- `docs/panduan/design-system/animasi-transisi.html`
- `docs/panduan/design-system/filter-pagination.html`
- `docs/panduan/design-system/tabel.html`
- `tests/p168-gerak-filter.spec.ts`

## Commit per butir

1. `c09781e2` panel Faceted
2. `fffe69bc` garis tombol filter
3. `55438d8f` lembar bawah HP
4. `a51b36d3` laci sidebar HP
5. `3b62b981` tes gerak dan fokus

## Sisa untuk PM

- Audit klik semua pemicu pada 73 halaman belum bisa dijalankan di lingkungan ini karena `pnpm` tidak tersedia dan server tes jalur tidak dapat dimulai.
- Tangkapan layar 360/1280 terang/gelap belum dibuat karena Playwright jalur tidak dapat dimulai.

## Tindak lanjut CI 51962253108

- Tes P166 sebelumnya mencari teks stylesheet dan mengharapkan `0.12s`, sementara deklarasi sumber memakai `120ms`. Pemeriksaan itu diganti dengan `animation-name` dan `animation-duration` pada panel yang tampil.
- Tes browser lokal terhenti pada pengalihan `/masuk/` karena build statis tidak menerima sesi Supabase QA. Ini bukan kegagalan asersi animasi.
