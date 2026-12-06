# QA BUG-1 — Pemuatan dialog WhatsApp

`tests/bug-1-kirim-wa.spec.ts` menahan respons JavaScript dialog pada pembukaan pertama. Saat respons masih ditahan, tes memeriksa bahwa dialog belum terbuka, teks sementara tidak ada, dan posisi bilah sama dengan sebelum klik. Setelah respons dilepas, dialog harus terbuka, bisa ditutup, dan bisa dibuka ulang dari PO yang sama. Sebelum perbaikan, tes gagal karena menemukan satu teks sementara.

Tangkapan saat respons ditahan tersedia untuk [360 px](qa-screenshot/bug-1/po-menunggu-360.png) dan [1280 px](qa-screenshot/bug-1/po-menunggu-1280.png).

- Tes BUG-1 lulus di Chromium 360/1280 dan WebKit 360. Bilah tetap di tempat saat respons ditahan dan sesudah dialog ditutup.
- Empat cek regresi dialog Penjualan dan Rencana Produksi lulus di Chromium 360/1280.
- Typecheck, lint, tes unit, dan build Webpack lulus. Turbopack tidak bisa membuka port internal dalam sandbox.

CI, Staging, perangkat fisik, dan dialog Faktur dari P14c belum diperiksa.
