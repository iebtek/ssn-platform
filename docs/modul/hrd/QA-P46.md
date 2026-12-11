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

## Tinjauan kedua

- Regression test menahan permintaan RPC saat HP masih online, lalu memeriksa bahwa waktu kejadian sama dengan waktu HP saat Kirim dan mendahului waktu terima server.
- Satu sesi offline menyimpan masuk dan pulang. Kedua kejadian terkirim sesuai urutan. Saat unggah pertama menerima penolakan, unggahan untuk orang berikutnya tetap selesai.
- Konfirmasi absen wakil diuji saat kirim langsung dan sinkron otomatis. Tes ambil ulang foto memeriksa permintaan GPS baru dari pratinjau dan ringkasan.
- Bilah Kirim pada Ringkasan P46 diukur dengan fungsi yang sama dengan tes penjaga bilah lama. Pengukuran lulus pada 360 px, 1280 px, dan WebKit 360 px.
- Penjaga bilah lama yang membuka langsung `/outlet/absen/` gagal pada build sebelum dan sesudah revisi. Tes lama berhenti di layar depan sehingga belum mencapai bilah Kirim.
- Enam tangkapan baru mencakup Masuk tertunda, Pulang tertunda, dan hasil absen wakil, masing-masing pada 360 dan 1280 px. Lihat berkas berawalan `tinjau-` di folder tangkapan P46.

### Regresi E2E lengkap sebelum push revisi

- `SSN_JALUR=1 NOTA_AI_MODE=contoh P15B_EDGE=1 pnpm jalur test --workers=2 --retries=1 --reporter=line,json` membuka semua spec pada ketiga profil. Dari 1.558 kasus, 1.393 lulus langsung, 10 lulus setelah percobaan ulang, 128 dilewati sesuai kondisi tes, dan 27 gagal.
- P46 lulus 9/9 pada Chromium 360, 9/9 pada Chromium 1280, dan 9/9 pada WebKit 360. Typecheck, lint, tes paket, build Webpack, dan 38 cek SQL P46 juga lulus.
- Server statis macOS berhenti dengan `ENFILE` saat WebKit. Server dijalankan kembali pada port yang sama. Sebanyak 18 dari 27 kegagalan pada putaran pertama mencakup putus koneksi.
- Tes HRD P15b dan P21b yang gagal pada putaran Chromium laptop lulus saat dijalankan terpisah pada build revisi dan build awal. Penjaga bilah Absen, alur stok P5, dan undangan Purchasing pada Chromium laptop gagal juga pada build awal.
- Putaran `--last-failed` pada build yang sama lulus 25 dari 27 kasus, termasuk seluruh kasus yang terkena putus koneksi. Dua kegagalan tersisa adalah penjaga bilah lama di Chromium 360 dan 1280. Pengukuran langsung dari Ringkasan P46 lulus di tiga profil.
- Tiga tes kondisi alamat Apps Script kosong lulus setelah build terpisah, satu di tiap profil. Dari semua percobaan, 1.431 kasus terbukti lulus, 125 dilewati sesuai kondisi tes, dan dua penjaga bilah lama masih gagal. Rincian putaran pertama dan ulang tetap dicatat terpisah.
- Supabase lokal jalur 1 dimatikan setelah tes terakhir. Kamera, GPS, dan kehilangan sinyal pada HP fisik, serta CI dan Staging, belum diverifikasi pada revisi ini.

## Perbaikan penjaga bilah layar depan

- Akar masalah ada di layar P46. Tombol masuk/pulang berada di kartu. Saat data gagal dimuat, Coba lagi berada di isi halaman. Kedua kondisi kini memakai bilah aksi bersama di dasar layar.
- Kasus `Bilah menempel · /outlet/absen/` lulus 3/3 di Chromium 360, Chromium 1280, dan WebKit 360. Ukuran dan ambang pengujian tetap sama. Cakupan WebKit diperluas untuk Absen.
- Suite `p14z-bilah-penjaga.spec.ts` dan `p46-absen.spec.ts` lulus 96 kasus, dengan 30 kasus rute lain dilewati sesuai cakupan WebKit. P46 juga mengukur posisi bilah saat Coba lagi, Absen masuk, dan Absen pulang serta membuktikan alur pulih setelah kegagalan muat.
- Typecheck, lint, tes paket, dan build Webpack lulus. Bukti visual `bilah-depan` dan `bilah-muat-ulang` masing-masing tersedia pada 360 dan 1280 px.

## Pemeriksaan CI 48798934263

- Pada `816c780c`, GitHub mencatat runner mandiri kehilangan koneksi ke server. Langkah Chromium dihentikan sebelum ringkasan akhir. Log merekam enam skenario CK yang melewati batas waktu pada P8a Acuan, P8b Produksi dan P8e3 Beranda. SQL, pemeriksaan paket, build, dan job WebKit lulus. [Job check](https://github.com/iebtek/ssn-platform/actions/runs/48798934263/job/150032150564)
- Keenam skenario CK lulus saat diulang di Chromium 360 pada Supabase lokal jalur 1. Tes Absen dan kasus penjaga bilah `/outlet/absen/` lulus 30 dari 30 pada Chromium 360, Chromium 1280, dan WebKit 360. Typecheck, lint, tes paket, dan build Webpack juga lulus.
- Putaran Chromium lengkap di CI dan penyebab runner kehilangan koneksi masih perlu diverifikasi.
