# P106 · Freelance Outlet dan Komponen Gaji

## 1. Pendaftaran Freelance

- Halaman Outlet memakai formulir, aksi tabel kosong, dan langkah selfie yang sama untuk Crew dan Owner tertaut. Pesan penolakan mencerminkan syarat akses baru. Acuan layar dari P51 dan alur pintasan dari P104.
- Migrasi `20261221010604_hrd_owner_daftar_freelance.sql` menyalin fungsi daftar P105 dan mengganti pemeriksaan pelaku dengan helper shift P104. Fungsi menyimpan pelaku dan Outlet dari sesi. Pendaftaran mengarahkan pengguna ke langkah masuk. Shift dibuat setelah kiriman absen tersendiri.
- Akses Outlet untuk Crew dan Owner mengikuti Outlet aktif non-HO. Manager dan HRD tetap mengakses Absen pribadi serta Freelance kantor pusat sesuai haknya. Tes P51, P97, dan P105 memeriksa akses, sesi, duplikasi, validasi nama serta pencatatan shift.
