# P106 · Freelance Outlet dan Komponen Gaji

## 1. Pendaftaran Freelance

- Halaman Outlet memakai formulir, aksi tabel kosong, dan langkah selfie yang sama untuk Crew dan Owner tertaut. Pesan penolakan mencerminkan syarat akses baru. Acuan layar dari P51 dan alur pintasan dari P104.
- Migrasi `20261221010604_hrd_owner_daftar_freelance.sql` menyalin fungsi daftar P105 dan mengganti pemeriksaan pelaku dengan helper shift P104. Fungsi menyimpan pelaku dan Outlet dari sesi. Pendaftaran mengarahkan pengguna ke langkah masuk. Shift dibuat setelah kiriman absen tersendiri.
- Akses Outlet untuk Crew dan Owner mengikuti Outlet aktif non-HO. Manager dan HRD tetap mengakses Absen pribadi serta Freelance kantor pusat sesuai haknya. Tes P51, P97, dan P105 memeriksa akses, sesi, duplikasi, validasi nama serta pencatatan shift.

## 2. Draf dan alamat Komponen Gaji

- Acuan P101 untuk tab bergaris, isi halaman, tabel, filter, dan bilah bawah. `Tabs` dan `TabelCK` dipakai seperti semula. Panel tersembunyi menyimpan state React dengan `Activity`. Bilah aksi dan dialog hanya dirender pada panel aktif.
- Pemilih Tarif umum dan Per karyawan memakai `sub=umum` dan `sub=karyawan`. Kembali atau Maju menampilkan sub-tab dalam alamat. Navigasi dari Seblak kembali ke sub-tab Tarif terakhir. Alamat lama meneruskan nilai sub-tab yang valid. Alamat kosong atau nilai lain membuka Tarif umum.
- Klik sub-tab memakai konfirmasi yang sudah ada sebelum melepas draf dan mereset filter tab yang ditinggal. Kembali/Maju serta perpindahan tab atas menyimpan draf pada halaman yang sama. Simpan dan Batal mengakhiri draf melalui alur yang sudah ada.
- Pergantian akun atau peran membuat panel baru. Periode data menjadi bagian kunci editor. Kembali ke tab memuat kembali periode dan server tetap menolak periode yang sudah lewat. Penyiapan bulan Seblak berjalan dari tindakan Pengaturan, memilih bulan depan, atau mencoba lagi, sesuai pilihan pengguna.
- Owner dan HRD dapat menyunting tarif. Manager membacanya dan tetap memakai Pengaturan Seblak sesuai P101. Finance memperoleh daftar terkait di Transfer karyawan. Tes mencakup peran, alamat lama, riwayat, satu kiriman simpan, pergantian periode dan sesi.
