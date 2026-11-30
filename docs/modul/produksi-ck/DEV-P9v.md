# DEV P9v — Hasil lebih dari standar di Log Produksi

`hitungWaste` mengembalikan `lebih` sebagai selisih positif hasil real terhadap standar seluruh batch. Perhitungan memakai presisi yang sama dengan `kurang`. Waste tetap berasal dari kekurangan hasil dan gagal QC. Fixture Bumbu Kencur membuktikan hasil 25.875 g terhadap standar 25.000 g memberi kelebihan 875 g, kekurangan 0 g, dan Waste 0 g. Fixture dengan kelebihan sekaligus gagal QC tetap menghitung seluruh gagal QC.

Hasil vs Standar memakai baris label dan angka di `KartuRingkasan`. Ketika hasil melebihi standar, posisi baris Kurang dipakai untuk Lebih dari standar. Kartu Waste memakai slot `tambahan`, mengikuti teks keterangan kecil pada kartu Belum dikemas di `form-log.tsx`. Keterangan kelebihan tampil di luar kotak hitung Waste. Lencana toleransi tetap mengikuti Waste. Cetakan menampilkan kelebihan sebagai baris tersendiri sesudah Total waste.

Data contoh Log selesai Bumbu Kencur di `log-produksi/sesi.ts` memakai 1 batch dan hasil real 25.875 g. Contoh Log lain dipertahankan.

## Sisa untuk PM

Tinjauan Owner atas posisi keterangan di pratinjau sesuai keputusan K4.
