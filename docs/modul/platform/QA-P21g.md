# QA P21g — Stabilkan tes Safari

- Log dua run yang diminta dan sepuluh run utama sudah diaudit. Rincian per kasus ada di [DEV-P21g](DEV-P21g.md).
- Baseline WebKit lulus 25 kasus. Ada 26 kasus yang dilewati sesuai profil dan mode pengujian yang sudah ada.
- Typecheck, lint, tes unit, dan build lokal lulus.
- Keseragaman daftar lulus tiga kali di Chromium HP dengan ambang posisi 2 px. Spec ini memakai Chromium sesuai P9n. Penjaga bilah Data diri yang sudah diperbaiki P21b juga lulus di Chromium HP.
- Putaran WebKit pertama dengan dua worker dan tanpa retry menghasilkan 99 lulus dan satu gagal pada filter Status P5. Pemeriksaan penutupan dialog tanggal ditambahkan setelah temuan itu. Regresi Chromium berikutnya menemukan empat detail Faktur masih memuat. Kelima kasus yang disesuaikan lulus ulang di Chromium HP.
- BUG-1, P7k, P8b terang, P8b gelap, dan P9i masing-masing lulus 10 kali pada putaran pertama. Pada putaran berikutnya BUG-6, P13e, P14b, dan P5 versi akhir juga masing-masing lulus 10 kali. Pada putaran yang sama, matriks pembayaran sebelum dipisah per peran mengalami tiga timeout 120 detik dari 10 ulangan.
- Setelah dipisah, kelima tes matriks pembayaran masing-masing lulus 10 kali di WebKit dan lulus 5/5 di Chromium HP. Total versi akhir **140 pemeriksaan WebKit lulus**, dengan dua worker dan tanpa retry.
- Dua putaran CI cabang oleh PM dan perilaku Safari di perangkat fisik belum diverifikasi. Pengujian lokal memakai WebKit Playwright dan Supabase jalur 2.
