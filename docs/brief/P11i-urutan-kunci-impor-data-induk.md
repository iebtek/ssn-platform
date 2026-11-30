# P11i: Periksa dan rapikan urutan kunci RPC impor data induk vs perubahan Acuan

> Dibuat PM 30 Nov 2026. Untuk **C#3**, cabang `codex/p11i` dari `origin/main` (`.worktrees/p5`, jalur 3).
> Dasar: tindak lanjut `DEV-P11c` ("Uji paralel sempat menemukan deadlock saat penyiapan data memanggil RPC lama `ck_impor_awal` bersamaan dengan perubahan Acuan").

## Latar
Impor data induk ke Prod (122 bahan, 52 produk, 28 supplier, lalu resep) dijalankan sekali sebelum live, dan bisa diulang bila ada koreksi. Bila pada saat itu Owner/Manager sedang mengubah Acuan (atau impor resep Draf berjalan), dua transaksi bisa saling menunggu (deadlock) dan salah satunya gagal.

## Lingkup
1. Petakan tabel/baris yang dikunci (urutan `insert/update/select … for update`, kunci FK, `lock table`) oleh:
   - `ck_impor_awal` (dan RPC impor data induk turunan di `supabase/migrations/`),
   - RPC impor resep Draf (`ck_impor_resep_draf`),
   - RPC simpan/aktifkan/arsip Acuan Produksi dan Acuan Packing.
2. Reproduksi deadlock dengan pgTAP atau skrip dua sesi (`dblink` atau dua koneksi psql di tes lokal) bila memungkinkan.
3. Bila urutan kunci bertabrakan: samakan urutan (mis. selalu kunci bahan → produk → acuan, terurut id), atau pakai satu `pg_advisory_xact_lock` bersama untuk impor data induk + impor resep + perubahan Acuan. Pilih yang paling sederhana dan tidak memperlambat simpan Acuan biasa (target simpan ≤ 1 dtk).
4. Bila ternyata tidak ada tabrakan nyata (deadlock hanya akibat RPC lama yang sudah tidak dipakai), tulis buktinya di DEV dan **tanpa migrasi**.
5. Migrasi (bila perlu) mulai stempel `20261201002200`. Database saja, tanpa perubahan `apps/`.

## Tes
- pgTAP: impor data induk dan simpan Acuan bersamaan (atau berurutan dengan kunci dipegang) tidak deadlock; hasil data tetap benar.
- `supabase db reset` + seluruh pgTAP lulus; typecheck/lint/unit lulus.

## Wilayah berkas
- `supabase/migrations/`, `supabase/tests/`, `docs/modul/produksi-ck/DEV-P11i.md`.

## Kriteria selesai
- Commit, push, lapor singkat (ada/tidak tabrakan, perbaikan), berhenti.
