# QA P8h1 · Filter Status dan kop kartu resep

| Kriteria | Bukti |
| --- | --- |
| Penjualan | Hitungan Draf dan Final mengikuti pencarian. Pilihan Final menyaring tabel dan Hapus filter mengosongkan pilihan. |
| Pembeli | Dengan dua pembeli contoh, lencana tabel berikon dan hitungan Aktif dan Nonaktif masing-masing satu. Pilihan Nonaktif menyisakan pembeli yang sesuai. |
| Acuan Packing | Pencarian Botol menghasilkan dua Aktif dan nol Nonaktif. Memilih Nonaktif mengosongkan hasil. Hapus filter memulihkan kedua baris. |
| Acuan Produksi | Daftar memiliki kolom Versi aktif dan Draf. Kartu resep menampilkan logo Snara Food di layar dan media cetak. Tabel bahan packing masih menempatkan nama, jumlah, dan satuan dalam sel terpisah per bahan. |
| Lebar layar | Playwright memeriksa lebar halaman. Tangkapan terang 360 dan 1280 px tersedia di [folder P8h1](qa-screenshot/p8h1/). |

Pembeli diuji memakai respons data contoh. Printer dan HP fisik belum diuji.

Typecheck, lint, unit, dan build lulus. Playwright lulus 12/12 di Chromium 360, Chromium 1280, dan WebKit 360 pada Supabase jalur 1.
