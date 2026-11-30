# P11c: Sambung layar Acuan Produksi + Acuan Packing ke database, dan Impor Resep

> Dibuat PM 30 Nov 2026. Untuk **C#1**, cabang `codex/p11c` (`.worktrees/p3`, jalur 1).
> Acuan: `skema-fase2.md` bagian 9 (final), kontrak RPC `DEV-P9f.md` (dibawa P11a), kontrak pembaca resep `DEV-P9c.md`. Layar = prototipe yang sudah owner setujui, **tidak diubah tampilannya**.

## Dasar cabang
- Buat dari `origin/codex/p11-gabung` (P11a + P11b, sedang CI). Setelah P11a/P11b masuk `main`, rebase ke `origin/main` sebelum lapor selesai.
- **C#2 sedang P10i** (kartu HP) di `acuan-produksi/detail.tsx`, `acuan-produksi/form.tsx`, `acuan-packing/page.tsx`. Jangan ubah markup/kelas tabel di sana; ganti sumber data saja. Bila P10i sudah di `main` saat kamu selesai, rebase dan selesaikan bentrok dengan mempertahankan kartu HP P10i.

## Lingkup
1. **Acuan Produksi dan Acuan Packing** membaca/menulis lewat view dan RPC P9f, menggantikan `contoh.ts`/`data-acuan.ts` (data contoh hanya tersisa untuk tes bila perlu):
   - Daftar, detail versi, Draf/Aktifkan/Buang Draf, Kemasan jual (Varian), Hapus produk (alasan dari `alasanHapusAcuan`), Acuan Packing tambah/ubah/hapus.
   - Hak per peran mengikuti skema bagian 1 (tombol yang tidak boleh disembunyikan/ditolak seperti prototipe).
   - Pesan galat RPC ditampilkan dengan pola galat fase 1.
   - Pola sambung data sama dengan layar fase 1 (mis. Bahan Baku, Stok Opname): paket `@ssn/db`, sesi data, muat ulang di latar.
2. **Impor Resep** (keputusan owner T1: pola P3i, masuk sebagai Draf):
   - Tombol "Impor" khusus Owner di Acuan Produksi, memakai **dialog impor Bahan Baku yang sudah ada** (`bahan-baku/impor.tsx`) sebagai acuan komponen, bukan desain baru. Letaknya ikuti posisi tombol Impor di Bahan Baku.
   - Berkas dibaca di peramban dengan `bacaResepImpor` (P9c). Pratinjau menampilkan jumlah dibuat / dilewati / perlu ditinjau dan daftar nama yang bermasalah, lalu Owner menekan Impor → `ck_impor_resep_draf`.
   - Workbook owner **tidak disalin ke repo** dan isinya tidak dicetak di log/DEV selain jumlah dan nama.
3. **Laporan K2** di `DEV-P11c.md`: jalankan `python3 scripts/ck/cek-impor-resep.py --masalah` di laptop, tulis jumlah (Draf, varian kemasan, perlu tinjau) dan **nama** yang hilang/berbeda terhadap angka PRD (96/13 vs 99/16, Bumbu Kuah Creamy Kerry). Tanpa takaran/harga.
4. Lencana "Prototipe" di dua layar ini **tetap** (dihapus serentak setelah gelombang 3).

## Di luar lingkup
- Menjalankan impor di Staging. Owner yang menekan Impor di link pratinjau/Staging setelah digabung.
- Rencana, Log, Penjualan, Harga Produk, Inventori Stok.

## Tes
- Playwright Chromium 360/1280 dengan database lokal: buat Draf, Aktifkan, buat versi baru, Kemasan jual, Hapus ditolak bila pernah dipakai, Acuan Packing, akses per peran (Owner, Manager, Inventory sesuai hak; akun di luar CK ditolak).
- Impor: fixture sintetis P9c lewat dialog → jumlah sesuai, impor ulang melewati yang sudah ada.
- Typecheck, lint, unit, build lulus.

## Wilayah berkas
- `apps/web/app/central-kitchen/acuan-produksi/`, `acuan-packing/`, `packages/db` (fungsi baca/tulis) bila perlu, `tests/`, `docs/modul/produksi-ck/DEV-P11c.md`, `QA-P11c.md`.

## Kriteria selesai
- Dua layar memakai data database, angka modal Bumbu Kencur dari fixture cocok bila tersedia (bila tidak, tulis di DEV).
- Commit, push, lapor singkat, berhenti.
