# P8a · Revisi Acuan Produksi dan Acuan Packing

- Mengikuti layar 1–3 pada opsi **Hanya dua kolom** di mockup Owner. Pembungkus lokal memakai lebar area isi 1.000 px. Ringkasan menempel di kanan pada area lebar, pindah ke atas pada area sempit, dan nilai utama ikut bilah bawah. Urutan tombol draf mengikuti U31.
- Acuan Packing mencatat komposisi untuk satu kemasan. Isi produk dan nama stok turunannya berada di Kemasan jual pada Acuan Produksi sesuai keputusan 170. Perubahan Packing dibagikan lewat memori tab saat berpindah menu. Modal kemasan ditampilkan dari isi dikali modal per satuan produk ditambah modal packing.
- Semua peran CK melihat modal sesuai keputusan 169 yang memperbarui 160 dan 165. Owner dan Manager dapat menambah acuan produksi, mengaktifkan draf, serta membuat dan mengubah Acuan Packing. Inventory dapat menyunting draf resep dan membaca Acuan Packing.
- Sumber resep berasal dari bahan atau produk dengan resep aktif. Produk sumber diberi penanda Sub Produk. Susut hanya ditandai pada acuan sesuai keputusan 172. Berat aktual masuk lingkup Log. Acuan Baru membuat contoh produk bersama Draf versi 1.
- Perhitungan Minyak Bawang menggunakan tiga bahan dan biaya tambahan 10%. Versi Aktif contoh menggunakan 5% untuk menampilkan pembanding Rp4.200 per 100 g seperti mockup. Satu bahan ekstra tanpa harga hanya muncul di pemilih sumber agar penolakan aktivasi bisa dicoba. Data contoh bersama tetap di `contoh.ts`.
- Acuan Packing dan Acuan Produksi menghitung contoh di memori tanpa permintaan data CK. Nama turunan Kemasan jual ditampilkan dari nama produk dan acuan packing. Pengecualian nama Refill mengikuti nama SKU contoh dari brief. Sesi QA memakai Supabase lokal.
- Pembanding HPP saat sambung data adalah versi aktif hasil impor HPP Database, sesuai jawaban PM.
- Menu Acuan Packing dan identitas detail 16 px (U29) menjadi pekerjaan C#3. Pengujian integrasi memakai salinan lokal dengan kedua perubahan tersebut. Berkas bersama pada cabang C#1 tidak diubah.

## Keputusan tinjauan PM atas 27ed14d

1. Catatan resep menjadi isian putih pada kartu Catatan paling bawah. Catatan mengikuti versi dan tampil pada kartu resep cetak. Saat integrasi, nilai awal diambil dari impor bila tersedia. Prototipe memakai catatan contoh.
2. Saat aktivasi, versi menyimpan salinan harga per satuan bahan atau produk sumber, modal tiap packing, serta satuan hasil. Versi Diganti memakai salinan tersebut. Versi Aktif dan Draf menghitung dari harga terkini.
3. Bilah aksi dan tombol Cetak memakai teks saja. Hapus memakai outline dan teks merah seperti di PO. Tautan Kembali menyebut nama menu. Ikon Plus tetap ada pada tombol Atur.

## Tinjauan Owner P8r A

- Acuan Baru mengikuti pola PO. Tombol membuka Draf kosong, nomor dibuat setelah Simpan Draf, lalu detail baca saja menampilkan pesan setelah kepala halaman. Validasi nama, satuan, dan hasil standar berjalan saat simpan. Draf boleh menyimpan takaran nol untuk dilengkapi kemudian. Aktivasi tetap mensyaratkan jumlah positif. Draf tersimpan di memori tab dan dapat dibuka ulang setelah pindah menu.
- Satuan hasil menerima teks bebas hingga 15 karakter. Daftar saran memakai satuan dari produk contoh dan draf tersimpan. Kategori baru mengikuti pola Bahan Baku dan tersedia lagi setelah disimpan.
- Kartu produksi, packing, ringkasan, dan catatan memakai gaya kartu fase 1. Pemilih bahan memakai tabel, filter kategori, pencarian, dan centang semua hasil seperti PO. Kolom tambahan pada Produksi adalah Jenis. Data contoh memakai nama, kategori, dan satuan tanpa SKU.
- Nama Kemasan dan Nama di Daftar Stok dapat turun baris agar nama lengkap terbaca. Owner dan Manager dapat beralih dari detail Packing ke form lewat tombol Ubah.

## Tinjauan Owner P8r B

- Hasil standar dan Draf diberi lebar minimum di daftar. Judul dan isi Draf berada di tengah kolom dengan jarak dasar mengikuti tabel bersama U19. Di HP, kolom Nama tetap beku dan Aksi ikut bergulir agar Hasil standar dan Draf punya ruang untuk tampil.
- Pada Acuan Baru, Owner dan Manager dapat menyimpan draf atau mengaktifkan langsung. Dialog yang sama menyediakan alasan awal “Versi pertama” yang bisa diganti. Validasi aktivasi dan pencatatan alasan tetap berlaku.

## Ringkasan dan kategori setelah mockup disetujui

- U33 memakai opsi A untuk Produksi dan Packing. Lebar ringkasan desktop 300 px. Kartu abu membungkus kotak bertema putih dengan padding dan jarak kolom 12 px. Label panjang tetap satu baris dengan nama lengkap pada tooltip. Angka panjang dapat turun baris di dalam kotak.
- Pemilih kategori Produk membuka dialog lokal dari opsi terakhir. Nama kategori diubah lewat ID, sehingga semua pemakai langsung melihat nama baru. Jumlah pemakai dihitung dari data tab, termasuk produk nonaktif dan produk yang dihapus dari daftar. Hapus diperiksa lagi saat konfirmasi.
- Dialog dan data prototipe tetap di folder Acuan Produksi. Komponen Bahan Baku dikerjakan C#3 memakai mockup yang sama.
