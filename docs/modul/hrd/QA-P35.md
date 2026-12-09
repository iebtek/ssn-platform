# QA P35 — Fondasi HRD M2 dan M3

| Kriteria | Bukti lokal |
| --- | --- |
| Centang banyak baris | Typecheck lulus. Acuan `mtValidasi` dan `cpLaporan` dibuka di Chromium. Aksi massal belum punya pemakai layar sampai P36/P38. |
| Tabel kartu 360 px | Tes mengukur gulir horizontal di dalam kartu, kolom pertama dan Aksi tetap menempel, ikon sesuai aksi dengan area sentuh minimal 36 px, serta tidak ada gulir horizontal halaman. |
| Rincian 1280 px | Regresi memeriksa tinggi baris 40 px dan mempertahankan aksi serta label tabel laptop. |
| Kerangka kartu | P13f memeriksa posisi daftar saat kerangka diganti oleh data, termasuk kartu yang sudah terbuka. |
| Pemberitahuan per akun | 15 asersi SQL menguji satu akun, peran, akun nonaktif, akun lain, hitungan, tandai baca, dan penolakan klien membuat pemberitahuan. |
| Lonceng | Playwright menguji jumlah gabungan 2, lalu 1 setelah pemberitahuan dibaca dan tautan tujuannya terbuka. |
| Menu, akses dan placeholder | Sesi lokal memeriksa tautan sidebar dan alamat langsung untuk Owner, Manager, HRD, Finance, Logistik, Inventory, Purchasing, serta Crew. Staff, SPV, dan Wakil SPV tetap hanya memiliki Team Outlet. Kompensasi hanya dapat dibuka oleh SPV dan Wakil SPV di Team Outlet. |

## Tangkapan

Kartu terbuka, lonceng, menu per peran, dan setiap halaman sementara berada di [qa-screenshot/p35](qa-screenshot/p35/), pada 360 dan 1280 px. Cakupan kartu adalah PO belum difakturkan, Perlu cek harga, Onboarding berjalan, Perlu pengganti, Opname hari ini, Produksi hari ini, dan Belum dikemas.

Pengujian memakai data fiktif lokal. Staging, perangkat HP asli, GPS, kamera, offline, dan Wallet nyata belum diuji.

## Hasil pengujian

- Typecheck, lint, tes unit, dan build statis Webpack lulus. Lint melaporkan dua peringatan lama di `hrd-review.js`.
- Matriks menu, area, dan akses lama pada Chromium 360/1280 serta WebKit 360 menghasilkan 81 lulus dan 3 dilewati. Kasus tanpa tautan lama dilewati karena build uji memakai URL contoh. Seluruh 13 rute baru dan alamat CheckPoint lama tersedia pada hasil ekspor statis.
- Putaran akhir ikon, lonceng, akses Team Outlet, dan `keseragaman-daftar` menghasilkan 35 lulus dan 1 dilewati. Cek ukuran daftar hanya berlaku pada Chromium sesuai proyek tes.
- SQL menghasilkan 2.143 asersi lulus dalam 55 berkas, termasuk aturan pemberitahuan dan akses jabatan aktif untuk Kompensasi. Pengujian SQL dijalankan sebelum data browser dibuat.
