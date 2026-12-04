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
