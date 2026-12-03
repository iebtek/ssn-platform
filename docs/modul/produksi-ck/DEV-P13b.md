# DEV P13b — Opname hari ini

`KartuRingkasHariIni` mengikuti kartu revisi 3 mockup Opname hari ini dan pola Card serta Button yang dipakai Stok Opname.

- `kunci` unik per kartu. `judul`, `ikon`, `keterangan` dan `segarkan` membentuk kepala.
- `nilai`, `total`, `satuan` membentuk angka utama dan persen. `segmen` berisi `{ label, jumlah, warna, sembunyikanJikaNol? }`. Warna ada di `success | warning | blue | destructive | muted`. `tambahanLegenda` menerima isi seperti jumlah di luar rencana.
- `aksi` menerima tombol atau tautan. `children` adalah isi lipat. `kosong` menampilkan pesan kosong. `diam` meniadakan kontrol lipat untuk monitor.

## Integrasi Stok Opname

- Gabung kontrak P13a `905a8cb`. Kartu memanggil `ck_opname_hari_ini` dan memakai `susunOpnameHariIni` yang juga disiapkan untuk Beranda. Nomor final untuk status Sudah dibaca dari dokumen dan baris Stok Opname yang sudah tersedia, karena balasan RPC jadwal hanya memuat tanggal final terakhir.
- Penanda jadwal ditambahkan ke kepala Rincian Barang dan nama kelompok pada mode Ubah, mengikuti form Opname Laptop yang ada. Atur Barang dan Opname sekarang memakai pembentuk kelompok yang sama. Simpan dan Void tetap mengikuti alur dokumen sebelumnya.
- Pilihan buka/tutup memakai kunci lokal `ssn:kartu-ringkas:opname-hari-ini`. Bila penyimpanan diblokir, tombol masih berfungsi dalam sesi pada halaman itu.

## Sisa untuk PM

Penggabungan pemakai kartu Log Produksi dikerjakan C#3 sesuai brief P13c.

## Perbaikan CI 47030263443

Kartu mengambil jadwal setelah daftar berhasil dimuat dan memakai ulang daftar itu untuk mencari nomor SO. Selama daftar gagal, kotak galat daftar menjadi satu-satunya pesan. Coba lagi memuat daftar, lalu jadwal. Jika hanya jadwal yang gagal, tombol Coba lagi pada pesan kartu memakai urutan yang sama.
