# QA P12g — Gabungan P12d dan P12f

- Reset Supabase lokal jalur 2 tanpa seed dan seluruh pgTAP lulus. Ada 854 cek dalam 28 berkas, termasuk peran pembuat PO/Faktur, data lama, perubahan peran, dan akses.
- Typecheck, lint, unit, dan build lulus.
- Playwright terkait lulus 51/51 di Chromium 360, Chromium 1280, dan WebKit 360. Cakupan P12d, P12f, P9j, P4 Pembelian, P12b cetak, dan P8h1. Cetak PO/Faktur memuat peran pembuat, format A4 tetap berlaku, dan Penjualan tetap menyediakan Nota A4 bawaan serta Surat Jalan 100 × 150 mm.
- Tangkapan PO dan Faktur dengan data fiktif tersedia di `qa-screenshot/p12g/` pada 360 dan 1280 px.
- Revisi tombol C#1, CI gabungan, Staging, HP asli, dan printer fisik belum diuji pada putaran ini.
