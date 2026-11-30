# QA P10c · Detail Stok dan kolom Outlet

| Kriteria | Pemeriksaan |
| --- | --- |
| Informasi stok Usulan A | Pemeriksaan label dan nilai, nama barang hanya di kepala halaman, konversi satuan, dua kolom di 360 dan tiga di 1280, serta modal satuan dasar tebal. |
| Garis stok minimum | Barang menipis menunjukkan kurang 9.989 ml. Minimum kosong menampilkan Min — tanpa garis. Minimum nol menampilkan Min 0 ml. Saldo yang mencapai minimum tidak menampilkan kekurangan. |
| Izin harga | Saat izin harga ditolak, kartu tetap menampilkan informasi stok dan bagian harga modal tersembunyi. |
| Pergerakan Stok | Judul dan sel angka Perubahan serta Stok Setelah rata kanan. Nilai negatif mempertahankan tanda minus. |
| Daftar Bahan Baku | Dijual ke Outlet tersembunyi saat awal. Setelah dipilih dari Kolom, bahan bertanda menampilkan Ya dan bahan biasa menampilkan —. |
| Alur yang sudah ada | Regresi Inventori Stok P9u, P5, Alur Stok, P3 Data Induk, P9z, dan keseragaman daftar. |

Typecheck, lint, unit, dan build jalur 3 lulus. Lint mencatat satu peringatan impor tidak dipakai yang sudah ada di spec Kirim ke WA. Regresi lulus **17/17 di Chromium 360** dan **17/17 di Chromium 1280**. Tiga kasus P10c di 360 lulus setelah memperbaiki cara data uji membaca status respons HTTP.

| Bukti lokal Chromium | 360 px | 1280 px |
| --- | --- | --- |
| Detail Stok | [360](qa-screenshot/p10c/360-detail-stok.png) | [1280](qa-screenshot/p10c/1280-detail-stok.png) |
| Bahan Baku dengan kolom aktif | [360](qa-screenshot/p10c/360-bahan-baku.png) | [1280](qa-screenshot/p10c/1280-bahan-baku.png) |

Setelah isolasi bahan uji P10c, P10c, P8g3, dan P9z lulus bersama **27/27 di Chromium 360** dan **27/27 di Chromium 1280** dengan `--workers 3 --repeat-each 3`.

Data uji fiktif. CI setelah perbaikan, pratinjau Staging, dan perangkat fisik belum diperiksa.
