# DEV · P181-B · Popup pemilih barang Outlet

## Status
Baru 3 dari 8 alur yang pindah ke `PopupPilihBarang`. Sisanya menunggu izin mengubah kerangka bersama.

| Alur | Status |
|---|---|
| PO, Opname, Produk Paket | Pindah |
| Faktur, Kelompok ekstra, pemilih resep (Produk Utama, Produk Ekstra, Master Resep) | Belum |

## Hambatan
Peninjau otomatis menolak perubahan pada `central-kitchen/_bersama/popup-pilih-barang.tsx` karena tugas melarang mengubah berkas Central Kitchen. Berkas itu belum dipakai layar CK mana pun. Alur yang belum pindah akan kehilangan fitur bila kerangka tidak ditambah:

- Faktur kehilangan hitungan "n dipilih".
- Kelompok ekstra tidak bisa menyembunyikan judul kolom di HP.
- Pemilih resep kehilangan pesan kosong khusus.

## Perubahan
- Tiga popup memakai kerangka apa adanya: kolom Pilih di kiri, cari berikon, SKU di bawah nama, Batal dan `Terapkan (n)`.
- Tombol Kategori ada di popup Tambah produk (memakai `ProductFilter`). Data PO dan Opname tidak memuat kategori, menambahnya perlu perubahan database.
- Tanpa migrasi, tanpa perubahan berkas Central Kitchen.

## Beda dari sebelumnya atau dari mockup
- Nama kotak cari untuk pembaca layar menjadi "Cari atur barang" dan "Cari tambah produk" (bawaan kerangka).
- Hasil kosong menampilkan "Tidak ada hasil" (bawaan kerangka).
- Kerangka tidak membuang spasi di awal atau akhir kata cari.
- Tombol Kategori berada di bawah kotak cari, mockup menaruhnya di samping.

## Sisa untuk PM
- `apps/web/app/outlet/faktur-pembelian/barang.tsx` (masih punya "Pilih semua hasil").
- `apps/web/app/outlet/produk-utama/ekstra.tsx`.
- `apps/web/app/outlet/_produk/resep.tsx`.
