# QA P9d · Beranda Central Kitchen

| Kriteria | Hasil dan bukti |
| --- | --- |
| Kisi dan tema | Diperiksa di Chromium 360 dan 1280, terang dan gelap. Di laptop sidebar dibuka seperti acuan. Playwright juga menjalankan dua tema di WebKit 360. Lebar dokumen sama dengan viewport. |
| Kaki kartu dan daftar panjang | Tes mengukur tinggi kaki kartu angka, selisih garis kaki dalam satu baris, dan jarak kaki ke dasar kartu. Daftar panjang menampilkan maksimal 4 baris penuh di HP atau 5 di laptop, kemudian bisa digulir hingga dasar. Area pudar hilang di dasar gulir. |
| Jadwal opname | Fixture menguji Harian, Senin dan Jumat, mingguan, bulanan, dua pekan dengan dan tanpa `mulai`, serta peringatan yang hilang saat jadwal berikutnya tiba atau saat opname final menyusul. Tes SQL memeriksa `mulai` terbaca kembali dari Bahan Baku. |
| Data asli dan izin | 417 tes SQL lulus. Owner, Manager, dan Inventory dapat membaca. HRD dan pengguna tanpa login ditolak. Seed SQL menguji saldo minus dan di bawah Min. Playwright membaca Supabase lokal untuk stok di bawah Min, opname sudah dan terlewat, serta Telat Input, dengan satu RPC data CK. Tampilan status Minus juga diuji dengan fixture. |
| Grafik | Tes memilih 7 hari, 30 hari, dan 3 bulan serta memeriksa total mengikuti rentang. Tes lama menahan unduhan grafik dan mengukur selisih tinggi kartu sebelum/sesudah maksimal 1 px. Grafik contoh lama sudah dilepas dari Beranda. |
| Pemeriksaan proyek | Typecheck, lint, unit, build statis, dan 12 pemeriksaan Beranda di tiga proyek Playwright lulus di jalur 3. Delapan cek tambahan di Chromium 360 mencakup regresi isian angka P8e3 serta navigasi dan aksesibilitas. |

Tangkapan Chromium memakai data fiktif. Tinggi viewport diperpanjang hanya saat mengambil gambar agar kedua bagian Beranda masuk dalam satu tangkapan. Kondisi gulir diukur di viewport 900 px.

- HP 360 px [Terang](qa-screenshot/p9d/360-light.png) · [Gelap](qa-screenshot/p9d/360-dark.png)
- Laptop 1280 px [Terang](qa-screenshot/p9d/1280-light.png) · [Gelap](qa-screenshot/p9d/1280-dark.png)

## Waktu buka

Benchmark mengikuti profil P6k pada Chromium 360 di jalur 3. Setiap percobaan membuka konteks baru sampai data Beranda tampil. CPU diperlambat 4×, unduh 9 Mbps, unggah 1,5 Mbps, latensi 20 ms, dan tiap permintaan Supabase ditambah 150 ms. Hasil tiga percobaan adalah 1.568, 1.557, dan 1.567 ms. Median **1,57 detik**, memenuhi target ≤ 2 detik.

## Batas verifikasi

Staging, CI setelah push, perangkat HP fisik, login Google asli, dan kinerja pada data produksi belum diuji. Perbandingan mockup memakai komponen dan kerangka aplikasi asli, jadi menu samping, tombol pencarian, angka serta isi contoh mengikuti aplikasi.
