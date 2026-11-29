# P9u — Inventori Stok: kelompok induk–varian (prototipe)

> Dibuat PM 1 Des 2026. Keputusan owner K1 (`skema-fase2.md` bagian 8): tiru pola Harga Produk. Untuk **C#2**, cabang `codex/p9u` dari `origin/main` (`.worktrees/p4`, jalur 2).

## Latar
Hasil masak, misalnya Minyak Bawang belum dikemas, dipecah menjadi varian kemasan seperti Botol 150 ml. Saat ini Inventori Stok menampilkan semua baris secara lepas, sehingga owner tidak bisa mengikuti hasil produksi dari induk sampai ke saldo varian (audit `AUDIT-FASE2-PROTOTIPE.md` butir 5 dan 189). Pola kelompok yang sudah disetujui owner ada di **Harga Produk** dan **Atur Barang** Penjualan (QA-P8g3).

## Lingkup
1. **Baris berkelompok di Inventori Stok**, meniru tampilan kelompok Harga Produk.
   - Baris induk adalah produk belum dikemas: nama, satuan dasar, dan saldo induk.
   - Varian tampil menjorok di bawah induknya dengan saldo masing-masing.
   - Salin kelas, ikon buka/tutup bila ada, jarak, dan perilaku HP dari Harga Produk.
   - Sebut di DEV berkas:baris yang ditiru. Jangan mendesain ulang.
   - Bahan baku dan barang tanpa varian tetap baris biasa.
2. **Induk punya Detail Stok sendiri.** Klik induk membuka Detail Stok induk, dan klik varian membuka Detail Stok varian. Tautan dan parameter `?stok=` mengikuti pola yang ada.
3. **Pencarian dan filter**:
   - Mencari nama varian tetap menampilkan induknya sebagai konteks.
   - Mencari nama induk menampilkan seluruh variannya.
   - Pagination menghitung kelompok secara utuh, jadi kelompok tidak terpotong di batas halaman. Bila ini bertentangan dengan pola Harga Produk, ikuti Harga Produk dan catat di DEV.
4. **Data**: produk fase 2 belum ada di database, jadi kelompok memakai baris `[Contoh]` seperti prototipe fase 2 lain. Contohnya `[Contoh] Minyak Bawang` dengan varian Botol 150 ml. Data bahan baku fase 1 yang asli tetap tampil seperti sekarang. Saldo dan mutasi riil disambungkan saat integrasi database fase 2 (`ck_daftar_stok` diperluas, `skema-fase2.md` §7 butir 10).
5. **Keseragaman**: tes `keseragaman-daftar.spec.ts` tetap lulus. Pagination di dasar kartu dan tepi kiri sejajar.

## Di luar lingkup
- Tidak ada migrasi atau perubahan RPC.
- Tidak mengubah kolom selain yang dibutuhkan untuk kelompok.
- Tidak menyentuh `log-produksi/`, `penjualan-ke-outlet/`, `stok-opname/`, dan menu lain. Wilayah itu sedang dikerjakan P9t.

## Tes
`tests/p9u-inventori-stok-kelompok.spec.ts`, Chromium 360/1280:
- Induk contoh tampil dengan varian menjorok di bawahnya.
- Klik induk dan klik varian membuka Detail Stok yang benar.
- Cari nama varian menampilkan induk beserta varian itu.
- Bahan baku fase 1 tetap tampil sebagai baris biasa.

Regresi spec Inventori Stok yang ada (`p5-*`, `p9r-*`, `alur-stok`, `keseragaman-daftar`) tetap lulus.

## Wilayah berkas
`apps/web/app/central-kitchen/inventori-stok/**`, data contoh fase 2 terkait, komponen bersama hanya bila dibutuhkan untuk meniru Harga Produk (tulis di DEV), tes baru, `docs/modul/produksi-ck/DEV-P9u.md`, `QA-P9u.md`, `qa-screenshot/p9u/` (360 dan 1280, disandingkan dengan Harga Produk).

## Kriteria selesai
- Tangkapan Inventori Stok dan Harga Produk bersebelahan menunjukkan pola yang sama.
- Typecheck, lint, unit, build, dan spec terkait lulus.
- DEV memuat bagian "Sisa untuk PM".
- Commit, push, lapor singkat, berhenti. Owner meninjau pratinjau sebelum digabung.
