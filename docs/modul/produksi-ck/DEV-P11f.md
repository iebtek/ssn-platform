# DEV P11f — Inventori Stok dan Beranda

Inventori Stok mempertahankan tabel dan pola induk–varian P9u. Induk dan setiap varian mengambil saldo periode dan membuka Detail Stok berdasarkan ID masing-masing. Hasil Produksi, Pakai Produksi, dan Terjual dibaca dari buku stok. Saat pencarian cocok dengan varian, induknya ikut tampil sebagai konteks, termasuk di halaman lanjutan. Satuan varian yang panjang memakai pola potong teks `TeksSel` seperti nama barang, dengan teks penuh di atribut judul, supaya lebar tabel laptop tetap sama.

Detail produk memakai kartu Informasi stok dan Pergerakan Stok yang sudah dipakai bahan baku di P10c. Harga modal dibaca lewat view yang sama. Riwayat Harga Beli tetap khusus bahan. Mutasi Penjualan membawa ID, nomor, dan tanggal Nota melalui `ck_kartu_stok`. Tautannya memakai `?id=<UUID>`, yang dibuka layar Penjualan melalui commit P11e `7955c62`.

Beranda memakai kartu P9d dan satu panggilan `ck_beranda()`. Produksi WIB hari ini mencakup Rencana dan Log di luar Rencana. Sisa Log yang belum selesai dihitung dari hasil masak dikurangi penggunaan saat packing dan gagal QC. Daftar kekurangan membandingkan kebutuhan Rencana aktif hari ini dan besok dengan saldo saat ini. Waste tujuh hari menjumlahkan kekurangan hasil terhadap standar dan gagal QC per produk, lalu membaginya dengan jumlah hasil standar. Grafik memakai nilai Faktur Diterima dan Nota Final. Hari tanpa transaksi bernilai nol. Perbandingan nilai stok tujuh hari sebelumnya mempertahankan rumus P9d berbasis harga historis bahan.

Migrasi `20261201002000` menambah kolom di akhir view dan hasil rekap. `20261201002100` menambah `produksi` dan `penjualan` di respons Beranda. Keduanya memakai fungsi izin CK dan izin baca harga yang sudah ada untuk Owner, Manager, dan Inventory. Layar memakai format angka dan kondisi galat Indonesia yang sama. Tidak ada perubahan pada lencana Prototipe.

## Sisa untuk PM

- Gabungkan P11e beserta `7955c62` agar tautan pergerakan Terjual langsung membuka Nota. P11f memeriksa URL terhadap ID dan nomor transaksi yang dipilih.
- Pratinjau memakai skema Staging. Jadwalkan pemeriksaan data produk dan ringkasan fase 2 setelah migrasi terpasang lewat main.
- Riwayat Harga Jual menunggu audit T4.
