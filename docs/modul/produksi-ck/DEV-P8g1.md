# DEV P8g1 · Filter Status

Filter Status memakai `ProductFilter` bersama dan lencana `Status`. Opsi menampilkan kotak centang di kiri dan jumlah di kanan. Hitungan mencakup semua baris yang sesuai pencarian, tanggal, dan filter lain sebelum pilihan Status dan pembagian halaman. Bilah filter dapat turun baris pada HP ketika pilihan Status aktif.

Pemetaan baru di komponen Status adalah Direncanakan dan Belum dicatat (jam, netral), Berjalan dan Dimasak (api, biru), Dipacking (paket, kuning), serta Selesai (centang, hijau). Warna dan ikon mengikuti lencana Rencana dan Log yang sudah tampil di tabel.

Filter Penjualan ikut memakai lencana, kotak centang, dan hapus filter melalui komponen bersama. Hitungan memerlukan properti `statusBaris` dari halaman Penjualan yang sedang dikerjakan C#3 dan dikecualikan oleh brief. Acuan Produksi dan Acuan Packing di basis cabang ini belum memiliki filter Status. Menu Pembeli belum tersedia.
