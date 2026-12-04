# DEV P14t — Bilah aksi HP

`BilahAksi` memiliki slot ringkasan, daftar aksi sekunder, dan tombol utama. Tombol utama tetap bisa memakai tombol submit atau ref yang sudah dipakai form. Aksi yang dipindah ke menu menjalankan callback yang sama. Void dan Hapus tetap memakai dialog konfirmasi asal. Di laptop urutan aksi tetap mengikuti urutan lama, termasuk Void tunggal di kiri pada Stok Terbuang.

Acuan Faktur menentukan ringkasan di atas, dua sekunder sebaris, dan Simpan Final penuh di bawah. Bilah Bahan Baku mengikuti susunan Batal dan Simpan sebaris. Menu **Lainnya** memakai DropdownMenu shadcn seperti menu aksi baris. Bila sudah ada dua sekunder yang berpasangan, pemicu Lainnya memakai satu baris penuh agar tetap ada dua sekunder langsung dan tidak ada tombol setengah yang sendirian. Pada Rencana, Batal diprioritaskan di HP dan urutan laptop mengikuti urutan semula.

| Wilayah | Bilah yang dialihkan |
| --- | --- |
| Pembelian | Purchase Order dan Faktur Pembelian buat, ubah, serta detail |
| Data induk | Bahan Baku, Supplier, Pembeli, dan perubahan Harga Produk |
| Stok | Stok Opname dan Stok Terbuang melalui pembungkus Ringkasan dalam folder Inventori Stok |
| Produksi | Acuan Produksi, Acuan Packing, Rencana Produksi, dan Log Produksi |
| Penjualan | Penjualan ke Outlet, draf dan detail final |
| Peraga | Contoh komponen CK dan Faktur Contoh gaya |

Penjaga statis memeriksa kelas posisi bilah di aplikasi. Tes lama yang sebelumnya mengklik Void atau Hapus secara langsung memakai helper yang membuka Lainnya di HP. Asersi izin, dialog, validasi, dan perubahan data dipertahankan. Skenario impor P3 memakai helper pencarian Bahan Baku yang sudah ada agar isian Cari di WebKit siap menerima input setelah pindah halaman.

## Tindak lanjut CI 47239481435

Tes PO mereproduksi menu yang tertinggal saat layar berubah dari 360 ke 1280 px. Pemicu Lainnya memakai `sm:hidden`, sedangkan isi menu dirender di portal di luar bilah dan tetap terbuka. Sekarang menu ditutup begitu layar mencapai breakpoint `sm`. Tes memeriksa item Void di menu sebelum perubahan ukuran, tombol Void langsung di laptop, dan menu yang tetap tertutup saat kembali ke 360 px.

Putaran Chromium 1280 pertama selesai dalam 12,2 menit dengan 292 lulus, 9 dilewati, dan 7 gagal. Jejak tes menunjukkan simpan atau pembacaan data masih berjalan saat tes memeriksa UI. Basis data lokal dari putaran sebelumnya sudah berisi lebih dari 1.000 bahan. Pengujian ulang memakai basis data uji bersih dan log awal serta akhir per tes. Log CI yang dibatalkan hanya merekam tanda hasil per tes, sehingga nama tes yang gagal di runner belum dapat dipastikan.

Pada basis data bersih, ketujuh kasus itu lulus di Chromium 1280. Satu kegagalan lain terulang di P9t Stok Opname. Penghadang jaringan satu kali menahan pembacaan kartu jadwal (`opname_id=in.…`) dan membiarkan isi draf terbaca langsung. Penghadang kini hanya menahan permintaan detail dengan ID draf uji. Pemeriksaan pesan pemuatan, tombol konfirmasi nonaktif, pembatalan, serta perubahan status dokumen tetap sama.

Jeda CI cocok dengan log daya macOS 4 Des. Keluaran Playwright terakhir pukul 18.11.00 WIB, lalu `Maintenance Sleep` pukul 18.11.07 dan `Dark Wake Thermal Emergency` pukul 18.20.48. Pembatalan tercatat pukul 18.36.56. Di lokal, dua tes WebKit berhenti pada operasi berbeda sekitar pukul 20.08.02 dan baru lanjut sekitar pukul 20.17.58. Log daya mencatat `Clamshell Sleep` dan bangun pada rentang yang sama. Nama langkah yang tertunda berbeda, tetapi keduanya berhenti serentak saat mesin tidur. Pencegah tidur otomatis sementara dipakai untuk uji berikutnya. Penanganan suhu dan mode tidur saat tutup ditutup tetap dikendalikan macOS.

## Sisa untuk PM

Detail Inventori Stok berisi informasi dan pergerakan barang. Pencarian kode serta uji browser mengonfirmasi detail itu tidak punya bilah aksi bawah untuk dialihkan.
