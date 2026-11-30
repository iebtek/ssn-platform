# QA P10i · Tabel produksi dan cetak

- Tes Acuan, Rencana, Log dan Penjualan memeriksa bahwa kartu 360 px tidak menambah gulir mendatar dan urutan Tab mengikuti posisi kontrol. Cek juga Satuan pada pemilih Penjualan dan Pilih semua hasil di pemilih Acuan.
- Tes cetak P10h, P4 dan P8b memeriksa perataan kanan serta jarak angka, dan mencetak ke PDF A4 pada alur yang mencakup PDF.
- Tangkapan memakai data contoh.
- Regresi Chromium lulus 36/36 pada 360 dan 1280 px. Typecheck, lint, tes unit, dan build lulus. Lint mencatat satu peringatan lama tentang impor yang belum dipakai pada spec P8g3.

| Layar | 360 px | 1280 px |
| --- | --- | --- |
| Acuan Produksi · Bahan masak | [Gambar](qa-screenshot/p10i/acuan-produksi-360.png) | [Gambar](qa-screenshot/p10i/acuan-produksi-1280.png) |
| Acuan Produksi · Kemasan jual | [Gambar](qa-screenshot/p10i/acuan-kemasan-360.png) | [Gambar](qa-screenshot/p10i/acuan-kemasan-1280.png) |
| Pemilih Acuan | [Gambar](qa-screenshot/p10i/acuan-pemilih-360.png) | [Gambar](qa-screenshot/p10i/acuan-pemilih-1280.png) |
| Acuan Packing | [Gambar](qa-screenshot/p10i/acuan-packing-360.png) | [Gambar](qa-screenshot/p10i/acuan-packing-1280.png) |
| Rencana · Produk | [Gambar](qa-screenshot/p10i/rencana-produk-360.png) | [Gambar](qa-screenshot/p10i/rencana-produk-1280.png) |
| Rencana · Bahan | [Gambar](qa-screenshot/p10i/rencana-bahan-360.png) | [Gambar](qa-screenshot/p10i/rencana-bahan-1280.png) |
| Log · Bahan | [Gambar](qa-screenshot/p10i/log-bahan-360.png) | [Gambar](qa-screenshot/p10i/log-bahan-1280.png) |
| Log · Packing | [Gambar](qa-screenshot/p10i/log-packing-360.png) | [Gambar](qa-screenshot/p10i/log-packing-1280.png) |
| Penjualan · Pemilih | [Gambar](qa-screenshot/p10i/penjualan-pemilih-360.png) | [Gambar](qa-screenshot/p10i/penjualan-pemilih-1280.png) |
| Penjualan · Nota | [Gambar](qa-screenshot/p10i/penjualan-nota-360.png) | [Gambar](qa-screenshot/p10i/penjualan-nota-1280.png) |

Regresi P10f setelah tinjauan CI lulus 6/6 di Chromium 360/1280 dan WebKit 360. Dialog Atur Barang Penjualan di 360 menampilkan kartu dengan pilihan dan label Stok CK tanpa gulir mendatar. Pemeriksaan jarak kepala tabel dialog tetap berjalan di 1280 dan pemeriksaan Total → Status di daftar berjalan di ketiga proyek.

HP fisik dan login Google tidak diuji lokal.
