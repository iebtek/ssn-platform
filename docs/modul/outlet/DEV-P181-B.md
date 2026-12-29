# DEV · P181-B · Popup pemilih barang Outlet

Semua 8 alur Outlet memakai `PopupPilihBarang`: PO, Stok Opname, Faktur Pembelian, Produk Paket, Kelompok Ekstra di Produk Utama, dan pemilih resep pada Produk Utama, Produk Ekstra, serta Master Resep.

- Tata letak mengikuti Tambah produk di Produk Paket dan mockup Owner pada tab 3. Kolom Pilih di kiri, cari berikon, SKU atau kode di bawah nama, serta Batal dan Terapkan (n). Faktur mempertahankan hitungan terpisah dan centang seluruh hasil sudah dihapus.
- Pemilih resep tetap membawa takaran dan satuan lama, menampilkan harga modal dan status, serta mempertahankan pesan kosong dan catatan khusus. Kolom Pilih/Nama beku saat tabel digeser di HP, mengikuti pola TabelGeser di pemilih Penjualan ke Outlet. Kelompok ekstra mempertahankan ringkasan aturan di HP serta kolom Aturan dan Pilihan & Harga Kasir di laptop.
- Produk Paket memakai saringan Kategori sesuai kategori pada setiap produk. Saringan ada di samping pencarian, mengikuti mockup. Pencarian mengabaikan spasi di awal dan akhir.

## Kerangka untuk C#5

Commit `d8586103` menambah `tampilkanJumlah`, `pakaiPagination`, `pesanKosong`, `catatan`, `galat` dan `bekukanKolom`. Berikan daftar lengkap setelah saringan kategori ke `baris` bila memakai `pakaiPagination`. Pencarian dilakukan sebelum pagination dan halaman kembali ke awal saat pencarian berubah. Tambahkan `kelompok` ke baris yang berurutan untuk menampilkan kepala kelompok. `kolom` menerima label biasa atau objek dengan `judul`, `className`, dan `angka`. Slot pagination lama tetap didukung.

## Sisa untuk PM

- Kategori per barang belum tersedia pada pemilih PO, Stok Opname, Faktur Pembelian, Kelompok Ekstra, Tambah bahan, dan Pilih master resep. Katalog di popup tersebut tetap memakai data dan hak akses asal. Menambah saringan di sana perlu memasok kategori per barang dari luar layar.
- Pemakai Central Kitchen dialihkan oleh C#5. Satu-satunya perubahan di folder Central Kitchen ada pada kerangka bersama.
