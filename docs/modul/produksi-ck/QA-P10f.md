# QA P10f — Jarak kolom angka

| Kriteria | Hasil |
| --- | --- |
| Detail Stok | Lulus di Chromium 360/1280 dan WebKit 360. Isi header dan baris memberi jeda minimal 24 px untuk Stok Setelah → Dokumen dan Modal sesudah → Status. Angka tetap rata kanan dan padding kanan dari kolom angka sebelumnya tetap 6 px. |
| Daftar pembelian dan TabelCK | Lulus di Chromium 360/1280 dan WebKit 360. Tes mengukur Total → Aksi di PO/Faktur dan Total → Status di Penjualan. Pemilih Barang Penjualan hanya memberi jarak tambahan menuju Satuan saat kolom itu terlihat. Gulir mendatar berada di dalam tabel. |
| Kode | Typecheck, lint, unit, dan build lulus di jalur 1. Lint memuat satu peringatan impor tak terpakai yang sudah ada di spec P8g3. |
| Regresi | 19 kasus lulus di Chromium 360 lewat dua run. Kasus Bahan Baku P10c lulus setelah view `ck_bahan` lokal diselaraskan dengan migrasi P9z dari main. Regresi mencakup P3 jarak tepi, P4/P5 UI, P10a/b/c, keseragaman semua menu daftar CK, dan P8b Produksi. |

[Tangkapan terang 360 dan 1280](qa-screenshot/p10f/). Tangkapan 360 menggeser tabel untuk menampilkan batas kolom yang diuji. CI, Staging, dan perangkat iPhone asli belum diperiksa.
