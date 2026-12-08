# QA P21l — Stabilkan tes P9z dan P11l

| Skenario target | WebKit 360 | Chromium 1280 |
| --- | --- | --- |
| P9z · tanda tersimpan dan bahan aktif muncul di dua katalog Outlet | 5/5 lulus | 5/5 lulus |
| P11l · alur satu hari Owner, saldo dan modal konsisten | 5/5 lulus | 5/5 lulus |

Ulangan memakai `--repeat-each=5 --retries=0 --workers=2` di Supabase lokal jalur 2. Total 20 lulus dalam 2,1 menit. Form P9z tetap mengecek nilai centang dan kedua katalog. P11l mengecek angka di layar dan di permintaan simpan, lalu tetap memeriksa Stok Terbuang, saldo, dan modal.

`pnpm test:e2e:cepat` untuk kedua spec lulus 5/5 di Chromium HP, termasuk alur Manager dan Inventory serta skenario database tanpa kolom baru. Supabase jalur 2 dihentikan sesudah pengujian.

Typecheck, lint, tes unit, dan build lokal jalur 2 lulus. Tidak ada perubahan layar sehingga tidak ada tangkapan baru. Reproduksi persis timing CI P11l dan Safari di HP fisik belum terverifikasi. PM menjalankan CI cabang.
