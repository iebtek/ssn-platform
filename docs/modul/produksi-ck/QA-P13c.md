# QA P13c — Produksi hari ini

Typecheck, lint, unit, dan build lolos. Playwright P13c dan regresi sesi P9b mencatat 49 lulus di Chromium 360, Chromium 1280, dan WebKit 360. Lima cek dilewati sesuai syarat ukuran LCD atau pengambilan tangkapan. Tangkapan HP 360 diperbarui lewat satu putaran khusus Chromium.

Tindak lanjut temuan Staging diuji ulang di ketiga proyek. Typecheck, lint, unit, dan build lolos. Spec P13c mencatat 22 lulus dan lima dilewati sesuai syarat ukuran LCD atau pengambilan tangkapan.

| Kriteria | Bukti |
| --- | --- |
| Hitungan batch, cicilan, Void, di luar rencana dan Sub Produk tanpa packing | `node --test tests/p13c-harian.test.mjs` |
| Kartu terlipat saat pertama dibuka, satu baris pada 1280, isi dan tombol sesuai Log | `tests/p13c-produksi-hari-ini.spec.ts` memeriksa posisi tombol Layar penuh di laptop dan memastikan tombol itu tersembunyi di HP |
| Tanpa Rencana | Spec P13c memeriksa pesan kosong tanpa tautan Rencana di kartu dan monitor. Log di luar rencana dan sisa tetap tampil di keduanya, dan tombol packing tetap tersedia di kartu |
| Rencana otomatis Selesai | Spec P13c memeriksa progres 100% dan Log final tetap tampil di kartu dan monitor. Rencana Draf dan Void dimasukkan ke data uji untuk memastikan keduanya tidak menambah target |
| Tombol packing membuka Log yang tepat, termasuk sisa hari sebelumnya, dan simpan menyegarkan ringkasan | Spec P13c memeriksa nomor dan nama Log, penyimpanan packing, dan pemuatan kembali data |
| Monitor, Keluar, Esc, penyegaran 15 menit, pengguliran, serta sesi | Spec P13c memakai jam palsu, memeriksa posisi kepala yang diam, jeda pengguliran, preferensi pengurangan gerakan, sesi berakhir, tujuan setelah login ulang, dan penolakan peran di luar CK |
| Dua baris ubin LCD utuh | Spec P13c memeriksa batas seluruh ubin pada dua baris pertama di 1536×864 dan 1920×1080 |

## Banding dengan mockup

Mockup berada di kiri dan aplikasi lokal di kanan. Keduanya dibuka di Chromium. Lebar yang tercantum adalah lebar viewport sebelum kartu dipotong untuk perbandingan. Untuk bukti tutup, potongan mockup menghormati atribut `hidden` yang tertimpa CSS mockup. Untuk LCD, area mockup disetel ulang agar sesuai dengan ukuran viewport yang dibandingkan. Jam memakai waktu lokal ketika data dimuat dan tanggal memakai data uji fiktif. Aplikasi memakai gradasi dan jarak kartu bersama P13b serta lebar area isi dari kerangka Log Produksi. Baris produk di HP bisa diketuk untuk menjalankan aksi yang tersedia di tabel laptop.

| Keadaan | Terang | Gelap |
| --- | --- | --- |
| Laptop 1280, tertutup | [Tangkapan](qa-screenshot/p13c/banding-tutup-1280-terang.png) | [Tangkapan](qa-screenshot/p13c/banding-tutup-1280-gelap.png) |
| Laptop 1280, dibuka | [Tangkapan](qa-screenshot/p13c/banding-buka-1280-terang.png) | [Tangkapan](qa-screenshot/p13c/banding-buka-1280-gelap.png) |
| HP 360, tertutup | [Tangkapan](qa-screenshot/p13c/banding-tutup-360-terang.png) | [Tangkapan](qa-screenshot/p13c/banding-tutup-360-gelap.png) |
| HP 360, dibuka | [Tangkapan](qa-screenshot/p13c/banding-buka-360-terang.png) | [Tangkapan](qa-screenshot/p13c/banding-buka-360-gelap.png) |
| LCD 1536×864 | [Tangkapan](qa-screenshot/p13c/banding-lcd-1536-terang.png) | [Tangkapan](qa-screenshot/p13c/banding-lcd-1536-gelap.png) |
| LCD 1920×1080 | [Tangkapan](qa-screenshot/p13c/banding-lcd-1920-terang.png) | [Tangkapan](qa-screenshot/p13c/banding-lcd-1920-gelap.png) |
| Sesi berakhir | [Tangkapan](qa-screenshot/p13c/banding-sesi-1536-terang.png) | [Tangkapan](qa-screenshot/p13c/banding-sesi-1536-gelap.png) |

Belum diuji di LCD dapur dan iPhone fisik. Login ulang Google, data produksi, serta respons simpan pada spec P13c disimulasikan lokal melalui Playwright. Pengujian sesi memakai Supabase jalur 3.
