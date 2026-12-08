# DEV BUG-11 — Kartu ringkasan stabil saat memuat

- `KartuRingkasHariIni` mempertahankan ruang panah lipat ketika rincian kosong. Panah tersembunyi dan nonaktif. Kerangka tombol utama memakai slot saat memuat jika pemanggil memberikan aksi. Setelah data tiba tanpa aksi, slot dihapus agar kartu berisi mengikuti ukuran main.
- Catatan PO lama saat ringkasan kosong memakai baris angka yang sama. Tautan **Lihat** tetap tersedia, sementara rincian yang berisi data tetap memakai susunan P22c. Revisi mempertahankan posisi catatan kosong untuk menunggu keputusan Owner karena pemindahan ke baris bawah menambah tinggi melebihi 1 px.
- Data Karyawan dan Pembayaran Supplier menampilkan kerangka lewat komponen yang sama dari permintaan pertama. Tab Perlu cek harga dan kartu Dibayar memakai status memuat dari daftar yang sudah ada. Keadaan gagal tetap mengikuti pola pesan sebelumnya. Tab, tabel, pagination, dan pesan aksi tetap menggunakan komponen sebelumnya.
- Batas 1 px berlaku untuk kartu tertutup sesuai keputusan PM. Rincian terbuka tetap mengikuti jumlah baris. Aturan ini tercantum di panduan kartu, contoh HTML, dan hub design system.

Data Karyawan meneruskan jumlah tab sebagai belum tersedia saat memuat. Komponen tab memakai bayang pada posisi angka dan menandai tab sibuk sampai jumlah aktual tersedia.
