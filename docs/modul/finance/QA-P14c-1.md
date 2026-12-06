# QA P14c-1 — Pembayaran Supplier

Pengujian memakai Supabase lokal jalur 1 dan data fiktif.

| Kriteria | Bukti |
| --- | --- |
| Menu Finance, hak baca CK, dan penolakan tulis | pgTAP menguji akses baca, RPC mutasi, dan Storage. Playwright menggunakan sesi Finance dan Inventory untuk daftar CK dan detail Faktur. |
| Gabungan satu supplier | Playwright memilih grup, menolak pilihan supplier lain, membuka detail, kembali dengan centangan yang sama, lalu menyimpan dua Faktur Lunas. SQL menolak beda supplier, total kedaluwarsa, dan pengulangan pembayaran. |
| Bayar dari detail | Owner membayar satu Faktur, status menjadi Lunas, informasi dan tautan bukti dapat dimuat. |
| Matriks aksi | Playwright memeriksa status Perlu cek harga, Siap dibayar, dan Lunas untuk Owner, Manager, Purchasing, Inventory, dan Finance. |
| Bukti dan Wallet | SQL memeriksa kepemilikan bukti, beda supplier, pembayaran ganda, nilai Faktur, akun terakhir, dan status Belum tercatat. Playwright memakai unggahan sungguhan ke Storage lokal. |
| Acuan visual layar 1–10 | Tangkapan [banding berdampingan](qa-screenshot/p14c-1/) memakai Chromium 360/1280. Shell, data contoh, dan komponen detail Faktur memiliki perbedaan dari mockup. Bagian jatuh tempo menunggu integrasi tampilan P14c-2. |

## Hasil uji lokal

- Typecheck, lint, tes unit, dan build Webpack lulus. Turbopack berhenti karena sandbox menolak port internal.
- Reset bersih P14c-1 dan seluruh SQL lulus (1.602 cek, 39 berkas). Setelah tiga migrasi P14c-2 dari `f8b4ad2` dipasang di jalur lokal, 1.608 cek lulus. Skrip pembelian bersamaan lulus.
- Putaran akhir Playwright lulus **21 skenario** di Chromium 360/1280 dan WebKit 360 dengan migrasi P14c-2. Ini mencakup 15 skenario P14c-1 dan 6 regresi PO/Faktur P4, termasuk axe tema gelap. Skenario metode memakai QRIS, transfer, peringatan rekening, serta pembayaran dan pencatatan metode aktual. Tampilan Jatuh tempo P14c-2 belum dipasang pada build ini.

## Belum dibuktikan

CI, Staging, perangkat iPhone fisik, kamera perangkat fisik, dan pengiriman ke Wallet sungguhan.

## Tindak lanjut CI 47697165298

- **24 skenario lulus** di Chromium 360/1280 dan WebKit 360. Cakupan mencakup undangan serta pencabutan sesi, dasbor Owner/Manager, posisi bilah setelah memilih Faktur, aksi Hapus/Void/Final pada daftar PO dan Faktur, serta pembayaran tunggal dan gabungan.
- Penjaga posisi kembali mengukur batas 1 px. Sebelum perbaikan tata letak, jaraknya 16 px di ketiga proyek. Tangkapan terbaru [360 px](qa-screenshot/p14c-1/ci-bilah-360.png) dan [1280 px](qa-screenshot/p14c-1/ci-bilah-1280.png).
- Typecheck, lint, unit, dan build Webpack lulus. Hasil CI untuk revisi ini masih ditangani PM.
