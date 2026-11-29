# P9f — Database Acuan Packing + Acuan Produksi (ditahan di cabang)

> Dibuat PM 29 Nov 2026 (owner 2 A). Satu agent: C#1, cabang `codex/p9f` (`.worktrees/p3`, jalur 1) dari `origin/main` terbaru.
> **Status: ditahan.** Cabang ini **tidak digabung** ke `main` sampai owner OK prototipe fase 2 dan `docs/modul/produksi-ck/skema-fase2.md` final (bahasan audit T4 bisa menambah kolom jejak). Jadi buat perubahan yang mudah disesuaikan, dan catat asumsi di DEV.
> Dasar: `skema-fase2.md` bagian 1 (hak per peran), 2 (perubahan `ck.produk`, `ck.bahan`), 3 "Acuan", 4 (RPC Acuan); PRD 162–164, 169–170, 173–174, 178–179; P9a1 (`packages/domain/src/produksi/acuan.ts` + `fixtures/produksi-acuan.json`); kontrak impor `docs/modul/produksi-ck/DEV-P9c.md`.

## Lingkup (database saja; layar tetap prototipe)
1. **Migrasi**:
   - Perubahan `ck.produk`: jenis Produk / Sub Produk / Varian, `acuan_packing_id`, `dihapus_pada`. Data lama dipetakan dan dicatat di DEV, termasuk produk Dagang dinonaktifkan.
   - `ck.bahan.bisa_dijual`.
   - Tabel baru `ck.satuan_kemasan`, `ck.acuan_packing`, `ck.acuan_packing_bahan`, `ck.resep_versi`, `ck.resep_baris`, `ck.resep_kemasan`, dengan kolom jejak pola fase 1 (dibuat/diubah oleh dan pada) dan `riwayat_status` bila status berubah.
   - Indeks unik sebagian: satu Aktif dan satu Draf per produk.
   - RLS aktif. Tanpa akses tabel langsung dari klien, semua lewat RPC.
2. **RPC** (`security definer`, `set search_path=''`, cek peran lewat `peran_saya()` sesuai tabel hak bagian 1, `GRANT` eksplisit):
   - `ck_atur_satuan_kemasan`, `ck_simpan_acuan_packing`, `ck_hapus_acuan_packing` (ditolak bila dipakai).
   - `ck_acuan_baru`, `ck_simpan_draf_resep` (ketukan kedua tidak membuat Draf kedua), `ck_buang_draf_resep`.
   - `ck_aktifkan_resep`: validasi P9a1, bekukan harga dan modal standar, Aktif lama menjadi Diganti, Varian dibuat atau diaktifkan otomatis.
   - `ck_hapus_produk` / `ck_nonaktifkan_produk`.
   - `ck_impor_resep_draf`: menerima JSON sesuai kontrak DEV-P9c, membuat Draf, dan bila dijalankan dua kali hasilnya sama.
   - Fungsi baca `ck_acuan_produksi`, `ck_acuan_packing` (+ rincian satu acuan).
3. **Angka harus sama dengan domain**: modal standar (rekursi ≤ 3 tingkat), modal packing, dan tolakan putaran sub-resep di database wajib lolos contoh kasus `packages/domain/fixtures/produksi-acuan.json` yang sama (pola fixture bersama TS + SQL fase 1).
4. **Tes SQL** di `supabase/tests/p9f_*.test.sql`:
   - Hak per peran: Inventory tidak bisa Aktifkan / Acuan Baru / Hapus.
   - Satu Aktif + satu Draf.
   - Aktif dan Diganti tidak bisa diubah.
   - Hapus Acuan Packing yang dipakai ditolak.
   - Varian otomatis.
   - Impor dua kali sama.
   - Fixture modal.
   - Peran tanpa akses CK ditolak.

## Di luar lingkup
- Menyambung layar Acuan Produksi / Acuan Packing ke database. Dikerjakan setelah owner OK prototipe.
- Rencana, Log, Penjualan, Harga Jual: menunggu bahasan audit.
- Menjalankan impor dengan Excel asli ke Staging.

## Wilayah berkas
Migrasi baru `supabase/migrations/20261130*_ck_acuan*.sql`, `supabase/tests/p9f_*`, `packages/db` (tipe hasil generate) bila perlu, `docs/modul/produksi-ck/DEV-P9f.md`, `QA-P9f.md`. Jangan menyentuh `apps/web/**`, `packages/domain/src/**`, migrasi lama, atau migrasi Beranda P9d (`20261129000300_ck_beranda.sql`).

## Kriteria selesai
- Migrasi berjalan bersih dari nol (`supabase db reset` jalur 1), semua tes SQL lama + baru lolos, typecheck, lint, dan build lolos.
- DEV-P9f: daftar asumsi yang bisa berubah karena audit atau revisi prototipe, pemetaan data lama `ck.produk`, dan contoh panggilan tiap RPC.
- Commit, push `codex/p9f`, lapor singkat. **Jangan minta digabung**, karena status cabang ini ditahan.
