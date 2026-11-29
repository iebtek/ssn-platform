# QA P9v — Hasil lebih dari standar di Log Produksi

- Typecheck, lint, unit test, dan build lulus. Lint masih melaporkan satu peringatan lama pada spec WhatsApp.
- Unit domain menguji standar 25.000 g dan hasil 25.875 g. Hasilnya `lebih=875`, `kurang=0`, Waste 0 g, dan tidak di atas toleransi. Kasus kekurangan 300 g menghasilkan `lebih=0` dengan Waste 650 g setelah gagal QC 350 g. Kasus kelebihan 200 g tetap menghitung seluruh gagal QC 450 g.
- Sepuluh tes Chromium lulus, lima di 360 dan lima di 1280. Spec P9v menguji kartu Hasil vs Standar, kartu Waste, mode cetak, dan Log contoh dengan hasil kurang. Regresi P9m dan P8b juga lulus di kedua ukuran.
- Bumbu Kencur menampilkan Lebih dari standar +875 g tanpa lencana peringatan. Total waste tetap 0 g · 0%. Kasus Wonton yang kurang tetap menampilkan Kurang dari standar 20 pcs. Cetakan Bumbu Kencur memuat baris kelebihan dan Total waste secara terpisah.
- Tangkapan terang Hasil vs Standar dan Waste tersedia di [folder P9v](qa-screenshot/p9v/).
- CI, Staging, dan perangkat fisik belum diuji. Posisi keterangan masih menunggu tinjauan Owner.
