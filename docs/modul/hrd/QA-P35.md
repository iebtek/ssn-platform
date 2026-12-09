# QA P35 — Fondasi HRD M2 dan M3

| Kriteria | Bukti lokal |
| --- | --- |
| Centang banyak baris | Typecheck lulus. Acuan `mtValidasi` dan `cpLaporan` dibuka di Chromium. Aksi massal belum punya pemakai layar sampai P36/P38. |
| Tabel kartu 360 px | Tes mengukur gulir horizontal di dalam kartu, kolom pertama dan Aksi tetap menempel, area aksi minimal 36 px, serta tidak ada gulir horizontal halaman. |
| Rincian 1280 px | Regresi memeriksa tinggi baris 40 px dan mempertahankan aksi serta label tabel laptop. |
| Kerangka kartu | P13f memeriksa posisi daftar saat kerangka diganti oleh data, termasuk kartu yang sudah terbuka. |
| Pemberitahuan per akun | 15 asersi SQL menguji satu akun, peran, akun nonaktif, akun lain, hitungan, tandai baca, dan penolakan klien membuat pemberitahuan. |
| Lonceng | Playwright menguji jumlah gabungan 2, lalu 1 setelah pemberitahuan dibaca dan tautan tujuannya terbuka. |
| Menu, akses dan placeholder | Verifikasi seluruh rute menunggu perubahan penjaga akses yang diminta ke PM. |

## Tangkapan

Kartu terbuka dan lonceng berada di [qa-screenshot/p35](qa-screenshot/p35/), pada 360 dan 1280 px. Cakupan kartu adalah PO belum difakturkan, Perlu cek harga, Onboarding berjalan, Perlu pengganti, Opname hari ini, Produksi hari ini, dan Belum dikemas.

Pengujian memakai data fiktif lokal. Staging, perangkat HP asli, GPS, kamera, offline, dan Wallet nyata belum diuji.

## Hasil pengujian

- Typecheck, lint, tes unit, dan build statis Webpack lulus. Lint melaporkan dua peringatan lama di `hrd-review.js`.
- Regresi Chromium 360/1280 untuk kartu, lonceng, dan `keseragaman-daftar` menghasilkan 89 lulus dan 5 dilewati oleh kondisi proyek. Putaran terarah terbaru pada Chromium 360/1280 dan WebKit 360 menghasilkan 15 lulus.
- SQL dari database kosong dengan draf akses Kompensasi menghasilkan 2.143 asersi lulus dalam 55 berkas. Pengulangan ini menghilangkan pengaruh data browser yang sebelumnya membuat asersi katalog P9f menghitung baris tambahan.
- Pada draf menu, tes area Owner, Manager, dan Logistik lulus. Tes akses langsung Tugas maintenance bagi Logistik menerima 404, meskipun tautannya muncul. Katalog rute masih dibangun dari menu Owner. Butir menu dan tangkapan halaman sementaranya menunggu penyelesaian ini.
