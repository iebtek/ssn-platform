# DEV P21k — Resign dan akses karyawan

- Kartu Akun & akses di Detail Karyawan memakai pola pesan dan kartu yang sudah ada. Tombol dan dialog Cabut akses dihapus. Sebelum tanggal keluar lewat, kartu menampilkan tanggal efektif. Sesudahnya, banner resign menjelaskan cara memulihkan akses.
- Migrasi `20261209001500_hrd_resign_akses_satu_pintu.sql` menolak aksi RPC `cabut` dan penonaktifan undangan langsung untuk profil karyawan terhubung. Akun pengelola tanpa tautan karyawan tetap dikelola dari daftar Akun pengelola.
- Tanggal keluar baru paling awal hari ini. Login, sesi, dan izin data sudah membaca tanggal keluar dalam WIB melalui `peran_saya` dan kait autentikasi. Migrasi menyamakan batas kartu Onboarding, status kebutuhan pengganti, dan penerima pengumuman. Hari-H dihitung aktif sampai 00.00 WIB hari berikutnya.
- Pengunduran diri menyimpan jenis dan tanggal keluar. Undangan, peran, Gmail, dan profil tetap tersimpan. Aktifkan kembali mengosongkan jenis dan tanggal keluar, dengan alasan wajib tersimpan di Riwayat. Undangan yang nonaktif tanpa jejak Cabut akses tetap mengikuti status undangannya.
- Penggantian peran dan pengiriman ulang terkunci setelah resign efektif. Pengiriman ulang tetap khusus undangan yang belum terhubung. Crew perlu menautkan akun sebelum promosi peran, supaya promosi tidak memisahkan akun dari status kerja. Pemeriksaan Owner terakhir tetap menghitung jadwal resign yang sudah ada, sehingga dua jadwal keluar tidak dapat meninggalkan sistem tanpa Owner.
- P21k menerapkan keputusan Owner 8 Des tentang Cabut akses pada Detail Karyawan, memperbarui perilaku yang tercatat di PRD M0–M1. Riwayat memakai tabel yang sudah ada, pagination tetap bersyarat, dan lonceng memakai izin akun yang sama. Banner resign menjadi satu-satunya pesan hasil simpan resign.

## Temuan peninjau kedua

- Tes hari-H memeriksa peran, penyegaran sesi, dan lonceng. Peninjau menemukan celah perubahan peran sebelum tautan dan risiko profil Crew pertama kali dibuat sesudah tanggal keluar. Migrasi menjaga tautan Crew pada percobaan masuk pertama dan memulihkan profil lama yang belum tertaut saat HRD mengaktifkan kembali.

## Sisa untuk PM

- PRD M0–M1 dan DEV-P22 masih mendeskripsikan aturan lama pada bagian Cabut akses dan label hari-H.

## Revisi pencocokan undangan pengelola

Migrasi `20261209001510_hrd_resign_undangan_gmail.sql` memakai satu pencocokan undangan untuk peran sesi, penyegaran token, pengubahan undangan, dan perlindungan Owner terakhir. Peninjau kedua mengidentifikasi risiko arsip duplikat. Profil yang sudah tertaut mengikuti satu baris dari `akun_id`; arsip dengan Gmail yang sama tidak memengaruhi aksesnya. Undangan non-Crew tanpa tautan diperiksa lewat Gmail. Butir 12 menetapkan bahwa akses tetap berlaku selama ada baris dengan Gmail yang sama yang masih aktif pada tanggal hari ini di WIB. Undangan Owner cadangan yang punya jadwal resign tidak memenuhi syarat sebagai Owner yang tetap aktif.

Aktifkan kembali mengosongkan tanggal keluar. Gmail, peran, tautan profil pengelola, dan nilai aktif undangan tetap tersimpan. Bagian di bawah menjelaskan perlakuan khusus untuk undangan dengan jejak Cabut akses lama.

## Pemulihan Cabut akses lama

Keputusan Owner 8 Des memakai alur Resign lalu Aktifkan kembali. Migrasi `20261209001520_hrd_pulihkan_cabut_lama.sql` memulihkan undangan nonaktif dan Tampil di Web pada transaksi yang sama, jika Riwayat mencatat Cabut akses lama yang belum dipulihkan. Undangan, alamat, profil, dan peran yang ada dipertahankan. Riwayat mencatat pemulihan agar jejak cabut yang sama tidak dipakai lagi.

Profil yang tertaut harus menjadi pemilik undangan. Pemulihan undangan Crew tanpa tautan mensyaratkan undangan yang bebas dari tautan karyawan lain dan Gmail yang tidak dipakai karyawan aktif lain. Arsip dengan tanggal keluar yang sudah lewat boleh berbagi Gmail bila undangannya bebas dari tautan ke arsip itu. Undangan non-Crew tanpa tautan tidak bisa dinonaktifkan oleh Cabut akses lama, sehingga tetap nonaktif pada alur ini. Peran undangan harus sesuai dengan Riwayat. Untuk versi lama yang belum mencatat peran, Cabut akses hanya berlaku pada undangan Crew. Jika kepemilikan tidak jelas, Aktifkan kembali menampilkan galat dan status resign tetap tersimpan. Butir 11 mengukuhkan aturan yang sudah ada, yakni peran Team Outlet dapat diganti setelah akunnya tersambung.


## Tambahan butir 12–13

Migrasi `20261209001530_hrd_resign_gmail_prioritas_aktif.sql` memilih baris tertaut bila tersedia. Pencocokan via Gmail memakai baris yang masih aktif, termasuk pada hari keluar. Jika semua baris sudah keluar, akses tertutup. Untuk perlindungan Owner terakhir, baris aktif tanpa tanggal keluar membuat undangan Owner tetap dapat dihitung sebagai cadangan. Pengunduran diri salah satu baris juga boleh berjalan jika baris lain mempertahankan akun Owner yang sama tanpa tanggal keluar.

Pada pemulihan Cabut akses lama, RPC lebih dulu memastikan peran undangan memenuhi syarat. Jika perannya tidak memenuhi syarat, status kerja dapat dipulihkan tanpa mengaktifkan undangan. Pemeriksaan kepemilikan tetap menolak undangan yang tertaut ke karyawan lain atau Gmail sama pada karyawan aktif lain ketika belum ada tautan. Hak Owner/HRD untuk menjalankan RPC tetap mengikuti kebijakan yang sudah ada sambil menunggu keputusan Owner.
