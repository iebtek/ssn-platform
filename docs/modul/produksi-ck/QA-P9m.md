# QA P9m — Acuan dan Log Produksi

Pengujian memakai Supabase lokal `ssn-ck-jalur-2`. Data kedua layar masih contoh.

| Butir | Alur yang diuji | Bukti 360 px | Bukti 1280 px |
| --- | --- | --- | --- |
| 1175 · Peringatan Acuan Produksi | Owner mengubah hasil standar Bumbu Kencur menjadi 26.000 g, di atas hasil real awal contoh 25.600 g. Peringatan tampil dan versi 2 menjadi Aktif. | [Tangkapan](qa-screenshot/p9m/acuan-peringatan-360.png) | [Tangkapan](qa-screenshot/p9m/acuan-peringatan-1280.png) |
| 1183 · Filter Log Void | Inventory tidak melihat Void saat daftar dibuka. Filter menampilkan hitungan satu baris Void dan memunculkan baris itu saat dipilih. Detail bisa dibuka baca saja. Menghapus filter menyembunyikan Void kembali. | [Tangkapan](qa-screenshot/p9m/log-filter-void-360.png) | [Tangkapan](qa-screenshot/p9m/log-filter-void-1280.png) |

Kedua tes mengukur lebar dokumen pada keadaan yang ditangkap. Tabel Log tetap memakai gulir internal pada layar sempit.

Typecheck, lint, tes unit, dan build lulus. Dua tes baru lulus masing-masing di Chromium 360 dan 1280. Regresi fase 2 lulus 88/88, masing-masing 44 tes per ukuran. Regresi mencakup spec P8a, P8b, P8c, P8e3 untuk layar fase 2, P8f, P8g1, P8g3, P8h1, P8h4, dan P9i.

WebKit, perangkat fisik, dan data sumber impor tidak diuji. Butir yang memerlukan database atau keputusan ada di [DEV-P9m](DEV-P9m.md).
