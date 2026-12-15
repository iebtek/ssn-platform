# DEV P96 · Sisa tinjauan Checkpoint dan P92

## 1. BUG-66 · Dokumen P94

DEV memakai istilah Orchestrator. QA membedakan cacat yang bisa dipicu di WebKit lokal dari urutan kegagalan asli di runner GitHub yang belum terverifikasi.

## 2. BUG-67 · Pembanding P92

P92 membuat proyek Postgres Supabase sementara dengan migrasi repo dan konfigurasi tanpa seed. Jumlah baris pembanding dibaca dari proyek baru itu. Jumlah di proyek uji harus sama, termasuk untuk tabel yang kosong atau hilang. Perhitungan baris Berkah tetap mengecualikan bulan kosong buatan penjadwal. Proyek pembanding dihentikan dan berkas sementaranya dibersihkan sebelum P92 melanjutkan uji. Pemeriksaan proyek tujuan, label, soket Docker lokal, pemulihan cron, dan pembersihan fixture tetap berjalan.

Di basis gabungan migrasi hingga `20261221009200`, menghapus satu baris Checkpoint bawaan dalam transaksi yang dibatalkan membuat tes lama gagal dengan `Missing expected exception`. P92 yang diperbarui menolak jumlah nol dan satu Crew tambahan. P92 penuh serta uji pembersihan saat gagal dini lulus. Target uji lokal memakai proyek sintetis khusus C#3 dengan pemuat sementara yang hanya menambahkan nama proyek P96 ke daftar proyek lokal. Pemuat itu berada di luar repo. Pemeriksaan soket dan label tetap aktif.

## 3. BUG-65 · Penyegaran sesudah sinkron Checkpoint

Efek pemilik kiriman membatalkan penyegaran saat layar dilepas atau akun layar berganti. Efek penjadwal mengganti timer saat koneksi berubah. Jawaban kiriman yang sudah berjalan tetap menyegarkan Checkpoint bila sesi yang membukanya masih aktif. Sesi aktual diperiksa ulang sebelum penyegaran.

Tes menahan jawaban antrean, berpindah layar atau mengganti akun pada penyimpanan sesi browser, lalu membuktikan penolakan sudah tersimpan untuk akun asal dan tidak ada pembacaan hari tambahan. Tes P94 untuk perubahan koneksi tetap memeriksa catatan resmi tampil tanpa memuat ulang halaman.

## 4. BUG-62 · Giliran tulis antrean Checkpoint

Pengambilan dan pelepasan giliran kirim sekaligus memperbarui keadaan tombol antrean. Hapus, ubah dan simpan keterangan, serta pengiriman manual dinonaktifkan selama kiriman lain memegang giliran. Penjaga sinkron tetap mencegah dua operasi mendapat giliran pada saat yang sama. Formulir Catat tiba tetap mempertahankan isian dan pesan P91 saat pengguna mencoba mengirim di tengah sinkron antrean.

Tes menahan kiriman kedua ketika dialog keterangan catatan pertama masih terbuka. Tes lama gagal karena Simpan tetap aktif. Dengan perbaikan, Simpan dan Buang nonaktif sampai respons tiba, lalu keterangan pertama tersimpan dan terkirim satu kali sesuai urutan.

## 5. BUG-64 · Detik jadwal lama hilang saat simpan ulang

Direproduksi lewat Chromium 360 di Supabase C#3. Satu Jadwal Khusus sintetis disimpan dengan jam `18:05:32`. Editor Atur rute menampilkan `18:05`. Menekan Simpan tanpa mengubah isian mengirim `18:05`, menampilkan pesan sukses, dan menyimpan `18:05:00` di database. Data sintetis dibersihkan setelah tes.

`barisRute` di `apps/web/app/head-office/atur-rute/layar.tsx` memotong detik saat mengisi editor. Aturan P91 butir E menetapkan penolakan masukan berdetik dan pembandingan per menit. Aturan itu belum menentukan apakah simpan ulang tanpa mengubah jam boleh memotong detik lama. Orchestrator meneruskan keputusan itu ke Owner. BUG-64 ditunda di P96 dan layar Atur rute tetap seperti sekarang. Keputusan Owner masih menunggu.
