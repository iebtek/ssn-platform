# QA BUG-11 — Kartu ringkasan stabil saat memuat

Reproduksi sebelum perubahan: pada Opname 360 px, kartu dan posisi tabel di bawahnya bergeser 60 px ketika permintaan jadwal menghasilkan data kosong. Tes menahan respons RPC, mencatat posisi, membuka respons, lalu memeriksa posisi aktual tanpa jeda tetap.

## Bukti visual terang

| Kartu | HP 360 | Laptop 1280 |
| --- | --- | --- |
| Faktur Pembelian, bertab | [Memuat](referensi-bug11/faktur-pembelian-360-memuat.png) · [Berisi](referensi-bug11/faktur-pembelian-360-berisi.png) | [Memuat](referensi-bug11/faktur-pembelian-1280-memuat.png) · [Berisi](referensi-bug11/faktur-pembelian-1280-berisi.png) |
| Stok Opname, tanpa tab | [Memuat](referensi-bug11/stok-opname-360-memuat.png) · [Berisi](referensi-bug11/stok-opname-360-berisi.png) | [Memuat](referensi-bug11/stok-opname-1280-memuat.png) · [Berisi](referensi-bug11/stok-opname-1280-berisi.png) |

## Hasil uji

- 52 tes lulus di Chromium 360 dan 1280. Tes penjaga mengukur kiri, atas, dan tinggi kartu tertutup, serta posisi awal daftar, dengan toleransi 1 px. Cakupan mencakup dua tab Faktur, PO lama dengan tautan Lihat, Stok Opname, Log Produksi kosong dan dengan 12 log di luar rencana, Data Karyawan, Pembayaran Supplier, serta Laporan Pembayaran. Pada Pembayaran Supplier, posisi daftar diukur lewat bilah filter yang sama untuk tampilan kartu HP dan tabel laptop.
- P13f, P22 Onboarding, P22b, dan P22c lulus untuk regresi rincian dan aksi. Typecheck, lint, unit, dan build lulus.
- Keempat tangkapan **berisi data** di atas identik piksel dengan fixture yang sama pada build sebelum perubahan. Peninjau kedua meminta cakupan tambahan pada tab Perlu cek harga, kartu Dibayar, serta legenda Log Produksi. Ketiganya sudah diuji.
- CI, WebKit, dan perangkat fisik belum diverifikasi untuk perubahan ini. Supabase lokal memakai jalur 3.
