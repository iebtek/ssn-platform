# DEV P14c-1 — Pembayaran Supplier

## Kontrak integrasi

- `51b3f90` menyiapkan `fin.pembayaran`, `fin.pembayaran_faktur`, enum Finance, dan bucket privat `fin-bukti-bayar`. `public.fin_bayar_faktur(data)` menerima `faktur` (daftar ID), `tanggal`, `metode`, `akun_wallet`, `bukti`, dan `total`. Hasilnya `id`, `nomor`, `jumlah`, dan `total`.
- Pembayaran mengunci Faktur menurut urutan ID, memeriksa status Siap dibayar dan kesamaan supplier, serta mencatat rujukan bukti dan status Lunas dalam satu transaksi database. Satu Faktur hanya boleh muncul sekali di tabel penghubung. Bukti yang tersimpan terikat pembayaran dan hanya dapat dibaca peran CK lewat URL sementara.
- `4095f98` memisahkan guard baca dan tulis CK serta menyediakan `fin_pilihan_bayar` dan `fin_info_bayar`. Finance bisa membaca data CK dan menulis pembayaran. Fungsi mutasi dan Storage CK tetap memeriksa akses tulis. Perubahan jatuh tempo historis P14c-2 bisa mengisi Faktur Lunas tanpa mengubah transaksi.
- Dialog membaca tujuan dari `ck.supplier_metode_bayar` dan akun dari `fin.akun_bayar()`. Cabang mandiri memakai tiga akun contoh dan keadaan supplier tanpa metode. P14c-2 menyediakan daftar akun yang diizinkan tetap dengan ID contoh yang sama, kategori Supplier, dan bucket privat `ck-supplier-qris`. Pilihan akun terakhir dilihat dari transaksi pelaku yang sedang masuk.
- Kartu Jatuh tempo dan kolom/filter terkait dipasang C#3 sesudah kepala Pembayaran Supplier. Laporan Pembayaran dan Pengaturan Wallet memakai halaman standar “Segera hadir” sampai rute sebenarnya dari P14c-2 dipasang. Menu Laporan juga tersedia bagi Purchasing sesuai PRD.
- Migrasi `20261207000700_fin_ringkasan_wallet.sql` membaca status sambungan dan jumlah pembayaran tertunda. Responsnya tidak memuat identitas atau nilai token. Status awal pembayaran di Wallet adalah **Belum tercatat**. Pengiriman Wallet ada di P14c-3.

## Pola layar

- Pembayaran Supplier mengikuti komponen pencarian dan pagination PO/Supplier, tabel CK di laptop, dan pola kartu ringkas daftar Faktur di HP. Centangan sementara disimpan di tab saat mengikuti tautan ke detail.
- Detail menambahkan status pembayaran di samping Diterima, mempertahankan kepala dan informasi dokumen yang dipakai Faktur, serta memakai `BilahAksi` bersama. Aksi bayar memuat satu Faktur dari detail dan gabungan satu supplier dari daftar. Menu baris Faktur Diterima menaruh Lihat detail, Cetak, dan Kirim ke WA. Aksi pengelolaan draf tetap tersedia bagi peran yang dapat mengisi.
- Dialog menggunakan dialog, kalender, Select, dan bilah aksi CK. Catatan pratinjau memakai perhitungan server yang sama dengan catatan yang disimpan. Peringatan rekening tampil saat tujuan transfer diubah dalam tujuh hari terakhir.
- Tes P14z/P14z2/P14z3 mengikuti tombol **Cek harga** yang kini ada di bilah detail untuk Siap dibayar dan Perlu cek harga. Cek nilai, nomor dokumen, status, dan perubahan data tetap diuji.

## Tangkapan banding

Buka [folder tangkapan banding](qa-screenshot/p14c-1/). Nama berkas mengikuti nomor layar mockup dan lebar aplikasi. Layar 7 membandingkan susunan bilah yang diambil dari sesi kelima peran. Fixture memakai barang, supplier, bukti, dan tujuan bayar fiktif.

## Sisa untuk PM

- Saat menggabungkan C#1 dan C#3, pasang kartu Jatuh tempo setelah judul Pembayaran Supplier. Pertahankan aturan menu Faktur dari C#1 dan kolom Jatuh tempo dari C#3 di `purchase-order/daftar.tsx`, serta data keduanya di `purchase-order/data.ts`.
- Tinjau shell, penataan informasi Faktur, dan tinggi dialog pada tangkapan banding. Bukti saat ini memakai komponen bersama aplikasi dan belum sama piksel dengan mockup.

## Tindak lanjut CI 47697165298

- Daftar pilihan Undangan dan kartu dasbor Owner/Manager kini menguji grup Finance sesuai brief. Tes dasbor juga memeriksa bahwa hanya Owner melihat Pengaturan Wallet.
- Penjaga bilah Pembayaran Supplier mencentang Faktur Siap dibayar dari respons uji yang tetap, lalu menjalankan pengukuran yang sama. Hasil awal menunjukkan jarak 16 px dari dasar area gulir. Halaman memakai pola Harga Produk, yaitu `formHalaman` selama bilah tampil, agar jarak itu hilang.
- Menu daftar Faktur memakai daftar aksi berdasarkan peran dan status tanpa filter tambahan yang sebelumnya membuang Void untuk semua Faktur Diterima. Owner, Manager, dan Purchasing tetap dapat melakukan Void dari daftar sebelum Lunas. Draf tetap dapat dihapus dan difinalkan sesuai hak yang ada. Menu Lunas diuji hanya memuat Lihat detail, Cetak, dan Kirim ke WA.
