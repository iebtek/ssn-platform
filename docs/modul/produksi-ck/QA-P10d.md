# QA P10d · Urutan barang PO dan Faktur

| Kriteria | Bukti |
| --- | --- |
| Urutan form dan detail baca | P4 UI mengecek urutan kepala tabel pada PO dan Faktur tersimpan, form ubah, serta Faktur dari PO dengan Sisa tepat setelah Diterima. Cek izin harga memakai urutan Bahan, Jumlah, Satuan saat harga disembunyikan. |
| Kartu HP dan lebar kolom laptop | P4 UI mengukur posisi, lebar Bahan, dan lebar area tabel pada 360 dan 1280 px. Kartu HP memiliki jarak tepi 16 px. |
| Navigasi keyboard | P4 UI memulai fokus dari Bahan, lalu menekan Tab untuk Jumlah/Diterima, Satuan, dan Harga pada PO dan Faktur. |
| Cetak | P4 Pembelian mengecek urutan lengkap kepala cetak PO, perataan angka, dan ukuran kertas A4 di Chromium 1280. Faktur belum memiliki cetak tersendiri. |
| Regresi | 40/40 tes lulus di jalur 2, masing-masing 20 pada Chromium 360 dan 1280. Cakupan P4 UI, P4 Pembelian, kedua spec P9t, P10b, dan Alur Stok. Typecheck, lint, tes unit, dan build lulus. |

| Form | 360 px | 1280 px |
| --- | --- | --- |
| Purchase Order | [Tangkapan](qa-screenshot/p10d/purchase-order-360.png) | [Tangkapan](qa-screenshot/p10d/purchase-order-1280.png) |
| Faktur Pembelian | [Tangkapan](qa-screenshot/p10d/faktur-pembelian-360.png) | [Tangkapan](qa-screenshot/p10d/faktur-pembelian-1280.png) |

WebKit, HP fisik, dan pratinjau cabang belum diuji.
