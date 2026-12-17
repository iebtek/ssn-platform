# DEV P115 · Regresi Log Produksi dua patokan opname

## Ruang lingkup

Perubahan hanya menambah blok regresi pgTAP di `supabase/tests/p9l_produksi.test.sql:168-233`. Tidak ada perubahan aplikasi, UI, RPC, migrasi, skema, seed, konfigurasi Supabase, akses, akun, data asli, Staging, Production, biaya, atau pengaturan keamanan.

Basis kerja diverifikasi dari `origin/main` SHA `a4e7ea0f21d0a0af741919793bde48b553ff412a`. Dasar ini memuat helper fixture dan skenario Telat Input sebelumnya di `supabase/tests/p9l_produksi.test.sql:11-56,135-146`. Commit kode tes P115 terakhir sebelum dokumentasi adalah `50a0bafa`.

## Fixture dan perhitungan

- ID fixture berasal dari `pg_temp.id('p115-bahan')` dan `pg_temp.id('p115-produk')`. SKU `P115-B`, `P115-B-G`, dan `P115-P`, serta nama fixture memakai awalan P115 dan seluruhnya fiktif.
- Bahan awal 200 g dengan modal 5. Produk hasil awal 80 g dengan modal 0. Resep aktif memakai 30 g bahan per batch, hasil standar 12 g, tanpa biaya tambahan. Setup ada di baris 169-184.
- D1 adalah `pg_temp.hari()-2` dengan opname bahan fisik 240 g. D2 adalah `pg_temp.hari()-1` dengan opname produk fisik 90 g. Keduanya final dan disimpan sebelum Log, pada baris 185-189.
- Satu Log bertanggal D1 memakai batch 1 dan hasil 12 g, pada baris 190-191. RPC aktual `ck_simpan_log_masak` mengurangi bahan sebesar 30 g dan menambah produk sebesar 12 g.
- Sesuai PRD produksi CK bagian 6.4, Telat Input membalik efek dokumen pada tanggal patokan. Karena itu bahan diharapkan +30 g pada D1 dan produk −12 g pada D2. Saldo tetap 240 g dan 90 g.

## Assertion

Assertion baris 192-233 membuktikan tanggal D1 dan D2 berbeda, kartu bahan dan hasil terpisah, `dokumen_id` yang sama dengan Log, tanda dan nilai tepat, saldo fisik setelah Log, Telat Input kedua item menjadi nol setelah `ck_void_log`, saldo tetap sama setelah Void, dan status Log menjadi `Void`.

Skenario memakai transaksi yang sudah dibuka file tes sejak baris 1 dan berakhir dengan `finish()` lalu `rollback` pada baris 311-312. Tidak ada commit database, transaksi baru, cleanup eksternal, atau data yang bertahan.

## Pemanggil tes resmi

- `pnpm jalur test-db` adalah pemanggil lokal/CI resmi. `scripts/lokal/jalur.mjs:97-98` meneruskannya ke `supabase test db --local --file supabase/tests`.
- CI menjalankan `pnpm jalur test-db` di `.github/workflows/ci.yml:153-167` setelah database lokal CI dibuat. Perubahan `supabase/tests/p9l_produksi.test.sql` memilih cakupan database melalui `scripts/ci/checks.py:163-167,226-233`.
- Aturan proyek melarang agent C#3 menyalakan Supabase lokal sebelum P3a digabung. Karena itu bukti runtime target menunggu CI cabang.

## Sisa untuk PM

- Menunggu hasil CI pada SHA cabang akhir.
- Karena tugas menyentuh tes database, review Orchestrator dan peninjau kedua independen aplikasi/DB tetap wajib sebelum siap gabung.
- Direktori `docs/orchestrator/brief.md`, `review.md`, dan `agent.md` yang dirujuk brief tidak tersedia di checkout ini. Tidak ada benturan kontrak yang ditemukan antara brief, PRD bagian 6.4, dan simbol RPC aktual.
