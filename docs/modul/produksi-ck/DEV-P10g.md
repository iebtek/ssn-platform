# DEV P10g · Kartu barang stok di HP

- CSS, label kecil, dan pengosongan padding sel mengikuti kartu barang PO/Faktur P10d dari satu komponen di `_bersama/kartu-barang-hp.tsx`. Tabel stok yang sudah ada tetap menangani paging dan keadaan kosong. Peran tabel tetap tersedia ketika CSS menata baris sebagai grid.
- Form dan detail Stok Opname serta Stok Terbuang memakai kartu yang sama di bawah 640 px. Nama barang mengisi lebar kartu. Opname menata isian satuan fisik dalam dua kolom dengan hasil konversi di bawah kelompok isian. Terbuang memasangkan Jumlah dan Satuan. Ikon hapus mengikuti posisi kanan bawah kartu PO/Faktur.
- Acuan susunan, jarak, dan tombol diambil dari PO/Faktur P10d. Kolom tabel, kontrol stok, urutan baca laptop, dan perhitungan tetap memakai implementasi sebelumnya.

## Sisa untuk PM

Audit markup menemukan area berikut yang masih memakai tabel dengan wadah gulir mendatar di HP.

- Acuan Produksi, tabel Bahan masak dan Kemasan jual di `acuan-produksi/detail.tsx:150` dan `:190`, serta pemilih di `acuan-produksi/form.tsx:179`. Acuan Packing memakai tabel komposisi yang sama di `acuan-packing/page.tsx:191`.
- Rencana Produksi, tabel Produk yang Dimasak dan Total Kebutuhan Bahan di `rencana-produksi/form-rencana.tsx:132` dan `:165`.
- Log Produksi, tabel Kebutuhan Bahan dan Packing di `log-produksi/form-log.tsx:329`, `:367`, dan `:385`.
- Pemilih barang Penjualan memakai wadah gulir dan menyembunyikan Satuan di HP pada `penjualan-ke-outlet/page.tsx:76`. Ada juga tabel rincian barang Nota di `:323`.
