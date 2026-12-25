# BUG-83 · Tugas Faktur lama yang sudah selesai masih tampil di Catat

**Tujuan:** tab Catat di Pengantaran barang hanya memuat tugas yang belum selesai. Diperbaiki di cabang `codex/p149` (Owner 25 Des 2026).

## Cara melihat
1. Selesaikan pengambilan dari Faktur lama (tanpa PO) yang bertanggal hari ini.
2. Buka Head Office → Logistik → Pengantaran barang, tab **Catat**. Tugas itu masih ada di Tugas terbuka.

## Penyebab
`tampilDiCatat` (`apps/web/app/head-office/pengantaran-barang/tipe.ts`) meloloskan semua tugas Faktur bertanggal hari ini tanpa melihat statusnya. PO sudah menyembunyikan status selesai.

## Hasil
Semua jenis tugas memakai syarat yang sama: **Terambil**, **Diserahkan**, dan **Dibatalkan** yang tidak bisa dilaporkan lagi tidak tampil di Catat. Ketiganya tetap ada di Pantau. Perilaku PO (P98) tidak berubah.

## Tes
`tests/p149-titipan.spec.ts`, tes "BUG-83": menunggu tugas terbuka tampil, lalu memastikan hanya dua baris.
