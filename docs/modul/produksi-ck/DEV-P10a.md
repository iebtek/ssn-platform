# DEV P10a — Barang dan aksi detail di daftar

- Stok Opname dan Stok Terbuang memakai tabel daftar yang sudah ada. Kolom Barang dan Total barang tampil sejak awal dan dapat diatur lewat Kolom. Nomor berupa teks biasa. Baris Void memakai `AksiBaris` dengan ikon mata seperti Rencana dan Log Produksi. Menu titik tiga pada status lain tetap dipakai.
- Rencana Produksi mempertahankan `TabelCK` dan ikon mata yang sudah ada. Tanggal menjadi teks biasa. Nama masuk ke Produk dan hitungan pindah ke Total produk. Kedua layar stok dan Rencana memakai `kolomAngka` untuk hitungan.
- `SelBarang({ barang, cari })` mengikuti mockup tab Stok Opname dan Rencana. Nama yang cocok didahulukan, urutan di masing-masing kelompok tetap, dan bagian pertama yang cocok disorot dengan token `warning`. Daftar lengkap dalam urutan asli tersedia lewat `title`. Sel satu baris dan terpotong di batas 16 rem. Pencarian stok kembali ke halaman pertama saat kata pencarian berubah.
- Migrasi `20261129000500` menambah `barang text[]` di akhir kedua view sambil mempertahankan `security_barrier`, izin, dan filter akses. Array menyimpan satu posisi per baris. Nama bahan atau produk yang masih ada di master tetap muncul, termasuk yang nonaktif atau sudah dihapus lunak. Master yang hilang menghasilkan NULL. Layar tetap menghitung baris itu dan melewati posisi NULL saat menampilkan nama. Jika skema lama menolak kolom dengan `42703` atau `PGRST204`, daftar tetap bisa dibuka dan dua kolom baru menampilkan “—”.

- Penjualan ke Outlet memakai ikon mata langsung lewat `AksiBaris` khusus baris Void, mengikuti Stok Opname. Tes lintas menu mewajibkan tombol Lihat langsung pada baris Void.

## Perbaikan regresi pemuatan daftar

Daftar Opname dan Terbuang kembali memakai `semua()` untuk paging dan meneruskan pesan database asli. Pada `42703` atau `PGRST204` yang menyebut kolom `barang`, pembacaan diulang dengan skema lama. Jalur galat koneksi tetap memakai penanganan yang sudah ada.

## Sisa untuk PM

- P10b memakai kontrak `SelBarang` untuk PO dan Faktur. Acuan Produksi juga mengikuti cakupan P10b. Tampilan Inventori Stok tetap wilayah P10c.
- `apps/web/app/central-kitchen/purchase-order/daftar.tsx:227` memakai menu Aksi berdasarkan seluruh isi daftar. Purchase Order dan Faktur bisa menampilkan Void dengan menu titik tiga bila ada dokumen lain dengan tiga aksi atau lebih. Kedua layar masuk wilayah P10b.
