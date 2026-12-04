# QA P15b · Broadcast, Dokumen dan Onboarding

Uji lokal Supabase jalur 2. Playwright memakai satu worker di Chromium 360, Chromium 1280 dan WebKit 360.

| Kriteria | Bukti |
| --- | --- |
| Broadcast wajib | HRD kirim ke dua Crew pada satu outlet. Crew melihat jendela, tombol konfirmasi terkunci sampai gulir terakhir, lalu daftar HRD berubah dari 0/2 menjadi 1/2. Pengingat tampil lagi pada sesi Crew kedua setelah sebelumnya memilih Nanti. SQL juga menguji sasaran akun aktif, izin kirim dan penolakan akses lintas outlet. |
| Dokumen dan Panduan | Edge lokal mode contoh membuat 4 versi pada sinkron pertama dan 0 pada sinkron kedua. Manager dan permintaan tanpa otorisasi mendapat 403. HRD dan Management mendapat 200. Playwright memakai database nyata untuk Atur, konfirmasi, dan konfirmasi ulang setelah Perubahan penting. SQL memeriksa konfirmasi tetap berlaku pada Perubahan kecil. |
| SQL penuh | Lulus 1.313 asersi dalam 34 berkas setelah reset lokal dan penerapan ulang migrasi P15a + P15b. |
| Bacaan wajib | pgTAP menguji Broadcast wajib serta Panduan wajib, perubahan kecil/penting dan batas akses fungsi internal. |
| Onboarding dan SPK | Playwright memakai RPC persetujuan P15a untuk membuat Crew baru. Menu dan kartu progres muncul saat aktif. Crew mengonfirmasi bacaan, membaca SPK, menggambar tanda tangan, dan membuka salinan dari Data diri. Chromium menghasilkan berkas PDF. SPV hanya mencentang Seragam bagi Crew outletnya. HRD mencentang Meeting dan Grup WA. Uji diakhiri dengan progres 7/7 setelah data diri lengkap dan SOP dikonfirmasi. SQL menguji sidik server, penolakan SPK lintas akun dan penolakan perubahan SPK yang sudah tersimpan. |
| Playwright dan regresi | P15b + area lulus 30 tes, 3 dilewati karena skenario URL aplikasi lama kosong tidak berlaku pada build ini. Seluruh 15 tes P15a lulus di tiga proyek. Jalur fixture yang dipakai CI juga lulus di Chromium 360. |
| Pemeriksaan kode | Typecheck, lint, unit dan build lulus. |
| Tangkapan banding | 24 PNG di [qa-screenshot/p15b](qa-screenshot/p15b), untuk 12 panel mockup di 360 dan 1280. Cek lebar halaman ikut dijalankan. Aplikasi memakai pagination CK dan contoh data lokal, serta tombol Sinkron sekarang untuk sumber Drive. |

Google Drive asli, jadwal Staging yang aktif, dialog PDF di perangkat asli, dan goresan tangan di iPhone asli belum diuji.
