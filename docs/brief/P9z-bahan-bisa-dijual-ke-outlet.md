# P9z: Tanda "Bisa dijual ke Outlet" di Bahan Baku

> Dibuat PM 30 Nov 2026. Owner minta dikerjakan sekarang, tidak menunggu integrasi fase 2. Untuk **C#3**, cabang `codex/p9z` dari `origin/main` (`.worktrees/p5`, jalur 3).

## Latar
- **PRD 164** (owner, 28 Nov): barang dagang seperti Cup Sablon, Aluminium Foil Tray, Squash, Sirup, dan Mie dicatat sebagai **Bahan Baku** bertanda **"Bisa dijual ke Outlet"**. Bahan itu masuk lewat Faktur, keluar lewat Penjualan ke Outlet, dan stoknya tidak terbelah.
- **PRD 180, 183, 189**: barang bertanda itu muncul di **Harga Produk** dalam kelompok terakhir "Bahan Baku", dan di **Atur Barang** Penjualan ke Outlet.
- **Skema fase 2** (`docs/modul/produksi-ck/skema-fase2.md` baris 28): `ck.bahan` ditambah `bisa_dijual boolean default false`.

Kondisi saat ini:
- Harga Produk dan Penjualan ke Outlet masih prototipe dengan data contoh (`penjualan-ke-outlet/contoh.ts`, `bisaDijual: true` pada 2 barang `[Contoh]`).
- Form Bahan Baku, yang sudah memakai database asli fase 1, belum punya tanda itu.

## Lingkup
1. **Migrasi** `supabase/migrations/20261129000400_ck_bahan_bisa_dijual.sql`:
   - Pakai timestamp ini, sebelum migrasi fase 2 yang ditahan di `codex/p9f`/`codex/p9l` (20261130000100+).
   - `alter table ck.bahan add column bisa_dijual boolean not null default false`.
   - Perbarui RPC simpan bahan (`ck_simpan_bahan`, versi terakhir di `20261127000200_ck_sku_satuan_opsional.sql:63`) agar menerima `bisa_dijual`.
   - Perbarui RPC/tampilan baca bahan yang dipakai `bahan-baku/data.ts` agar mengembalikan kolomnya.
   - Hak akses mengikuti siapa yang sekarang boleh menyimpan bahan.
   - Ikuti pola migrasi `create or replace` yang ada. Jangan mengubah migrasi lama.
2. **Form Bahan Baku** (`bahan-baku/form.tsx`):
   - Tambah centang **"Bisa dijual ke Outlet"** dengan keterangan kecil "Muncul di Harga Produk dan Penjualan ke Outlet".
   - Pakai komponen Checkbox/Field yang sudah ada di form CK lain. Tulis di DEV berkas:baris yang ditiru.
   - Bawaan: tidak dicentang.
3. **Daftar Bahan Baku**: tambah kolom **"Dijual ke Outlet"** (Ya/—) yang bisa diatur lewat tombol **Kolom** dan disembunyikan secara bawaan bila pola menu lain begitu. Ikuti keseragaman `keseragaman-daftar.spec.ts`.
4. **Harga Produk dan Penjualan (prototipe)**:
   - Kelompok "Bahan Baku" di Harga Produk dan pilihan Atur Barang di Penjualan **membaca bahan asli** yang `bisa_dijual = true` dan aktif, lalu menggabungkannya dengan barang `[Contoh]`.
   - Harga jual dan transaksi penjualan tetap prototipe (sesi contoh, belum tersimpan, keterangan "Prototipe" tetap tampil).
   - Bila bahan asli gagal dimuat, data contoh tetap tampil seperti pola Beranda (P9d).
5. **Impor data awal**: jangan diubah. Owner menandai bahan dagang secara manual.

## Di luar lingkup
- Tabel `ck.harga_jual` dan penjualan asli (integrasi fase 2).
- Pembatasan role baru.
- Menu lain.

## Tes
- **Uji migrasi**: kolom ada, bawaan false, RPC simpan menerima dan mengembalikan nilainya. Ikuti pola tes database yang ada.
- `tests/p9z-bahan-bisa-dijual.spec.ts`, Chromium 360 dan 1280:
  1. Buat bahan uji, centang "Bisa dijual ke Outlet", simpan.
  2. Buka ulang: centangnya tetap.
  3. Bahan itu muncul di kelompok "Bahan Baku" Harga Produk dan di Atur Barang Penjualan.
  4. Hapus centang: bahan itu hilang dari keduanya.
- Regresi Bahan Baku (`p3-*`, `satuan-bahan`), Harga Produk, Penjualan, dan `keseragaman-daftar` tetap lulus.

## Wilayah berkas
- Migrasi baru.
- `apps/web/app/central-kitchen/bahan-baku/**` kecuali dialog Hapus di `_bersama/induk.tsx`, yang sedang diganti P9x.
- `harga-produk/**`, serta `penjualan-ke-outlet/contoh.ts`/`sesi.ts` sebatas sumber barang.
- `packages/db` bila tipe perlu ditambah.
- Tes.
- `docs/modul/produksi-ck/DEV-P9z.md`, `QA-P9z.md`, dan `qa-screenshot/p9z/`.

## Kriteria selesai
- Owner bisa mencentang bahan di Bahan Baku lalu melihatnya di Harga Produk dan Penjualan ke Outlet di pratinjau.
- Typecheck, lint, unit, build, uji migrasi, dan spec terkait lulus.
- DEV memuat bagian "Sisa untuk PM" (termasuk catatan untuk skema fase 2: baris `ck.bahan` sudah dikerjakan).
- Commit, push, lapor singkat, berhenti. Owner meninjau pratinjau sebelum digabung.
