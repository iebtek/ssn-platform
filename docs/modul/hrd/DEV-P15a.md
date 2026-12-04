# DEV P15a — Akun Team Outlet dan Data Karyawan

Fondasi `hrd.karyawan` tersedia sejak commit `be41d1b`. ID karyawan yang diimpor dipertahankan. Karyawan yang disetujui lewat pendaftaran mendapat ID berawalan kode outlet dan nomor yang belum terpakai. `akun_id` mengaitkan paling banyak satu akun ke satu karyawan.

Gmail Google tanpa undangan masuk sebagai pendaftar. Pendaftar hanya menerima lokasi kerja dan status pengajuannya sendiri. Untuk Hubungkan akun, pendaftar mengetik nama. RPC Persetujuan mengurutkan hingga tiga kandidat dari outlet tersebut memakai kemiripan nama dan menampilkan hasil hanya bagi Management/HRD. Manager bisa membaca data kerja. Crew membaca data dirinya sendiri dan mengirim perubahan untuk diperiksa.

NIK, KK, nomor rekening, e-wallet, dan foto KTP terpisah dari data kerja. Tampilan membatasi nomor menjadi empat digit akhir. Pembukaan penuh oleh Management/HRD dicatat di riwayat. Foto KTP hanya bisa diambil oleh pemeriksa yang baru membuka data rahasia melalui RPC. Berkas difoto atau dipilih di peramban, dikompres ke JPEG, lalu disimpan dalam bucket privat. Resign berlaku setelah akhir tanggal keluar WIB. Pemeriksaan token dan pemeriksaan peran untuk membaca data memakai tanggal efektif yang sama.

Data Karyawan memakai pola daftar Supplier dengan `TabelCK` dan `BilahFilter`. Pada HP, baris memakai pola kartu dari Penjualan. Detail dan Data diri memakai kartu bagian fase 1 serta `BilahAksi` P14t. Cabut akses dan Resign memakai konfirmasi merusak CK. Beranda Team Outlet menyediakan tautan Absen dari variabel build dan slot pengumuman/onboarding untuk P15b. Kirim ulang menyiapkan ulang undangan yang sesuai dan mengikuti pola undangan yang dibagikan lewat tautan Masuk.

## Impor hari-H untuk Management

1. Di Google Sheet, pilih tab **Master_Karyawan** dan unduh sebagai CSV. Pertahankan judul kolom di baris keempat dan ID karyawan lama.
2. Di Head Office, buka **HRD › Data Karyawan › Impor data karyawan**. Pilih CSV langsung dari laptop Management.
3. Periksa jumlah baris dan temuan. Perbaiki ID ganda dan format data yang ditandai sebelum memilih **Impor**. Karyawan yang tampil tetapi alamatnya kosong, ganda, atau bukan Gmail tetap bisa diimpor dan perlu diperiksa HRD.
4. Pastikan hasil impor sesuai pratinjau. Setelah simpan berhasil, menu impor dikunci. Bagikan tautan Masuk kepada karyawan yang undangannya siap.

## Sisa untuk PM

- **Export** dan **Tambah karyawan** ditunda sesuai jawaban PM. Keduanya tidak tampil pada daftar.
- Foto lama yang berupa tautan di Sheet memerlukan pemindahan ke bucket privat. Impor ini memasukkan baris data dan undangan. Data baru dan pengajuan perubahan mendukung unggah foto dari peramban.
- Penamaan peran Management yang sudah ada di aplikasi mengikuti P14u setelah digabung.

## Penyesuaian asersi regresi M0–M1

| Tes dan asersi lama | Asersi baru dan alasannya |
| --- | --- |
| `undangan.test.sql` uji 1. Enam alamat peran dinormalisasi ke huruf kecil | Tujuh alamat dinormalisasi karena `crew` ditambahkan. Uji alamat ganda tetap berjalan. |
| `undangan.test.sql` uji 16. Owner melihat enam undangan | Owner melihat tujuh undangan. Peran lain tetap melihat nol. |
| `undangan.test.sql` uji 47. Crew mendapat peran dari undangan saja | Fixture mengaitkan undangan Crew dengan karyawan aktif, lalu mengharapkan peran Crew sesuai kontrak akun M1. |
| `undangan.test.sql` uji 49. Crew hanya membaca profilnya sendiri | Asersi yang sama dijalankan sebagai Crew yang terhubung ke karyawan. Gmail Google yang belum dikenal diuji terpisah sebagai pendaftar tanpa peran, tanpa profil atau undangan yang dapat dibaca, serta tanpa akses Data Karyawan. Matriks CK juga dijalankan untuk Crew dan pendaftar. |
| `akses.spec.ts`. Keluar dari aplikasi menuju Beranda Outlet publik. Refresh token yang ditolak di Outlet tetap membuka Outlet sebagai tamu | Setelah logout atau refresh ditolak, Masuk tampil. Tujuan pengembalian disimpan untuk CK maupun Outlet. Judul sebelum ditolak mengikuti sapaan Beranda Team Outlet. Akun non-Gmail tanpa undangan tetap diuji dengan callback lama. |
| `akses.spec.ts`. Hook pencabutan diuji memakai token sesi yang baru ditutup oleh browser | Sesi kedua, tanpa browser, tetap harus ditolak dengan `AKSES_DICABUT`. Sesi pertama tetap diuji sampai browser menampilkan pesan pencabutan. |
| `area.spec.ts`. Beranda dan tujuh kartu lama tersedia bagi pengunjung. Tujuh kartu nonaktif bila alamat build kosong | Beranda, Data diri, dan tautan Absen hanya bisa diakses sesudah login. Tes mengecek tujuan dan popup satu tombol Absen, atau status tombol nonaktif bila alamat build kosong. Daftar grup Head Office mencakup menu HRD baru dan akses absensi lama. |
| `gaya.spec.ts`. Pilih Team Outlet/CK, cek heading lama, dan cari menu Absensi | Pilih Team Outlet, cek sapaan, dan temukan Data diri lewat pencarian menu. Pencarian Faktur tetap ditolak di Team Outlet. |
| `p1d.spec.ts`. 404 publik menawarkan Kembali ke Team Outlet/CK | Tautan memakai nama Team Outlet. Normalisasi callback dan pesan penolakan tetap diperiksa. |
| `akses.spec.ts` dan `p9b-aktivitas-sesi.spec.ts`. Heading layar Masuk adalah “Masuk ke SN System” | Heading memakai “Selamat datang” sesuai mockup. Pemeriksaan berakhirnya sesi dan pengalihan tetap berlaku. |

Tes impor domain lama memakai batas eksplisit 30 detik untuk proses terpisah yang menjalankan fixture dan pemeriksaan cakupan minimum 90%. Fixture dan ambang cakupan tetap sama.
