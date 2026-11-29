# P8e3 · Uji angka dan grafik Pembelian

## Beranda CK

Pemuatan pertama di Staging dicoba lewat Chromium dengan cache kosong. Sesi diarahkan ke **Masuk ke SSN Platform**, sehingga waktu grafik Staging memerlukan sesi yang sudah diizinkan. Pengukuran berikut menggunakan build lokal jalur 3 dan autentikasi uji Inventory.

Setiap kolom menunjukkan median tiga navigasi Chromium 360 dari konteks baru, cache browser dimatikan, CPU diperlambat 4×, dan jaringan disimulasikan pada unduh 9 Mbps, unggah 1,5 Mbps, latensi 20 ms. Waktu dihitung sejak mulai navigasi hingga kartu atau jalur grafik terpasang di halaman.

| Peristiwa | Sebelum | Sesudah |
| --- | ---: | ---: |
| Kartu awal | 623 ms | 648 ms |
| Grafik Pembelian | 2.622 ms | 1.030 ms |
| Jeda grafik setelah kartu pada setiap percobaan | 1.999 ms | 385 ms |

Grafik muncul sekitar 1,59 detik lebih awal secara lokal. Saat permintaan modul grafik sengaja ditahan, kartu Pembelian dan Faktur terakhir sudah terlihat. Selisih tinggi kerangka dan kartu selesai paling banyak 1 px di kedua lebar.

## QA lain

- Typecheck, lint, tes unit proyek, build, dan tiga unit test pemformat angka lulus.
- Chromium 360 dan 1280 memeriksa hapus dan sisip digit di tengah, posisi kursor, dan koma melalui Contoh Komponen CK. Kedua ukuran juga memeriksa waktu tampil kerangka, tinggi kartu, dan lebar dokumen yang sama dengan lebar viewport.
- Pengalihan isian Bahan Baku, Penjualan ke Outlet, PO/Faktur, dan Opname/Terbuang masih menunggu konfirmasi wilayah. Daftar pemanggil C#1 dan C#2 ada di [DEV-P8e3](DEV-P8e3.md).
- Pengukuran grafik dengan sesi masuk Staging, CI cabang, dan HP fisik belum diverifikasi.

## Tangkapan terang

| Layar | 360 | 1280 |
| --- | --- | --- |
| Beranda saat memuat | [360](qa-screenshot/p8e3/beranda-memuat-360.png) | [1280](qa-screenshot/p8e3/beranda-memuat-1280.png) |
| Beranda setelah grafik tampil | [360](qa-screenshot/p8e3/beranda-360.png) | [1280](qa-screenshot/p8e3/beranda-1280.png) |
| Isian angka | [360](qa-screenshot/p8e3/isian-angka-360.png) | [1280](qa-screenshot/p8e3/isian-angka-1280.png) |
