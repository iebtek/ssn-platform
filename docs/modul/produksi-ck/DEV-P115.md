# DEV P115 · Regresi Log Produksi dua patokan opname

Basis `origin/main` adalah `a4e7ea0f21d0a0af741919793bde48b553ff412a`. Revisi ini menindaklanjuti tinjauan Orchestrator atas `b8f2f12f7f460b0cc5b5cd0a8a9d9cd6b409fe54`. Ringkasan aman CI #49958491457 dan reproduksi P9l di jalur 1 sama-sama menunjukkan `AKSES_DITOLAK` saat Inventory mengaktifkan resep.

## Fixture dan isolasi

- P9l memakai identitas uji yang sudah ada. Owner mengaktifkan resep, lalu Inventory menyimpan opname, Log, dan Void. Hasil memakai jenis **Sub Produk** yang sah tanpa kemasan. Dasarnya `supabase/migrations/20261201000200_ck_acuan_rpc.sql:270` dan `supabase/migrations/20261207000600_fin_akses_dan_baca.sql:13`.
- Stok awal tercatat lewat `ck_simpan_opname` pada hari Jakarta −3, mengikuti `supabase/tests/p7t_pratinjau_telat_input.test.sql:27`. Tes mencocokkan dua kartu Awal, 200 g bahan dan 80 g hasil. Fixture memakai ID turunan `p115-bahan` dan `p115-produk`, serta SKU/kode P115.
- Blok menyimpan nilai batas mulai stok dari skenario P9l sebelumnya, mengosongkannya sementara dalam transaksi tes agar Log hari −2 mencatat mutasi, dan memulihkannya sebelum skenario berikutnya. Guard mutasi ada di `supabase/migrations/20261202000100_ck_batch_layak.sql:348`. Bukti pemulihan ada di `supabase/tests/p9l_produksi.test.sql:245`.
- D1 adalah hari Jakarta −2 dan fisik bahan 240 g. D2 adalah hari Jakarta −1 dan fisik hasil 90 g. Kedua opname berstatus Tersimpan sebelum satu Log bertanggal D1. Resep takaran 30 g × 1 batch dan hasil real 12 g memberi mutasi −30 g bahan dan +12 g hasil. Perhitungan mengikuti `ck_simpan_log_masak` di `supabase/migrations/20261202000100_ck_batch_layak.sql:457` dan `:486`.

## Kontrak dan pemeriksaan

PRD produksi CK 6.4 (`PRD.md:1059`) menetapkan Telat Input +30 g pada D1 untuk bahan dan −12 g pada D2 untuk hasil. Tes memeriksa baris lengkap per item dan per ID Log, termasuk ID opname, tanggal, jenis mutasi dan angka. Sesudah `ck_void_log` (`supabase/migrations/20261201000600_ck_log_rpc.sql:362`), masing-masing kartu asli tetap ada bersama pembalik −30 g pada D1 dan +12 g pada D2. Jumlah Telat Input per item harus nol, saldo tetap 240 g dan 90 g, dan `ck_log_produksi` harus membaca status Void.

Skenario lama Telat Input bahan ada di `supabase/tests/p9l_produksi.test.sql:135`. Blok P115 mulai di baris 168. File memakai satu transaksi dari baris 1 dan berakhir dengan `finish()` lalu `rollback` di baris 327–328.

## Pemanggil tes dan lingkup

`SSN_JALUR=1 pnpm jalur test-db` memanggil `supabase test db --local <path-absolut-supabase/tests>` dari direktori konfigurasi jalur sementara (`scripts/lokal/jalur.mjs:97`). CI memakai pemanggil yang sama di `.github/workflows/ci.yml:166`. Uji terarah memakai CLI yang sama dengan path berkas P9l. Rincian hasil ada di [QA-P115.md](QA-P115.md).

Pedoman brief, review, dan agent dibaca dari `docs/orchestrator/` di akar repo utama. Pekerjaan mencakup tes P9l, DEV, dan QA. Aplikasi, UI, aturan bisnis, RPC, migrasi, skema, konfigurasi, hak akses, akun, kunci, keamanan, biaya, data asli, Staging, dan Production tidak diubah.
