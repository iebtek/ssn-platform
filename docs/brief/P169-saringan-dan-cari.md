# P169 · Samakan tampilan tahap 2: saringan, Kolom dan Cari (cabang `codex/p169`)

**Tujuan:** layar yang masih punya tombol saringan atau kotak Cari sendiri tampil sama dengan komponen bersama, mockup dan Design Hub. Owner `LOCK P169` 27 Des 2026.

Kartu Owner P169 dibagi dua agent. Brief ini hanya **saringan, Kolom, Cari dan jarak baris panel**. Unggah berkas, Keterangan dan pesan galat ada di `P169-B` (agent lain, sedang jalan bersamaan): jangan disentuh. Di berkas yang sama, ubah hanya elemen wilayahmu dan jangan memformat ulang baris lain.

## Bacaan
- `AGENTS.md`, `CLAUDE.md`, `docs/panduan/design-system/` (terutama `filter-pagination.html`, `tabel.html`).
- `docs/brief/P165-penyelarasan-tampilan.md` (nilai wajib isian dan filter).
- Di laptop saja, jangan disalin ke repo: `/Users/iebtek/Documents/claude-project/audit-gaya-26des/AUDIT-ISIAN.md` dan `/Users/iebtek/Documents/claude-project/acuan-popup-buat-pengajuan/index.html`. Audit dibuat sebelum P164–P168, jadi cocokkan dulu dengan kode dan browser sekarang.

## Diminta
1. **Tombol saringan dan Kolom salinan** ikut komponen bersama (`apps/web/app/central-kitchen/_bersama/filter.tsx`, `bilah-filter.tsx`): tinggi 36, sudut, garis, bayangan, ukuran huruf, ikon dan lencana sama. Periksa paling sedikit: `central-kitchen/purchase-order/filter.tsx` (tombol Supplier dan Kolom tampak 32), `central-kitchen/inventori-stok/{filter,kolom}.tsx`, `gaya/table-filter.tsx`, `outlet/inventori-stok/kolom.tsx`, `outlet/lapor-kerusakan/page.tsx` (saringan Outlet dan Cari `text-sm`). Lebih baik memakai komponen bersama daripada menyalin kelas.
2. **Semua kotak Cari** tinggi 36 dan berikon kaca pembesar, termasuk yang di dalam popup dan di luar `BilahFilter`: antara lain `_bersama/{dokumen,isian}.tsx`, popup barang PO/Faktur, Stok Opname/Terbuang, Atur Produk di Rencana Produksi, Penjualan ke Outlet, Pengantaran Barang, Komponen Gaji per karyawan, popup dan daftar Outlet (Bahan Baku, Inventori Stok, Produk, Master Resep, `pilih-barang-ck`). Telusuri sendiri dan tulis daftar yang diperiksa di QA. Satu ikon saja per kotak.
3. **Jarak baris panel Jenis/Kolom** sama dengan mockup (sisa P166: langkah baris sekarang 36, mockup baris 34 tanpa jarak tambahan).
4. **Design Hub** diperbarui bila komponen bersama berubah.

## Tidak termasuk
Aturan bisnis, hak akses, database, migrasi, alur layar, isi saringan, urutan atau nama kolom, teks. Perilaku pilih, hapus pilihan, pencarian dan simpanan pilihan Kolom tidak berubah.

## Tes yang boleh diubah
Hanya asersi yang menguji ukuran lama: tinggi tombol saringan/Kolom/Cari, ada tidaknya ikon Cari, dan langkah baris 36 di `tests/p166-revisi-tampilan.spec.ts`. Sebut tiap asersi yang diubah (nilai lama ke baru) di laporan. Asersi lain tidak boleh dilonggarkan atau dihapus.

## Cara uji Owner (Staging, HP dan laptop)
1. Purchase Order: semua tombol saringan dan Kolom sama tinggi.
2. Stok Opname, buat dokumen, buka popup pilih barang: kotak Cari berikon.
3. Outlet, Inventori Stok dan Bahan Baku: saringan dan Cari sama dengan layar lain.

## Bukti
- Tes Playwright mengukur **pada elemennya** (tinggi 36, ikon Cari ada, satu per kotak) di 360 dan 1280. Tunggu animasi selesai (`getAnimations()` lalu `finished`) sebelum mengukur panel atau laci.
- Jalankan typecheck, lint, tes, build (`scripts/lokal/jalur.mjs`, jalur sendiri) dan tes layar yang disentuh termasuk P165, P166, P168, P137. Matikan Supabase sesudahnya.
- Tangkapan 360 dan 1280, terang dan gelap, data buatan, di `docs/modul/ui/qa-screenshot/p169/`; tes hanya menulis ke `docs/` bila `SSN_TANGKAPAN=1`.
- `docs/modul/ui/DEV-P169.md` dan `QA-P169.md`: hanya yang benar-benar terbukti. Yang belum diperiksa disebut satu per satu. Jangan menulis Owner sudah mengukur atau menguji apa pun.
