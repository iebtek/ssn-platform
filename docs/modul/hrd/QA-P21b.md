# QA P21b — Data Karyawan dan Resign

| Kriteria | Bukti |
| --- | --- |
| Daftar gabungan dan izin | SQL menguji baris pengelola khusus Owner, akun karyawan tanpa duplikasi, serta penolakan undangan dan perubahan peran untuk HRD dan Manager. Gmail pengelola lama muncul setelah karyawan ditautkan ulang dan bisa dicabut Owner. |
| Detail dan privasi | SQL menguji Simpan tanpa menimpa kolom tersembunyi, No. HP tersamar, foto KTP tetap tertutup saat rekening dibuka, serta pencatatan akses KTP. Browser mengukur dua kotak foto sama tinggi dan memeriksa pengelompokan pembukaan rahasia serta pagination lima baris. |
| Persetujuan | Browser memeriksa Gmail lama tersamar, Gmail baru, dan foto karyawan sebelum KTP dibuka. SQL menguji akses Storage dan audit pembukaan foto pengajuan. |
| Resign dan reaktivasi | Tes domain memeriksa 6/7 hari dan batas sebulan kalender termasuk akhir Februari. Browser memeriksa ringkasan, tabel banding, akses dinonaktifkan saat resign, serta alasan reaktivasi. SQL memeriksa hak peran, perlindungan Owner terakhir, dan pemulihan peran serta refresh token pada Gmail yang sama. |

Mockup R2 dan R3 dibuka di Chromium sebelum implementasi. Tangkapan aplikasi terang di 360 dan 1280 px tersedia di [folder tangkapan P21b](qa-screenshot/p21b/). Pengujian memakai data fiktif, Supabase jalur 3, dan respons foto tiruan pada tes browser. Akses ke objek Storage diperiksa tersendiri lewat SQL. Login Google asli, Staging, dan CI belum diverifikasi.

Typecheck, lint, unit, build, dan seluruh 1.750 pgTAP lulus pada P21b. Seed CK opsional sesudah reset berhenti pada PO lama yang memakai peran Inventory. Tes HRD memakai fixture sendiri. Regresi HRD memakai alamat aplikasi lama contoh seperti CI.

Sembilan pemeriksaan browser lulus di Chromium 360 dan 1280 serta WebKit 360, termasuk undangan, pencabutan sesi, dan dua skenario P21b per profil. Sepuluh pemeriksaan regresi area, Purchasing, dan HRD lainnya lulus di Chromium 360. Regresi undangan sempat gagal karena label lama “Dicabut”, lalu lulus di tiga profil dengan label “Nonaktif” dan pemeriksaan pencabutan sesi tetap utuh.

Simulasi SQL dengan migrasi P21a dan P21b sama-sama terpasang menghasilkan 176 asersi lulus. Inventory yang terhubung boleh membaca data diri melalui Team Outlet, sementara permintaan detail karyawan lain ditolak. Simulasi ini memasang P21a sesudah P21b. Penggabungan cabang dan pemasangan gabungan dari basis kosong belum diuji.
