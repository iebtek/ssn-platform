# BUG-56 · Jam wajib per tujuan di Atur rute

Locked 14 Des 2026 · dikerjakan di [P91](../P91-revisi-uji-alur4.md). Bila berbeda, P91 yang berlaku.

**Cara melihat:** Pilih tiga outlet, isi jam tidak berurutan. Tetap ada lima kolom Tiba.

**Hasil diminta / usulan audit:** Jam berangkat CK dahulu, lalu tabel Outlet dan Jam tiba wajib sesuai tujuan, pesan spesifik pada baris. Cek rute rutin dan tambahan, popup dan daftar. Lihat BUG-57.

**Acuan** (`origin/main` `9985ea03`): `apps/web/app/head-office/atur-rute/layar.tsx:38–85,126; supabase/migrations/20261210004100_hrd_rute_logistik.sql:98–111`.

**Keputusan desain Owner (14 Des 2026, draf untuk review):** Owner/Manager menentukan urutan manual. Pasangan outlet dan jam pindah bersama; jam wajib berurutan ketat setelah keberangkatan CK. Cegah outlet ganda.

## Tangkapan

![Tangkapan 433](../../modul/hrd/referensi-kumpulan-bug/alur4-433.png)
