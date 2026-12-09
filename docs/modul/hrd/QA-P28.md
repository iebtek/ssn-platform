# QA P28 — Revisi uji 9 Des

Uji memakai basis data lokal jalur 1 dan fixture fiktif. Mockup bagian 1–5 dibuka di Chromium. Perbandingan memakai tema terang pada 360 dan 1280 px.

| Kriteria | Bukti |
| --- | --- |
| **Tolak pendaftaran** | SQL menguji penolakan tanpa alasan dan alasan yang bisa dilihat pendaftar. Playwright memeriksa Tolak tetap aktif saat persetujuan menunggu pilihan pengganti, Setujui hilang di mode penolakan, dan Kirim ulang membuka kembali form daftar baru. |
| **Banner perubahan** | SQL dan Playwright mencakup Menunggu, Ditolak dengan alasan, dan Disetujui tanpa banner. SQL memeriksa penolakan lama tidak muncul lagi setelah pengajuan terbaru disetujui. |
| **Progres onboarding** | Playwright memeriksa tujuh langkah untuk karyawan baru dan tiga tugas pembaruan lama, tautan bacaan/SPK, dan kartu hilang setelah tugas karyawan tuntas. P15b menguji penandatanganan SPK dan konfirmasi bacaan memakai data lokal. |
| **Inisialisasi** | SQL membuktikan persetujuan memasang tujuh langkah dan pembaruan lama hanya memasang tiga tugas pada karyawan aktif yang belum memiliki langkah. Owner dan HRD boleh menjalankan, Manager dan Crew ditolak. Belum ada jalur tambah manual sesuai keputusan PM. |
| **Aksi tabel dan Kembali** | Playwright memeriksa ikon 32 px pada Broadcast, Laporan Pembayaran, dan Data Karyawan. Tautan Kembali dari Panduan menuju daftar dan tidak bergaris bawah. |

## Hasil lokal

- Typecheck, lint, unit, dan build ekspor statis Webpack lulus. Unit mencakup 331 tes domain dan 10 tes web. Dua tes domain dilewati sesuai setelan suite.
- Database kosong memuat migrasi berurutan sampai `20261209003000_hrd_pembaruan_onboarding.sql` tanpa migrasi BUG-12 dan P29. Tes SQL P28 lulus 19/19. Seluruh SQL lulus, 2.018 pemeriksaan dari 49 berkas.
- Build akhir lulus 9/9 skenario P28 di Chromium 360, Chromium 1280, dan WebKit 360. Cek Lihat bukti juga membuka foto fiktif di dalam dialog.
- Putaran regresi HRD dan Finance sempat menghasilkan 26/27. Satu skenario WebKit 360 berhenti di pilihan QRIS. Skenario itu lulus pada pembanding sebelum perubahan Laporan Pembayaran. Setelah kolom Aksi kembali mengikuti gulir tabel, skenario yang sama lulus dua kali di WebKit dan sekali di tiap proyek Chromium dengan asersi dan klik asli. Cek ikon dan foto P28 juga lulus ulang di tiga proyek.

## Bukti gambar

Tangkapan [P28](qa-screenshot/p28/) mencakup dialog penolakan, pendaftaran ditolak, tiga keadaan banner, onboarding baru/lama, aksi tabel, dan Kembali di Panduan. Header Aksi dan warna tooltip mengikuti CK sesuai keputusan PM. Aplikasi memakai bingkai navigasi dan komponen CK/HRD. Contoh HP Laporan Pembayaran di mockup berbentuk kartu. Aplikasi tetap memakai tabel CK yang dapat digulir, sesuai lingkup perubahan aksi.

## Di luar uji lokal

Login Google sungguhan, iPhone fisik, dan data Staging belum diuji. Aturan absen M4 dan form tambah manual di luar lingkup keputusan P28.

## Revisi peninjau kedua

- SQL pada basis data kosong lulus 24/24 untuk P28 dan 2.023/2.023 untuk seluruh regresi. Tes memastikan dua bacaan kosong tuntas hanya pada pembaruan lama, pendaftar baru tetap memakai tenggat lima hari, dan pembaruan lama tetap berstatus menunggu karyawan setelah 7 maupun 15 hari.
- Typecheck, lint, unit, dan build statis lulus. P28, P15b, serta P22 lulus 18/18 di Chromium 360, Chromium 1280, dan WebKit 360. Cek browser membuktikan nama SOP dan judul SPK dari fixture RPC tampil di kartu, serta status perubahan tetap terlihat sesuai hasil pemeriksaan.
- Tangkapan banding terhadap halaman contoh kartu tanpa tab. Gradasi, jumlah, persen, bilah, dan legenda memakai komponen bersama. Onboarding tetap menampilkan daftar langkah, tanpa tombol lipat.
  - Karyawan baru [360 px](qa-screenshot/p28/banding-onboarding-baru-360.png) · [1280 px](qa-screenshot/p28/banding-onboarding-baru-1280.png)
  - Pembaruan lama [360 px](qa-screenshot/p28/banding-onboarding-lama-360.png) · [1280 px](qa-screenshot/p28/banding-onboarding-lama-1280.png)
  - Banner Menunggu [360 px](qa-screenshot/p28/banner-menunggu-360.png) · [1280 px](qa-screenshot/p28/banner-menunggu-1280.png)

## Verifikasi ulang CI 48252234068

- Sembilan kegagalan berulang berasal dari tiga tes yang mencari kontrol lama di ketiga proyek. Ketiga tes dan regresi P28 lulus 18/18 setelah selektor diperbarui. Typecheck, lint, unit, dan build lulus.
- BUG-11 Data Karyawan, P7k kategori Bahan Baku, P14c-3 status Wallet, dan P7f Void lulus 15/15 pada uji terarah tiga proyek dengan satu worker. Gejala CI pada skenario itu tidak muncul kembali secara lokal.
- Rujukan P4, P5, P13d, memuat CK, dan alur pembelian punya hasil lulus pada log CI. Run tersebut juga mencapai batas global 45 menit. Hasil suite penuh setelah perbaikan menunggu CI otomatis.

## Verifikasi ulang CI 48261553795

WebKit 360 pada build P28 dan database lokal jalur 1 lulus 7/7 dengan satu worker. Skenario yang diuji adalah status Wallet pada detail Faktur Lunas, bilah PO/Faktur, satuan Faktur, alur pembelian P4, panel Nota dan konfirmasi Inventory, alur Owner Data Induk, serta izin harga Inventory. Semua memakai asersi dan batas waktu asli. Hasil suite penuh pada runner CI masih terbuka.
