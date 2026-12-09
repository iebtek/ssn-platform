# QA BUG-12 · Pemulihan akun lama

- Reproduksi pada database lokal sebelum migrasi menghasilkan 11 kegagalan dari 16 pemeriksaan baru. RPC mengakhiri status resign Manager tetapi peran tetap hilang dan label akun tetap Nonaktif.
- Setelah reset database jalur 3 tanpa seed, seluruh pgTAP lulus, **2.019 pemeriksaan**. Tes baru mencakup kelima peran, riwayat tanpa peran dan peran yang berbeda, undangan yang belum pernah dipakai masuk, profil yang belum tertaut, akses sesi, label, blokir Gmail aktif ganda, serta jejak pelaku dan waktu. Kasus undangan yang dibuat belakangan dan Gmail login berbeda juga lulus setelah tinjauan kedua. Tes P21k untuk Gmail aktif ganda diperketat dari membiarkan aksi selesai tanpa membuka akses menjadi menolak aksi. Pemeriksaan undangan tanpa riwayat, profil milik karyawan lain, Crew dan Owner terakhir tetap lulus.
- Typecheck, lint, dan unit lulus. CI dan Staging menunggu verifikasi PM dan Owner.
- Build lulus. Spes Data Karyawan lulus **9/9** di Chromium 360, Chromium 1280, dan WebKit 360. Tes BUG-12 menguji label **Nonaktif** menjadi **Aktif**, peran tetap Manager, dan baris pemulihan menampilkan waktu serta **Oleh Owner**.
- Peninjau kedua memeriksa risiko undangan yang baru dibuat, Gmail profil yang berbeda, dan tampilan audit. Ketiganya ditangani. Peran yang tampil di Riwayat mengikuti peran pelaku saat riwayat dibuka, sesuai pola Onboarding. Identitas pelaku tersimpan di database.

| Bukti | 360 px | 1280 px |
| --- | --- | --- |
| Label akun pulih | [HP](qa-screenshot/bug12/akun-aktif-360.png) | [Laptop](qa-screenshot/bug12/akun-aktif-1280.png) |
