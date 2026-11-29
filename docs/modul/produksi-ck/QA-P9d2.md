# QA P9d2 — Beranda CK

Supabase lokal `ssn-ck-jalur-2`. Referensi Owner [kaki kartu](referensi-beranda-ck/12-dua-tautan-perlu-dibeli.png) dan [kurva grafik](referensi-beranda-ck/13-grafik-turun-di-bawah-nol.png).

| Kriteria | Bukti |
| --- | --- |
| Satu tautan di kartu Stok perlu dibeli | Tes memeriksa jumlah tautan dan tujuan Buka Purchase Order. |
| Dua daftar bisa digulir | Tes memeriksa enam baris contoh per bagian, maksimal empat baris utuh di 360 px dan lima di 1280 px, teks jumlah dan petunjuk gulir, serta posisi setelah digulir ke akhir. |
| Kaki kartu sejajar | Tes membandingkan garis atas dan dasar kaki kartu pada baris yang sama serta tinggi kaki kartu angka. |
| Grafik 7 hari, 30 hari, dan 3 bulan | Tes memakai data pembelian dengan tanggal kosong dan memastikan total penjualan, total pembelian, dan selisih berubah. Sampel titik pada kedua kurva diperiksa terhadap garis nol pada ketiga rentang. |

Tangkapan Beranda baru [360 terang](qa-screenshot/p9d/360-light.png), [360 gelap](qa-screenshot/p9d/360-dark.png), [1280 terang](qa-screenshot/p9d/1280-light.png), dan [1280 gelap](qa-screenshot/p9d/1280-dark.png).

Typecheck, lint, tes unit, dan build lulus. Playwright lulus 52 tes dari spec P9d, Gaya, dan P8e3, masing-masing 26 di Chromium 360 dan 1280. Tes Beranda mencakup tema terang dan gelap di kedua ukuran. Dua tes awal yang bergantung pada RPC Beranda lulus setelah migrasi Beranda yang sudah ada diterapkan di jalur 2.

Benchmark 4G opsional dilewati. Data transaksi fase 2, HP fisik, dan WebKit belum diuji.
