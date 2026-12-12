# QA P54 · Periode dan Rekap gaji

Semua data uji fiktif. Pengujian memakai Supabase lokal jalur C#1.

| Kriteria | Hasil dan bukti |
|---|---|
| Kalender WIB, langkah, putusan 64, dan akses | Lulus tes domain dan handler Edge. Lima tes Vitest periode serta enam kasus cakupan P54. Tiga tes handler memeriksa sesi, peran, dan konflik perubahan. |
| Angka Rekap, Rincian, dan Export sejalan | Lulus. Playwright menguji Rp373.000 pada rincian dan angka yang sama dalam CSV. Filter Menunggu menyatukan dua sebab, mengekspor 27 hasil lintas halaman, dan mengecualikan baris di luar filter. |
| Temuan dan tampilan HP/laptop | Lulus pada data contoh. Tabel bersama, Status kolom kedua, pagination saat diperlukan, dan wadah tabel HP bergulir. Rekap dan Supplier dibuka bersebelahan. Tes mengukur tepi dan lebar tabel. |
| Penutupan dengan transfer dan absen tertunda | Lulus. SQL membuktikan periode terkunci, pengulangan memakai waktu yang sama, perubahan bulan lama ditolak, data bulan berikutnya utuh, dan Finance tetap bisa melihat status resmi setelah diperbarui. Playwright membuktikan alur konfirmasi, satu pesan, pindah bulan dan buka riwayat. |
| Retensi foto | Lulus tiga pemeriksaan SQL untuk ambang tiga bulan, metadata tetap utuh, dan akses internal. Penghapusan otomatis lewat penjadwal Staging belum diuji. |

- `pnpm typecheck` dan `pnpm lint` lulus. Lint menampilkan tiga peringatan di berkas di luar P54.
- `pnpm test` lulus. Vitest 397 lulus, 2 dilewati. Tes cakupan Node 380 lulus, 2 dilewati, cakupan baris 91,97%. DB/web menambah 12 tes lulus.
- Build statis lulus dengan `SSN_JALUR=1 pnpm jalur build -- --webpack`. Turbopack lokal gagal membuka port proses dengan pesan `Operation not permitted`.
- Playwright P54 lulus 9 tes pada Chromium 360, Chromium 1280, dan WebKit 360. Tes keseragaman daftar CK lulus dua profil Chromium. Alur layar memakai respons fiktif untuk kondisi transfer dan penutupan. Tes terpisah membaca Edge dan database lokal langsung.
- SQL P54 lulus 17 pemeriksaan di jalur C#1. P54 juga membaca struktur voucher P56 setelah migrasi P56 disimulasikan dalam transaksi lokal. Angka acuan P53 diuji terpisah di unit. Data Sheet asli dan pembandingan selisih K20 menunggu PM/Owner.

## Tangkapan terang

| Layar | HP 360 | Laptop 1280 |
|---|---|---|
| Periode | [360](qa-screenshot/p54/periode-360.png) | [1280](qa-screenshot/p54/periode-1280.png) |
| Rekap | [360](qa-screenshot/p54/rekap-360.png) | [1280](qa-screenshot/p54/rekap-1280.png) |
| Filter Status | [360](qa-screenshot/p54/rekap-saring-360.png) | [1280](qa-screenshot/p54/rekap-saring-1280.png) |
| Rincian draf | [360](qa-screenshot/p54/rinci-360.png) | [1280](qa-screenshot/p54/rinci-1280.png) |
| Tutup periode | [360](qa-screenshot/p54/tutup-360.png) | [1280](qa-screenshot/p54/tutup-1280.png) |

## Belum diuji

HP fisik, login Google sungguhan, pratinjau dan penjadwal Staging (workflow migrasi dan Edge berjalan setelah gabung), data Sheet asli, serta transfer/PDF/WA nyata dari P57/P58. Bandingkan kartu ringkasan dengan panduan pada uji Owner.

## Uji ulang setelah gabung origin/main

Migrasi `20261218005400` dan `20261218005401` diterapkan berurutan pada database lokal baru. Seluruh suite SQL lulus 3.018 pemeriksaan dari 83 berkas, termasuk 17 pemeriksaan P54. Pemeriksaan urutan ini mencakup `origin/main` dan P54. Build Webpack, 3 pemeriksaan handler Edge, dan 9 pemeriksaan Playwright P54 di tiga profil juga lulus saat diuji ulang. Integrasi gabungan P56 dan P76 serta migrasi Staging masih menunggu urutan gabung PM.

## Regresi peninjauan 53eb6cac

