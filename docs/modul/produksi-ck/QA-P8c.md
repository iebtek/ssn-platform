# P8c · Hasil uji revisi P8r

| Kriteria | Bukti lokal |
| --- | --- |
| Pemeriksaan proyek | Typecheck, lint, tes unit, dan build ekspor statis lulus. Regresi akses CK, kepala detail, dan Pembelian lulus 15/15 di Chromium 360. |
| Menu Produksi | Inventory melihat Acuan Produksi, Acuan Packing, Rencana Produksi, dan Log Produksi dalam urutan brief. Tautan dan rute Daftar Log sudah hilang. |
| Penjualan | Inventory melihat harga jual Outlet. Pilihan barang membedakan Produksi, Sub Produk, Produk kemasan, dan Bahan Baku yang boleh dijual. Bahan yang belum ditandai tidak muncul. Draf, ubah, penolakan stok minus di tanggal berikutnya, final, nota A4, dan Void diuji. |
| U29 dan U32 | Identitas Faktur 16 px. Cek batas geometris membuktikan konversi `= 1.476.000 Dus (2.000pcs)` muat di dalam sel Diterima serta tidak tumpang tindih dengan isian, pada detail dan form di 360 dan 1280. |
| U31 | Urutan Hapus, Ubah, Simpan Final dan posisi aksi utama di kanan diuji pada Penjualan. Urutan bilah draf Faktur diuji. Bilah PO, Opname, Terbuang, Bahan Baku, dan Supplier diperiksa terhadap aturan melalui kode. |
| Tampilan | Playwright Chromium 360 dan 1280 memeriksa alur, axe, serta lebar halaman. Penjualan dicek juga di 820 px dalam tata letak satu kolom. |

## Tangkapan terang

| Layar | Bukti | Yang perlu Owner nilai |
| --- | --- | --- |
| Menu Produksi | [HP](qa-screenshot/p8c/menu-produksi-360.png) · [Laptop](qa-screenshot/p8c/menu-produksi-1280.png) | Urutan menu dan posisi Acuan Packing. |
| Daftar Penjualan | [HP](qa-screenshot/p8c/daftar-penjualan-360.png) · [Laptop](qa-screenshot/p8c/daftar-penjualan-1280.png) | Pencarian dan letak aksi. |
| Pilihan barang Penjualan | [HP](qa-screenshot/p8c/barang-penjualan-360.png) · [Laptop](qa-screenshot/p8c/barang-penjualan-1280.png) | Keterangan jenis barang di bawah nama. |
| Form Penjualan | [HP](qa-screenshot/p8c/form-penjualan-360.png) · [Laptop](qa-screenshot/p8c/form-penjualan-1280.png) | Jumlah, harga jual per baris, dan posisi tombol. |
| Detail Penjualan | [HP](qa-screenshot/p8c/detail-penjualan-360.png) · [Laptop](qa-screenshot/p8c/detail-penjualan-1280.png) | Ukuran nomor dokumen serta posisi Void dan Cetak. |
| Faktur | [HP](qa-screenshot/p8c/faktur-konversi-360.png) · [Laptop](qa-screenshot/p8c/faktur-konversi-1280.png) | Keterbacaan konversi panjang dalam kolom Diterima. |

Cetak fisik, perangkat asli, serta integrasi Penjualan dengan database belum diuji. Acuan Packing menunggu cabang P8a. Perilaku fase 2 dua kolom di luar wilayah C#3.
