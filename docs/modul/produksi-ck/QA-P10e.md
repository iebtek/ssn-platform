# QA P10e · Bilah cari dan filter

| Kriteria | Hasil |
| --- | --- |
| Semua menu daftar CK satu baris di 1280 | Lulus di 14 menu sidebar. Lebar Cari 224 px seperti Supplier. Cari, filter pertama, dan Kolom memenuhi toleransi posisi vertikal 2 px. Tinggi Cari setara filter. Tes mencakup keadaan awal dan hasil cari kosong. |
| Susunan di 360 | Lulus di 14 menu. Cari dan Kolom satu baris, filter di bawah. Pagination tetap dekat dasar kartu. |
| Supplier, Bahan Baku, dan Pembeli | Pada 360 dan 1280, pengukuran sebelum dan sesudah menunjukkan perubahan posisi 0 px pada judul, bilah cari, input cari, tabel, dan pagination. |
| Tes penjaga menangkap regresi lebar | Pada 1280, pengujian manual mengganti kelas lebar slot Cari Harga Produk menjadi `w-full` di browser. Tes gagal pada asersi lebar dengan selisih 831 px dari Supplier, melampaui batas 2 px. Kelas sementara sudah dibuang. |

Harga Produk, Penjualan, Log Produksi, dan Rencana Produksi berdampingan dengan Supplier pada dua lebar. Tepi kiri tetap sejajar dan pagination tetap menempel di dasar kartu. Letak vertikal judul dan bilah mengikuti tinggi kepala masing-masing. Di 360, tabel yang sebelumnya memakai bilah dengan jarak bawah tambahan naik 4 px setelah jarak itu diseragamkan dengan Supplier.

| Tangkapan lokal terang | 360 px | 1280 px |
| --- | --- | --- |
| Harga Produk, Penjualan, Log, dan Rencana di sebelah Supplier | [360](qa-screenshot/p10e/banding-bilah-cari-360.png) | [1280](qa-screenshot/p10e/banding-bilah-cari-1280.png) |
| Supplier, Bahan Baku, dan Pembeli sebelum dan sesudah | [360](qa-screenshot/p10e/banding-data-utama-360.png) | [1280](qa-screenshot/p10e/banding-data-utama-1280.png) |

Typecheck, lint, tes unit, dan build lulus. Lint mencatat satu peringatan lama di spec P8g3.

Regresi P8g3, P10a, P10b, P8a Acuan, P9m Log, P8f Penjualan, P9y, P3 Data Induk, P9z, dan P10c lulus 38/38 di Chromium 360 dan 38/38 di Chromium 1280. WebKit 360 lulus 37/38 pada rangkaian pertama. Satu kasus P3 sempat berhenti di “Memuat dokumen…” saat membuka ulang form Bahan Baku dan lulus pada uji ulang kasus itu saja. Tes penjaga P9n lulus di kedua lebar Chromium.

CI, perangkat fisik, dan pratinjau Staging belum diperiksa.
