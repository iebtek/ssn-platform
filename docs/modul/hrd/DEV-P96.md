# DEV P96 · Sisa tinjauan Checkpoint dan P92

## 1. BUG-66 · Dokumen P94

DEV memakai istilah Orchestrator. QA membedakan cacat yang bisa dipicu di WebKit lokal dari urutan kegagalan asli di runner GitHub yang belum terverifikasi.

## 2. BUG-67 · Pembanding P92

P92 membuat proyek Postgres Supabase sementara dengan migrasi repo dan konfigurasi tanpa seed. Jumlah baris pembanding dibaca dari proyek baru itu. Jumlah di proyek uji harus sama, termasuk untuk tabel yang kosong atau hilang. Perhitungan baris Berkah tetap mengecualikan bulan kosong buatan penjadwal. Proyek pembanding dihentikan dan berkas sementaranya dibersihkan sebelum P92 melanjutkan uji. Pemeriksaan proyek tujuan, label, soket Docker lokal, pemulihan cron, dan pembersihan fixture tetap berjalan.

Di basis gabungan migrasi hingga `20261221009200`, menghapus satu baris Checkpoint bawaan dalam transaksi yang dibatalkan membuat tes lama gagal dengan `Missing expected exception`. P92 yang diperbarui menolak jumlah nol dan satu Crew tambahan. P92 penuh serta uji pembersihan saat gagal dini lulus. Target uji lokal memakai proyek sintetis khusus C#3 dengan pemuat sementara yang hanya menambahkan nama proyek P96 ke daftar proyek lokal. Pemuat itu berada di luar repo. Pemeriksaan soket dan label tetap aktif.
