# DEV P168 · Gerak panel dan garis filter

## Perubahan

- Panel `faceted-content` sekarang memakai animasi masuk 120 ms `ease-out` dengan opacity, skala, dan pergeseran yang sama dengan popover. Mode `prefers-reduced-motion` mematikannya.
- Tombol filter pada Central Kitchen, gaya bersama, Outlet, pemilih tanggal, serta menu Kolom memakai garis utuh. Contoh tata letak mengikuti bilah filter pada Design System.
- Dialog yang memang diposisikan sebagai lembar bawah di HP memakai gerak 200 ms dari bawah. Dialog biasa tetap memakai gerak dialognya.
- Sheet sidebar mobile diberi penanda bersama. Laci bergeser dari kiri 28 px dalam 200 ms, latarnya memudar 160 ms, dan keduanya mati saat reduced motion.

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
5. `3b62b981` tes gerak filter

## Tindak lanjut CI 51962253108

- Tes P166 sebelumnya mencari teks stylesheet dan mengharapkan `0.12s`, sementara deklarasi sumber memakai `120ms`. Pemeriksaan itu diganti dengan `animation-name` dan `animation-duration` pada panel yang tampil.
- Tes browser lokal memakai Supabase jalur 1 dan pintasan pnpm sementara di `/tmp`.
- P168 dan P166 lulus di Chromium 360 dan 1280. P165 dan P137 lulus pada cakupan laptop 1280 sesuai profilnya.
- Butir 5 brief dibatalkan oleh Orchestrator karena audit awal keliru. Input tersembunyi 1x1 dari Select bukan cacat dan tidak diubah.
