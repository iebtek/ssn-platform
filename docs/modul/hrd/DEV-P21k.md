# DEV P21k — Resign dan akses karyawan

- Kartu Akun & akses di Detail Karyawan memakai pola pesan dan kartu yang sudah ada. Tombol dan dialog Cabut akses dihapus. Sebelum tanggal keluar lewat, kartu menampilkan tanggal efektif. Sesudahnya, banner resign menjelaskan cara memulihkan akses.
- Migrasi `20261209001500_hrd_resign_akses_satu_pintu.sql` menolak aksi RPC `cabut` dan penonaktifan undangan langsung untuk profil karyawan terhubung. Akun pengelola tanpa tautan karyawan tetap dikelola dari daftar Akun pengelola.
- Tanggal keluar baru paling awal hari ini. Login, sesi, dan izin data sudah membaca tanggal keluar dalam WIB melalui `peran_saya` dan kait autentikasi. Migrasi menyamakan batas kartu Onboarding, status kebutuhan pengganti, dan penerima pengumuman. Hari-H dihitung aktif sampai 00.00 WIB hari berikutnya.
- Pengunduran diri menyimpan jenis dan tanggal keluar. Undangan, peran, Gmail, dan profil tetap tersimpan. Aktifkan kembali mengosongkan jenis dan tanggal keluar, dengan alasan wajib tersimpan di Riwayat. Undangan yang sudah dinonaktifkan secara terpisah sebelum P21k tetap mengikuti status undangannya.
- Penggantian peran dan pengiriman ulang terkunci setelah resign efektif. Pengiriman ulang tetap khusus undangan yang belum terhubung. Crew perlu menautkan akun sebelum promosi peran, supaya promosi tidak memisahkan akun dari status kerja. Pemeriksaan Owner terakhir tetap menghitung jadwal resign yang sudah ada, sehingga dua jadwal keluar tidak dapat meninggalkan sistem tanpa Owner.
- P21k menerapkan keputusan Owner 8 Des tentang Cabut akses pada Detail Karyawan, memperbarui perilaku yang tercatat di PRD M0–M1. Riwayat memakai tabel yang sudah ada, pagination tetap bersyarat, dan lonceng memakai izin akun yang sama. Banner resign menjadi satu-satunya pesan hasil simpan resign.

## Temuan peninjau kedua

- Tes hari-H memeriksa peran, penyegaran sesi, dan lonceng. Peninjau menemukan celah perubahan peran sebelum tautan dan risiko profil Crew pertama kali dibuat sesudah tanggal keluar. Migrasi menjaga tautan Crew pada percobaan masuk pertama dan memulihkan profil lama yang belum tertaut saat HRD mengaktifkan kembali.

## Sisa untuk PM

- Putuskan pemulihan akun yang pernah dicabut manual lewat fitur sebelum P21k. Migrasi tidak mengaktifkan undangan lama secara otomatis. PRD M0–M1 dan DEV-P22 masih mendeskripsikan aturan lama pada bagian Cabut akses dan label hari-H.

## Revisi pencocokan undangan pengelola

Migrasi `20261209001510_hrd_resign_undangan_gmail.sql` memakai satu pencocokan undangan untuk peran sesi, penyegaran token, pengubahan undangan, dan perlindungan Owner terakhir. Peninjau kedua mengidentifikasi risiko arsip duplikat. Profil yang sudah tertaut mengikuti satu baris dari `akun_id`; arsip dengan Gmail yang sama tidak memengaruhi aksesnya. Undangan non-Crew tanpa tautan diperiksa lewat Gmail. Bila ada beberapa baris tanpa tautan dengan Gmail yang sama, tanggal keluar yang sudah lewat pada salah satu baris menutup akses hingga data diselaraskan. Undangan Owner cadangan yang punya jadwal resign tidak memenuhi syarat sebagai Owner yang tetap aktif.

Aktifkan kembali mengosongkan tanggal keluar. Gmail, peran, tautan profil pengelola, dan nilai aktif undangan tetap tersimpan. Undangan yang dinonaktifkan manual sebelum P21k tetap nonaktif setelah tanggal keluar dikosongkan.
