# QA P9z · Bahan Baku untuk Outlet

| Kriteria | Pemeriksaan |
| --- | --- |
| Migrasi dan kompatibilitas | Seluruh 425 cek SQL lokal lulus. Delapan cek P9z mencakup bawaan false, simpan true dan false, payload lama, serta batas akses Inventory dan HRD. Validasi nama dan impor lama ikut lulus. |
| Alur Bahan Baku dan dua katalog | Spec P9z membuat bahan, membaca ulang centang, mencari bahan di kelompok terakhir Harga Produk dan Atur Barang, lalu memeriksa bahan nonaktif serta bahan tanpa centang hilang dari kedua katalog. |
| Harga dan nota prototipe | Spec menyimpan harga pada sesi, memilih bahan, memfinalkan nota contoh, dan memeriksa nama bahan di cetak sebelum dan setelah bahan dikeluarkan dari katalog. |
| Database pra-migrasi | Spec menyimulasikan kolom belum ada. Form Bahan Baku tetap tersedia, dan kedua katalog tetap menampilkan barang contoh dengan pesan Indonesia. |
| Kolom di daftar Bahan Baku | Ditunda sesuai keputusan PM. Tanda tersedia di form. |

Typecheck, lint, unit, dan build jalur 3 lulus. Lint mencatat satu peringatan impor tidak dipakai yang sudah ada di spec Kirim ke WA. Regresi Chromium 360 dan 1280 lulus **54/54**, termasuk empat hasil P9z dan tes keseragaman daftar di kedua lebar.

Data uji fiktif. Semua tangkapan lokal memakai Chromium mode terang.

| Layar | 360 px | 1280 px |
| --- | --- | --- |
| Form Bahan Baku | [360](qa-screenshot/p9z/360-bahan-baku.png) | [1280](qa-screenshot/p9z/1280-bahan-baku.png) |
| Harga Produk | [360](qa-screenshot/p9z/360-harga-produk.png) | [1280](qa-screenshot/p9z/1280-harga-produk.png) |
| Atur Barang di Penjualan | [360](qa-screenshot/p9z/360-pilih-barang.png) | [1280](qa-screenshot/p9z/1280-pilih-barang.png) |

Staging, Safari fisik, serta CI cabang belum diverifikasi. Migrasi Staging dijalankan melalui main setelah merge.
