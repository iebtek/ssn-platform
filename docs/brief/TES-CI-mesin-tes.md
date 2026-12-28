# TES-CI · UT-1 dan UT-2 (utang teknis CI)

**Tujuan:** mengurangi CI `main` yang harus diulang karena mesin tes atau penjadwal latar, bukan karena aplikasi.

## Bacaan
`docs/tech-debt-ci.md`, `scripts/lokal/jalur.mjs`, `tests/p90-data-contoh.spec.ts`, `tests/p92-periode-gaji.mjs` (cara mematikan cron).

## Lingkup
1. **UT-1:** di CI saja, bila penyalaan Supabase gagal, bersihkan lalu ulang **sekali**, dan tulis alasannya di log. Tidak mengulang tes.
2. **UT-2:** cari akar kegagalan `p90` (run 26 dan 27 Des, dugaan kunci `hrd.log_checkpoint` oleh penjadwal). Buktikan dulu, baru perbaiki di sisi tes. Bila tidak terbukti, laporkan dan jangan ubah.

Hanya tes dan skrip tes. Jangan ubah aplikasi, migrasi, asersi, batas waktu, atau jumlah retry.

## Lulus bila
`pnpm lint`, `typecheck`, `test` lulus; CI cabang hijau; bukti sebab ditulis di laporan.
