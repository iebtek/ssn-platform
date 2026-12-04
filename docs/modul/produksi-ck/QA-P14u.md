# QA P14u — Maskot dan Management

| Kriteria | Bukti |
| --- | --- |
| Maskot bersih | Aplikasi melayani PNG yang identik dengan acuan PM. Tes logo juga memeriksa transparansi dan bagian wajah yang tetap putih. |
| Label peran | Penjaga statis memeriksa sumber aplikasi dan domain. Playwright memeriksa teks Masuk, peran pada akun dan undangan, daftar Pengguna, tanda tangan cetak Acuan, pesan harga, serta akses Pembelian dan Penjualan. |
| Database | 31 berkas pgTAP, 990 asersi lulus. Empat pesan memakai `Management`, dengan pemeriksaan izin yang sama. |
| Desain | Masuk dan menu samping terbuka memakai logo lengkap bawaan. Maskot ciut tetap 32 px di sidebar laptop. |

Tangkapan Masuk dan Pengguna pada 1280 px serta menu samping terang dan gelap pada 360 px ada di [qa-screenshot/p14u](qa-screenshot/p14u/). Alamat dan nama akun uji disamarkan di tangkapan.

Typecheck, lint, unit, dan build lulus. Unit dijalankan ulang dengan satu worker Vitest setelah tes impor kehabisan waktu saat laptop sibuk. Di Chromium 360/1280 dan WebKit 360, putaran awal mencatat 139 lulus, 5 dilewati sesuai konfigurasi, dan 6 kegagalan dari tes P14u yang baru. Setelah konteks Masuk tanpa sesi dan pencari menu sidebar disesuaikan, seluruh 9 kasus P14u lulus di ketiga proyek. Pemeriksaan lama tetap berlaku.

Login Google sungguhan, perangkat fisik, CI cabang, dan Staging belum diverifikasi.

Lanjutan 1 A memakai logo bersih 920×470 dan memperbarui tangkapan [Masuk](qa-screenshot/p14u/masuk-1280.png) serta [menu samping terbuka](qa-screenshot/p14u/menu-samping-terbuka-1280-terang.png) di 1280 px, dengan build lulus dan 33 tes P14u serta Masuk lulus di Chromium 360/1280 dan WebKit 360 memakai satu worker.
