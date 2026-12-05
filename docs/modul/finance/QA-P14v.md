# QA P14v — Cek harga dan Faktur dari PO

| Kriteria | Bukti |
|---|---|
| Kembali ke Faktur yang sama | Playwright membuka Cek harga dari daftar dan dari URL langsung. Tautan kembali dan tautan nomor pada jejak menuju `?id=<faktur>`. Tingkat terakhir jejak adalah **Cek harga**. |
| Mode Contoh mengikuti isi Faktur | Barang Pala Uji tetap cocok walau tidak tercantum di contoh lama. Qty 5 kg tetap, harga Rp40.000 menjadi Rp45.000 (+12,5%), dan total nota Rp309.000. Label dan penjelasan Contoh tampil, tanpa “Nota belum terbaca” pada hasil simulasi ini. |
| Barang nonaktif bisa ditangani | Playwright menonaktifkan bahan saat form masih terbuka, memeriksa pesan server bernama, lalu memuat ulang dan memastikan baris ditandai serta kedua tombol simpan mati. Setelah baris dihapus, Draf bisa disimpan dan baris tersebut tetap hilang saat dibuka lagi. SQL juga membuktikan nama pada PO masih tersedia setelah bahan dihapus lunak. |
| SQL dan build | 1.366 cek SQL lulus dalam 35 berkas di port jalur 1. Typecheck, lint, dan unit lulus. Build ekspor Webpack lulus setelah Turbopack gagal membuka port internal di lingkungan ini. |
| Regresi browser | Spec P14b, P4, dan P13e lulus 30 skenario di Chromium 360/1280 dan WebKit 360 dengan satu worker. Skenario tanpa penyedia lulus terpisah di Chromium 360. Pesan “Nota belum terbaca” dan Baca ulang tetap tersedia. |
| Tangkapan Cek harga | Tema terang pada [360 px](qa-screenshot/p14v/cek-harga-360.png) dan [1280 px](qa-screenshot/p14v/cek-harga-1280.png). |

PO Staging asli, pembacaan nota dengan penyedia asli, dan iPhone fisik belum terverifikasi.
