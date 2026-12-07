# QA P14c-4 — Revisi pembayaran

| Butir | Bukti |
| --- | --- |
| BUG-3 · Termin Supplier | Tes memeriksa pilihan aktif dan membandingkan warnanya dengan pilihan lain. Bukti 360/1280 terang dan gelap. |
| BUG-4 · Dialog Bayar | Tangkapan pilihan A dan regresi bayar dari daftar serta detail Faktur. Metode, tanggal, akun, pilihan bukti, dan Simpan tetap dipakai pada alur uji. |
| BUG-5 · Bukti di dialog | Laporan dan Faktur Lunas memakai dialog yang sama. Foto tampil dengan nomor, supplier, dan total. Menutup dialog mempertahankan halaman asal. |
| BUG-2 · Pesan galat | Tes memakai respons teknis tiruan pada pilihan Bayar, rincian metode Supplier, dan simpan Wallet. Pesan aturan pembayaran dan pengaturan yang dikenal tetap tampil. |

[Tangkapan banding](qa-screenshot/p14c-4/) memakai pilihan A yang disetujui Owner. Mockup hanya menyediakan tema terang, sehingga pasangan bertanda gelap membandingkan bentuk mockup terang dengan aplikasi gelap.

CI, Staging, Safari/Chrome pada HP fisik, dan kiriman Wallet sungguhan belum diuji.

## Uji lokal jalur 1

- Putaran regresi sebelum integrasi penampil PDF mencatat 45 skenario lulus. Putaran terarah setelah penyesuaian tombol tutup mencatat 21 lulus, termasuk status Wallet di detail Faktur Lunas. Keduanya memakai Chromium 360, Chromium 1280, dan WebKit 360. Typecheck, lint, tes unit, dan build Webpack juga lulus pada tahap itu.
- Penampil PDF bawaan browser kosong di Chromium 360. WebKit 360 hanya menampilkan halaman pertama dari fixture dua halaman. Tes PDF sekarang memeriksa isi kanvas pada kedua halaman, setelah membuka dialog dan berpindah halaman.
- Percobaan PDF.js terpisah menampilkan halaman kedua di Chromium dan WebKit 360. Build aplikasi awal gagal menggambar dengan worker hasil bundel. Penggantian aset pada hasil build lokal dengan worker asli membuat tes dua halaman lulus di Chromium 360. Percobaan itu belum membuktikan build dari checkout bersih.
- Percobaan kedua memakai `new Worker` pada hasil build Webpack. Build lulus, tetapi isi PDF belum muncul di ketiga proyek Playwright. P14c-4 masih menunggu izin menambahkan dependensi resmi dan verifikasi paket PDF dari checkout bersih.
