# QA P46 · Absen

Semua kriteria di tabel lulus pada lingkungan lokal.

- Typecheck, lint, dan tes paket lulus. Lint menampilkan dua peringatan di skrip mockup lama. Vitest mencatat 344 tes lulus dan dua dilewati, termasuk lima tes domain P46 yang lulus.
- Build Turbopack gagal karena pembatasan port internal di lingkungan ini. Build dengan `SSN_JALUR=1 pnpm jalur build -- --webpack` lulus.
- Supabase lokal jalur 1: 38 dari 38 cek SQL lulus. Playwright: 15 dari 15 skenario P46 lulus di Chromium 360, Chromium 1280, dan WebKit 360. Regresi keseragaman daftar CK lulus di kedua Chromium dan dilewati pada WebKit sesuai cakupan tes itu.
- Supabase jalur 1 sudah dimatikan sesudah tes. Antrean diuji saat halaman Absen aktif. Setelah halaman dibuka kembali, antrean yang tersimpan dapat dilanjutkan.

| Kriteria | Bukti |
|---|---|
| Masuk lalu pulang, satu konfirmasi hasil, durasi aktual | Playwright P46 memakai dua kejadian satu subjek. SQL memeriksa pemakaian jam server saat online dan penolakan pulang tanpa masuk. |
| Selfie wajib, kamera depan, izin dan percobaan ulang | Playwright menolak izin sekali lalu memakai foto dari kamera tiruan. SQL menolak kiriman tanpa foto. Playwright memeriksa anon gagal membuka foto dan tautan bertanda waktu berhasil dibuat oleh sesi pelaku. |
| Pengumuman wajib menahan pulang | Playwright menutup dialog pengingat, mengecek tombol pulang terkunci, lalu mengonfirmasi dari menu Pengumuman. SQL mengecek penahanan pada pelaku yang mewakili teman. |
| Alasan lokasi sesuai kondisi, pulang cepat Sakit/Izin | Playwright mencakup lokasi normal, di luar radius, GPS gagal, Sakit, dan Izin. SQL mencakup titik Outlet yang belum ada, batas 100 m, tepat 30 menit, dan batas CK 0 menit. |
| Hak akses dan wakil | SQL menguji Crew CK, Crew beda Outlet, HRD, Manager, dan Inventory. Playwright memeriksa dua ikon teman, identitas subjek, alasan wakil, serta rute Crew tertutup bagi Manager. |
| Antrean offline tetap satu kejadian | Playwright memutus jaringan sebelum Kirim, mengecek status tertunda, lalu mengirim dua permintaan bersamaan saat tersambung. Database menyimpan satu kejadian offline. SQL menguji penolakan lewat 72 jam dan jam HP maju yang dipangkas ke jam server. |
| Jam Outlet P50 | SQL mengecek jam Kaliombo dan CK, hak baca, serta pergantian versi efektif pada tanggal yang ditentukan. |
| Tata letak 360 dan 1280 px | Playwright mengukur foto dan ringkasan, memeriksa lebar halaman, kolom Nama dan Aksi beku, serta pagination bersyarat. Pada kedua ukuran, Absenkan teman dan Supplier memakai tepi judul, cari, dan tabel yang sejajar. Pagination ada di dasar wadah tabel. Pada Absenkan teman, tautan kembali dan stepper berada di atas tabel sehingga konten mulai lebih bawah. |

## Tangkapan layar

Tangkapan Chromium terang di [qa-screenshot/p46](qa-screenshot/p46), masing-masing 360 dan 1280 px. Kamera dan identitas memakai data fiktif. Daftar layar `absen`, `absen-pulang`, `absen-offline`, `pulangtahan`, `absen-kamera`, `absen-foto`, `absen-izin`, `absen1`, `absen2`, `pulang1`, `pulang2`, `teman1`, dan `teman2`.

## Cara uji Owner di HP

1. Buka Team Outlet → Absensi → Absen. Tolak izin kamera, lihat petunjuk, izinkan kamera, lalu coba lagi. Ambil selfie sendiri, cek foto diam dan ringkasan, lalu Kirim.
2. Saat ada pengumuman wajib, pastikan Absen pulang tertahan. Buka Pengumuman, konfirmasi baca, kembali ke Absen, dan cek tombol pulang. Setelah dikirim, cek satu konfirmasi dan durasi.
3. Dengan halaman Absen sudah terbuka, nyalakan mode pesawat pada absen berikutnya. Kirim selfie lalu hidupkan internet. Tunggu status tertunda hilang dan cek satu catatan.
4. Coba Absenkan teman yang sah. Cek ikon masuk dan pulang, nama subjek pada kamera, serta kolom alasan wakil. Buka Ringkasan di laptop untuk mengecek dua kolom.

## Belum diuji

Kamera dan GPS pada perangkat fisik Android/iPhone, mode pesawat HP sungguhan, login Google sungguhan, dan pratinjau Cloudflare/Staging. Browser lokal memakai kamera, GPS, dan akun uji. Pemeriksaan HRD dan retensi per periode diuji saat P48 dan P54 tersedia.