| Temuan | Bukti |
|---|---|
| Tenggat dan idempotensi | Domain dan SQL memeriksa waktu persis sebelum dan saat tanggal 3 pukul 00.00 WIB. Uji penutupan ulang tetap mengembalikan waktu semula. |
| Urutan kunci | Dua koneksi PostgreSQL membuktikan P46 menunggu kunci bulan tanpa menahan kunci Crew milik P48. Pemeriksaan foto dan pencatatan pulang selesai. |
| Shift tengah malam | Sumber SQL membawa 600 menit setelah hari disahkan. Domain menguji dua Crew dan membuktikan shift 20.00–06.00 menyumbang 10 jam serta satu atribut. |
| Transfer resmi | Tes mempertahankan TF 1 beku dan catatan pembayaran resmi TF 1/TF 2, termasuk status Menunggu dan Belum dibayar, tanpa nominal rekaan. Arsip mempertahankan nilai saat ditutup. |
| Perlindungan Crew bulan baru | Uji dua transaksi membuktikan penutupan menolak tanda usang ketika absen masuk baru dicatat. Crew tetap Tampil dan bisa absen pulang. |
| Dialog Tutup dan Temuan | Playwright memeriksa daftar status TF belum lengkap, filter Banding/Izin menunggu, dan detail lonceng. Tombol Tutup tetap terlihat saat isi dialog bergulir. |

Suite SQL pada database lokal baru lulus 3.120 pemeriksaan dari 84 berkas, termasuk 25 untuk P54. Tes dua transaksi juga lulus. Playwright lulus 12 pemeriksaan P54 di Chromium 360, Chromium 1280, dan WebKit 360 serta 4 pemeriksaan P47 pada Chromium 360. Tiga tes handler Edge, typecheck, lint, unit test, dan build Webpack lulus. Simulasi gabung berkas DaftarM2 dengan P76 lulus dan kedua perubahan ada di hasilnya. CI, Staging, dan uji aplikasi gabungan P76 masih menunggu.

## Regresi peninjauan 3b84aadd

- Dua koneksi lokal menguji izin lembur 31 Januari–1 Maret pada tahun nonkabisat. Saat M2 menunggu Februari, batch P48 dapat mengambil Maret dan selesai. M2 lalu mencatat 30 hari di tiga bulan. Skenario konkurensi P46/P48 dan tutup periode sebelumnya juga lulus.
- SQL menolak pembuatan dan perubahan status Dibayar bila nominal resmi kosong. SQL membuktikan pembayaran setelah tutup tetap terlihat untuk penerima tanpa absen sah, sementara snapshot dan slip terbit tetap utuh.
- Suite SQL lulus 3.126 pemeriksaan dalam 84 berkas, termasuk 31 untuk P54. Typecheck, lint, unit test, dan tiga tes handler Edge juga lulus. Integrasi P57 penuh, CI, dan Staging belum diverifikasi.

- Build Webpack dan 15 pemeriksaan Playwright P54 lulus di Chromium 360, Chromium 1280, dan WebKit 360. Tiga profil juga lulus saat diulang dengan pemeriksaan nominal benar-benar terlihat di layar. Finance melihat nominal resmi terbaru pada kartu Transfer, sedangkan angka snapshot dan slip terbit tetap memakai data masing-masing. [HP 360](qa-screenshot/p54/rinci-transfer-360.png) · [Laptop 1280](qa-screenshot/p54/rinci-transfer-1280.png)

## Regresi verifikasi akhir nominal

- Tes domain memakai nominal transaksi yang sengaja berbeda dari hitungan. Owner, HRD, dan Finance menerima nominal terbaru sebagai data Transfer. Manager mendapat status dan angka hitung. TF 1 beku serta koreksi TF 2 tetap terhitung setelah tutup. Baris riwayat tanpa absen sah tetap muncul dan hanya berisi angka yang tersedia. Tes juga memeriksa arsip lama dan slip terbit.
- Playwright lulus 18 pemeriksaan pada Chromium 360, Chromium 1280, dan WebKit 360. Manager melihat Rp367.000 di Rekap dan 367000 di CSV sebelum dan sesudah tutup. CSV mempertahankan baris riwayat tanpa mengisi angka kosong. Slip terbit tetap bisa dibuka oleh Manager, dan Finance melihat nominal terbaru di kartu Transfer. Skenario nominal memakai respons fiktif yang diproyeksikan domain, dengan tes terpisah untuk baca Edge dan database lokal.
- SQL lulus 3.126 pemeriksaan dari 84 berkas pada database lokal bersih, termasuk 31 pemeriksaan P54. Percobaan awal pada database lokal lama gagal di tiga berkas di luar P54. Ketiganya lulus pada database bersih.
- Typecheck, lint, unit test, tiga tes handler Edge, dan build Webpack lulus. Lint menyisakan tiga peringatan di dokumen di luar wilayah P54. Integrasi P57/P58 penuh, CI, dan Staging belum diuji pada revisi ini.
