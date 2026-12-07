# DEV P21b — Data Karyawan dan Resign

Daftar Data Karyawan memakai TabelCK dan filter yang sudah ada. Server hanya menyertakan akun pengelola untuk Owner. Ketika Gmail baru menggantikan Gmail seorang karyawan, undangan pengelola untuk Gmail lama muncul sebagai baris terpisah sehingga Owner bisa mencabutnya. Halaman P21b mengalihkan alamat lama Pengguna ke Data Karyawan. Penjaga rute dari P21a hanya mengizinkan pengalihan bagi peran yang sudah boleh membuka Data Karyawan.

Detail memakai kartu isian, Status, dan BilahAksi seperti layar Data Karyawan dan CK. Data kerja mengirim perubahan enam bidang yang terlihat. RPC membatasi bidang yang ditulis, termasuk bila klien mengirim kolom tersembunyi. No. HP pada detail admin memakai penutup seperti NIK dan rekening. KTP punya aksi dan rekam akses tersendiri. Pengajuan memberi akses foto privat singkat hanya kepada pemeriksa dan menyimpan audit KTP menurut ID pengajuan sampai dikaitkan ke karyawan. Pratinjau memakai komponen P21a tanpa suntingan. Riwayat mengelompokkan akses rahasia berurutan menurut pelaku dan memakai Pagination dengan opsi 5 baris. Kartu Onboarding dipertahankan.

Hitungan di domain mengikuti `rsSkema_` dan penambahan bulan kalender di `SN-Sistem/src/hr/Resign.js`. Mundur mendadak sebelum tujuh hari bernilai 0%, dari tujuh hari sampai satu bulan kalender bernilai 50%, dan lebih lama bernilai 75%. Tanggal akhir bulan dijepit ke tanggal terakhir bulan tujuan. Kurang data tanggal untuk mendadak menghasilkan pesan bahwa persen belum bisa dihitung. Dikeluarkan memakai 50% dan baik-baik mengikuti aturan normal. Ini pratinjau aturan tanpa nominal rupiah.

Migrasi `20261208000200` dan `20261208000201` menjaga akun dan undangan agar aktif kembali dengan Gmail yang sama. `public.peran_saya()` dan `public.periksa_token(jsonb)` menolak semua peran yang terhubung setelah tanggal keluar. Perlindungan Owner terakhir memakai kunci transaksi yang sama dengan perubahan undangan. P21a `20261208000100` tidak mendefinisikan ulang kedua fungsi tersebut. Pemeriksaan Team Outlet P21a membaca hasil `peran_saya()` sehingga ikut menghormati tanggal keluar.

## Integrasi P21a

Merge `c335b3e` menyatukan dua blok yang bentrok di `tests/akses.spec.ts`. Owner dan HRD diuji lewat alamat lama, lalu harus sampai di Data Karyawan. Tes mempertahankan pemeriksaan sidebar, daftar pilihan peran, pencabutan sesi, serta penolakan akses HRD ke daftar undangan di server. Finance yang tidak berhak membuka Data Karyawan tetap ditolak di alamat lama. Dasbor Head Office juga memeriksa daftar kartu lengkap agar kartu Pengguna lama tidak muncul kembali. SQL `p15a_akses.test.sql` tergabung otomatis dengan pemeriksaan kedua cabang.

Tes akses detail Inventory memakai ID karyawan lain. Permintaan tanpa ID disediakan untuk data diri akun terhubung sesuai aturan Team Outlet P21a.

Reset dari kosong menguji urutan migrasi P21a lalu P21b. Seluruh 1.756 tes SQL lulus. Skenario pengalihan, pembatasan akses, dan alur HRD gabungan juga lulus di ketiga profil browser. Rincian tersedia di QA-P21b.

## Penjaga bilah Data Diri

Fixture Playwright sekarang menyimulasikan akun yang terhubung lewat `hrd_team_outlet` dan memasok profilnya lewat `hrd_data_diri`, sesuai kontrak P21a. Pengukuran tetap dilakukan pada bilah tampilan baca dan bilah yang memuat tombol Kirim data setelah Ajukan perubahan dibuka.
