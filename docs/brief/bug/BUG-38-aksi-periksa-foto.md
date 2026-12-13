# BUG-38 · Aksi Periksa foto untuk Owner

Locked 14 Des 2026 · [P88 — Alur 3](../P88-revisi-uji-alur3.md).

**Cara melihat:** Buka Periksa foto sebagai Owner dengan foto menunggu. Kolom Aksi dan pilihan baris tidak dirender karena bolehPutus hanya HRD.

**Hasil diminta:** Tampilkan keputusan tunggal dan massal untuk Owner seperti HRD. Uji dialog, tabel dan server, termasuk penolakan tanpa alasan, data terkunci, jejak dan penolakan untuk peran lain.

**Acuan:** `apps/web/app/head-office/periksa-foto/page.tsx:35,103,129,136`, `supabase/migrations/20261215004800_hrd_pemeriksaan_absen.sql:198`.

## Tangkapan

Lampiran Owner #408 tetap di luar repo publik; belum ada izin distribusi gambar.
