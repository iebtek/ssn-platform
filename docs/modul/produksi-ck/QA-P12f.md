# QA P12f — Surat Jalan 100 × 150 mm

Pengujian memakai Supabase lokal jalur 1 dan 35 barang dari acuan owner. Fixture memberi nomor PJ unik untuk menghindari bentrok dengan nota di database lokal.

`pnpm typecheck`, `pnpm lint`, `pnpm test`, dan build statis jalur 1 lulus. Skenario P12f lulus di Chromium 360, Chromium 1280, dan WebKit 360. Chromium juga diverifikasi menghasilkan empat lembar dengan aturan ukuran kertas struk. Lampiran WA di ketiga proyek menghasilkan empat halaman tepat 100 × 150 mm.

Dua skenario regresi Nota dan PO lulus di ketiga proyek. PO Chromium 1280 sempat berhenti saat draf masih memuat, sebelum dialog WA dibuka. Uji ulang skenario tersebut lulus.

| Cek | Bukti |
| --- | --- |
| Pembagian 8/10/10/7, kop hanya di awal, tanda tangan dan catatan di akhir | Unit `surat-jalan.test.mjs` |
| Transaksi pendek, batas sebelum halaman baru, nama/varian/catatan panjang, barang tanpa varian, dan jumlah pecahan | Unit `surat-jalan.test.mjs` |
| Satu sumber transaksi untuk daftar dan detail, tanpa nominal, termasuk semua 35 barang | `tests/p12f-surat-jalan.spec.ts` |
| PDF WA berisi empat halaman berukuran 100 × 150 mm dan teksnya sama dengan cetak, tanpa bidang harga | `tests/p12f-surat-jalan.spec.ts` |
| Nota terpilih bawaan, harga tetap ada di Nota, ukuran kertas browser tetap A4 | `tests/p12f-surat-jalan.spec.ts` |
| Regresi Nota A4 dan PO di dialog WhatsApp bersama | Dua skenario terkait di `tests/p8g3-kelompok-wa.spec.ts` |

Tangkapan hasil cetak dan PDF v3 berdampingan ada di [lembar 1](qa-screenshot/p12f/banding-lembar-1.png) dan [lembar 4](qa-screenshot/p12f/banding-lembar-4.png). Dialog Cetak diperiksa di [360 px](qa-screenshot/p12f/pilih-cetak-360.png) dan [1280 px](qa-screenshot/p12f/pilih-cetak-1280.png).

Belum diuji dengan Xprinter XP-420B dan iPhone fisik. Playwright menguji berkas yang dikirim ke menu bagikan dan mengunduh PDF tanpa mengirim pesan WhatsApp sungguhan. Suite browser penuh berjalan di CI.

## Regresi Nota A4 dari CI 46834840146

Unit Surat Jalan 3/3 lulus. Typecheck, lint, dan build statis lulus. P8c, P9t A, dan P12f lulus 33/33 di Chromium 360, Chromium 1280, dan WebKit 360. P12f sekarang mengecek logo dan total Nota setelah konfirmasi `Ya, Lanjutkan`, termasuk ukuran A4 pada PDF Chromium. Skenario P8c tentang konversi Faktur dan spec P8h1 ditangani P12e commit `51a54c2` dan tetap di luar pengujian perbaikan ini.

Empat skenario tambahan di WebKit 360 lulus masing-masing sekali. Cakupannya dua skenario Acuan P11c, pagination Acuan Packing P8e3, dan label filter Inventori P8g1.
