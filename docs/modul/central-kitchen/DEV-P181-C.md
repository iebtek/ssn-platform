# DEV P181-C · Pemilih Central Kitchen

- Purchase Order, Stok Opname, Acuan Produksi, Acuan Packing, dan Rencana Produksi memakai label kolom **Pilih** dan centang per baris. Stok Opname juga melepas **Pilih semua bahan**. Pemakai formulir bersama di Faktur manual CK dan Stok Terbuang mempertahankan perilaku asal.
- Penjualan ke Outlet memakai label **Pilih** yang terlihat. Kotak centang per baris, kelompok barang, dan saringan Jenis/Kategori tetap memakai pola pemilih Penjualan yang ada.
- Acuan Produksi dan Acuan Packing menampilkan SKU bahan di bawah nama dan bisa menemukan bahan melalui SKU. Keduanya memakai komponen pemilih yang sama dari Acuan Produksi. Nama sumber yang belum punya SKU tampil seperti sebelumnya. Susunan label, cari berikon dan posisi SKU mengikuti contoh popup Produk Paket serta mockup CK pada tab 3.

## Sisa untuk PM

1. `PopupPilihBarang` dari P181-A perlu menampilkan teks **n dipilih** terpisah dari tombol **Terapkan (n)** dengan angka dari draf pilihan yang sama. Saat ini draf hanya bisa diakses di dalam kerangka. Ini menahan perpindahan keenam alur.
2. Slot pagination perlu menerima daftar setelah pencarian, sehingga filter bekerja pada seluruh hasil dan hitungan pilihan bertahan ketika halaman berganti. Pagination Stok Opname saat ini disediakan `Tabel` lewat `usePagingDetail` dengan 10 baris awal. Di Purchase Order, pagination saat ini ada di tabel rincian formulir. Popup-nya menampilkan semua hasil cari dalam tabel bergulir.
3. Kerangka perlu menampung kepala kelompok dan pesan galat dengan tombol coba lagi untuk Penjualan, pesan hasil kosong dengan tautan Acuan Produksi untuk Rencana, serta tindakan reset filter Stok Opname. Pertahankan kepala angka di Penjualan, area tabel bergulir dan kolom Pilih/Nama beku di HP mengikuti U7. Pencarian Stok Opname perlu tetap menemukan induk melalui nama atau SKU varian.
4. Pemilih Rencana saat ini menerima nama dan satuan tanpa Kategori atau SKU dari pemanggil di `rencana-produksi/form-rencana.tsx`. Pemilih Penjualan menerima kategori. View `ck_harga_produk` sudah menyediakan SKU, tetapi `penjualan-ke-outlet/data.ts` dan tipe `Barang` di `penjualan-ke-outlet/nota.ts` belum meneruskannya. Sambungan data ini memerlukan perluasan wilayah berkas dari PM. Kerangka dan Outlet masih dipegang fase B.

Perubahan ini terbatas pada antarmuka pemilih dan tes. Skema, hak akses, dan fungsi penyimpanan barang mengikuti jalur yang sudah ada.
