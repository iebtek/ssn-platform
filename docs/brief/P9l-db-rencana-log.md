# P9l — Database Rencana + Log Produksi (ditahan di cabang)

> Dibuat PM 29 Nov 2026 (owner 1 A). Untuk **C#1**, cabang `codex/p9l` **dari `origin/codex/p9f`** (lanjutan database Acuan; `.worktrees/p3`, jalur 1).
> **Status: ditahan**, sama dengan P9f. Tidak digabung sampai owner OK prototipe fase 2 dan `skema-fase2.md` final (audit T4 bisa menambah kolom jejak). Catat asumsi di DEV.
> Dasar: `docs/modul/produksi-ck/skema-fase2.md` bagian 1, 2, 3 "Rencana dan Log Produksi", 4, **bagian 7 (masukan audit 1–5, 9)**; PRD 160–161, 163, 167, 171–172, 176, 191, 194, 6.3–6.4; aturan hitung P9a (`packages/domain/src/produksi/{rencana,log}.ts` + `fixtures/produksi-rencana.json`, `produksi-log.json`); prototipe `rencana-produksi/**`, `log-produksi/**` (termasuk P9i: koreksi masak, hasil sampingan, Gagal QC).

## Lingkup (database saja; layar tetap prototipe)
1. **Migrasi** stempel `20261130000300` ke atas:
   - Rencana: `ck.rencana_produksi` = kepala per tanggal dengan nomor cetak bersama, `ck.rencana_baris` (produk, versi, batch, pic, prioritas), dan `ck.rencana_packing`. Unik (tanggal, produk).
   - Log: `ck.log_produksi` merujuk `rencana_baris_id`, plus `ck.log_bahan` (snapshot harga), `ck.log_packing_kejadian` (tanggal, pic, jumlah terbuang, catatan QC), `ck.log_packing` (baris varian, merujuk kejadian), dan `ck.log_foto_qc` (1–3 per kejadian, bucket privat, RLS pola foto Stok Terbuang).
   - `ck.kartu_stok.kolom_daftar` ditambah nilai Hasil Produksi dan Pakai Produksi.
   - `ck.stok_terbuang.log_rujukan_id` diberi FK, dan dokumen otomatis boleh berisi varian dan hasil belum dikemas (skema 7 #3).
   - `stok_saldo.harga_modal` produk memakai rata-rata tertimbang.
2. **RPC** (`security definer`, `set search_path=''`, cek `peran_saya()`, `GRANT` eksplisit). Semua mutasi stok lewat penulis tunggal buku stok fase 1.
   - Rencana: `ck_simpan_rencana`, `ck_void_rencana` (Void sebagian hanya baris yang belum dimasak).
   - Log: `ck_simpan_log_masak` (bahan keluar, hasil masuk, hasil sampingan Rp0, koreksi menjadi baris selisih), `ck_simpan_packing` (per kejadian, plus Stok Terbuang otomatis Gagal QC dan validasi foto/catatan), `ck_selesaikan_log`, `ck_void_log` (membalik semua mutasi dan mem-Void dokumen QC).
   - Baca: `ck_rencana`, `ck_log_produksi` (+ rincian).
   - **Telat Input** (T3, skema 7 #9) diperluas ke mutasi Log per barang per mutasi. Void membalik dengan tanggal asli.
3. **Angka harus sama dengan domain**: modal aktual, waste, sisa belum dikemas, dan batas Σ isi × jumlah wajib lolos fixture `produksi-rencana.json` + `produksi-log.json` yang sama (pola P9f).
4. **Tes SQL** `supabase/tests/p9l_*.test.sql`:
   - Hak peran.
   - Rencana tanggal lampau atau batch < 1 ditolak. Rencana terkunci bila sudah punya Log.
   - Satu Log per baris rencana.
   - Packing melebihi sisa ditolak. Minus bahan boleh, dengan peringatan dikembalikan.
   - Foto QC wajib bila ada gagal.
   - Void mengembalikan saldo persis.
   - Saldo = Σ kartu tetap terjaga.
   - Telat Input untuk Log bertanggal ≤ opname.
   - Fixture.

## Di luar lingkup
Menyambung layar. Penjualan, Harga Jual, dan riwayatnya (menunggu audit). Perluasan `ck_daftar_stok` dan `ck_beranda` (setelah layar disambung).

## Wilayah berkas
Migrasi baru `supabase/migrations/20261130000[3-9]*_ck_*.sql`, `supabase/tests/p9l_*`, `docs/modul/produksi-ck/DEV-P9l.md`, `QA-P9l.md`. Jangan menyentuh `apps/web/**`, `packages/domain/src/**`, atau migrasi lain. Koreksi kecil pada migrasi P9f boleh, dengan commit terpisah dan disebut di DEV.

## Kriteria selesai
`supabase db reset` jalur 1 bersih, semua tes SQL lolos, typecheck/lint/build lolos. DEV-P9l berisi asumsi + contoh panggilan RPC. Commit, push `codex/p9l`, lapor singkat. **Jangan minta digabung.**
