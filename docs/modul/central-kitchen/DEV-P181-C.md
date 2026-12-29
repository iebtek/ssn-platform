# DEV P181-C · Popup pemilih barang Central Kitchen

Enam pemakai Central Kitchen sekarang memakai `PopupPilihBarang` dari P181-A/B.

- Purchase Order memakai kolom Pilih, Nama, Kategori, dan Satuan.
- Penjualan ke Outlet memakai kolom Pilih, Barang, Stok CK, Satuan, dan Harga Jual. Kepala kelompok, saringan Jenis/Kategori, SKU dari view `ck_harga_produk`, serta data harga dan stok tetap dipakai.
- Stok Opname memakai kolom Pilih, Nama, Kategori, Satuan, Jenis, dan Stok Sistem atau Stok Tersedia.
- Acuan Produksi dan Acuan Packing memakai pemilih bahan bersama dengan SKU di bawah nama, saringan Kategori, dan pencarian nama/SKU.
- Rencana Produksi memakai pemilih produk bersama, pilihan terkunci tetap nonaktif, dan pesan khusus saat produk aktif belum tersedia.

Semua popup memakai pencarian sebelum pagination, hitungan `n dipilih`, tombol `Terapkan (n)`, kolom Pilih dan Nama beku di HP bila tabel bergeser, serta tanpa Pilih Semua. Warna utama mengikuti tema oranye Central Kitchen. SKU Penjualan diteruskan dari kolom yang sudah tersedia pada view `ck_harga_produk`. Tidak ada migrasi atau RPC baru.

## Kerangka yang digunakan

Kerangka P181-B dari `origin/codex/p181` commit puncak `24721f0f` sudah digabung ke cabang ini melalui merge commit `f83ee221`. Tidak ada perubahan pada Outlet atau kerangka bersama di luar kebutuhan pemakai CK.

## Sisa

Tidak ada sisa implementasi yang membutuhkan migrasi atau RPC. Kategori per barang pada beberapa katalog CK memang belum tersedia dari sumber data lama, sehingga saringan Kategori hanya diaktifkan pada pemakai yang sudah memiliki kategori. Pagination memakai data lengkap yang sudah dikirim pemakai ke klien.

## Koreksi tinjauan PM

- `Terapkan (n)` PO/Faktur kini langsung meneruskan ID pilihan baru ke `simpanBarang`, sehingga tambah, hapus, `isiDariNota`, dan galat barang tidak tersedia memakai pilihan yang benar.
- State pencarian dan hasil pencarian lama di alur PO dihapus karena pencarian dan pagination sudah ditangani popup bersama.
- `Hapus filter` Stok Opname mengosongkan cari dan Kategori. Pergantian Kategori mengembalikan halaman ke 1 pada popup CK.
- Atur Kemasan memakai kolom Pilih, Nama, dan Satuan tanpa kolom Kategori kosong. Pilihan Rencana Produksi diurutkan berdasarkan nama sebelum dikirim ke popup.
- Tes P4 menekan Terapkan untuk menambah, menghapus, dan menambah kembali baris barang. Tidak ada migrasi, RPC, perubahan hak akses, atau P179.
