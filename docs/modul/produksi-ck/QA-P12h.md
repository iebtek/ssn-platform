# QA P12h — Tombol aksi Central Kitchen

Typecheck, lint, unit, dan build statis jalur 1 lulus. Matriks P12h dan P12f lulus 21/21 di Chromium 360, Chromium 1280, dan WebKit 360. Pengujian akhir Batal edit PO dan alur Penjualan P8c lulus 6/6 di tiga proyek. Cek posisi Draf P8c sekarang mengukur tombol di baris terakhir dan selebar bilah di HP, serta tetap mengukur posisi kanan di laptop.

Regresi terpilih P4, P8b terang, P8h1, dan P9t lulus di Chromium 360. Skenario unduhan Nota dan PO P8g3 lulus di ketiga proyek.

| Kriteria | Bukti |
| --- | --- |
| Peta ikon, gaya berbahaya dan satu bilah detail | Tes penjaga statis di `tests/p12h-tombol-aksi.spec.ts`. |
| Urutan, ikon, ukuran HP, Void tunggal di kiri, serta variasi hak/status | Cek browser P12h untuk Penjualan, PO, Faktur, Opname, Terbuang, Log, Rencana, Acuan Produksi/Packing, dan data induk. Cek ikon dan label WA di menu PO dan Penjualan. |
| Cetak Nota A4 dan Surat Jalan tetap berjalan | `tests/p12f-surat-jalan.spec.ts` memeriksa PDF, ukuran, logo Nota dan kesamaan isi Surat Jalan. |
| Dialog Kirim ke WA tetap berfungsi | P12h membuka dialog dari daftar dan detail. P8g3 memeriksa unduhan Nota/PO dan pesan WA dari detail. |
| Tangkapan berdampingan dengan papan owner | [360 px](qa-screenshot/p12h/banding-360.png) dan [1280 px](qa-screenshot/p12h/banding-1280.png). |

Cetak fisik, pemilihan aplikasi WhatsApp/printer di HP asli, dan tampilan Staging belum diuji dalam putaran ini.
