# P11p · Siapkan kode menu Central Kitchen saat senggang

P11m mengurangi ukuran payload daftar dan waktu eksekusi database. P11p mengukur waktu unduh kode rute, eksekusi JavaScript, dan permintaan data sebelum serta sesudah penyiapan kode menu.

## Implementasi

- Layout CK mengambil rute menu dari daftar yang berlaku untuk peran aktif. Urutan mendahulukan Rencana, Log, Penjualan, Inventori Stok, Acuan Produksi, dan Harga Produk. Menu contoh tidak masuk antrean.
- Setelah dokumen selesai dimuat dan layar menampilkan judul tanpa indikator muat, layout menyerahkan satu rute ke `router.prefetch` per giliran senggang, dengan jeda antarrute 350 ms. Antrean berhenti saat tab tersembunyi, koneksi putus, Hemat Data aktif, atau jaringan terdeteksi `slow-2g`/`2g`.
- Prefetch Next pada build statis mengambil payload navigasi dan kode. Form, aturan akses, dan permintaan data halaman tetap berjalan pada saat layar dibuka.
- Grafik Beranda dan pembaca XLSX Acuan sudah memakai pemuatan dinamis. Pekerjaan ini berfokus pada kapan kode menu tiba.

## Cara mengulang ukur

Siapkan database ukur fiktif dengan seed P11m dan build produksi masing-masing revisi. Simpan tiap hasil build di folder terpisah dan pilih folder lewat `SSN_QA_OUT`. Gunakan setelan P11m untuk Supabase jalur 2. Dengan menu HP tertutup, tunggu 3 detik setelah layar asal menampilkan datanya, lalu ukur klik pertama. Buka awal memakai konteks browser baru. Masing-masing peran memakai Chromium 360 × 800, CPU 4×, latensi 40 ms, unduh 9 Mbps, dan unggah 1,5 Mbps.

```sh
SSN_QA_OUT=/tmp/build-ck node scripts/ck/ukur-kecepatan-p11m.mjs \
  --layar-saja --profil --jeda-menu=3000 --putaran=1
SSN_QA_OUT=/tmp/build-ck node scripts/ck/ukur-kecepatan-p11m.mjs \
  --profil-sesi --cek --jeda-menu=12000
```

Profil memakai Resource Timing dan metrik `ScriptDuration` dari Chromium. Waktu jaringan dalam sebuah kategori menghitung rentang aktif gabungan saat permintaan paralel. Kategori bisa tumpang tindih, sehingga tidak dijumlahkan menjadi waktu klik. Byte jaringan memakai `transferSize` dari browser. Ulangi putaran dengan nomor 2 dan 3. `--hemat=save-data`, `--hemat=2g`, atau `--hemat=slow-2g` dapat dipakai untuk memeriksa antrean saat hemat jaringan.

## Tiga putaran pengukuran

Median dalam milidetik. Kolom menampilkan P11m → P11p. Target buka awal 2.000 ms dan pindah pertama 500 ms.

| Peran | Layar | Buka awal | Pindah pertama | Pindah ulang |
| --- | --- | ---: | ---: | ---: |
| Owner | Beranda CK | 2363 → 1739 | 782 → 746 | 369 → 304 |
| Owner | Rencana Produksi | 2188 → 1853 | 1480 → 1273 | 392 → 339 |
| Owner | Log Produksi | 1969 → 2135 | 1664 → 1386 | 368 → 362 |
| Owner | Penjualan | 1646 → 1512 | 876 → 842 | 275 → 366 |
| Owner | Harga Produk | 1658 → 1843 | 1519 → 808 | 307 → 307 |
| Owner | Inventori Stok | 2166 → 1839 | 1290 → 672 | 463 → 381 |
| Owner | Detail Stok | 2023 → 2659 | 493 → 674 | 279 → 261 |
| Owner | Acuan Produksi | 2024 → 1647 | 1299 → 1003 | 459 → 450 |
| Inventory | Beranda CK | 1879 → 1769 | 1280 → 809 | 369 → 301 |
| Inventory | Rencana Produksi | 1973 → 1735 | 1634 → 947 | 403 → 366 |
| Inventory | Log Produksi | 2110 → 1929 | 1577 → 1323 | 371 → 373 |
| Inventory | Penjualan | 1996 → 1793 | 983 → 760 | 393 → 334 |
| Inventory | Harga Produk | 1861 → 1636 | 924 → 680 | 264 → 336 |
| Inventory | Inventori Stok | 2782 → 1872 | 1104 → 740 | 399 → 478 |
| Inventory | Detail Stok | 2264 → 1921 | 464 → 449 | 321 → 431 |
| Inventory | Acuan Produksi | 1666 → 1730 | 1267 → 831 | 427 → 372 |

Profil saat pindah pertama untuk tiga layar dengan waktu unduh kode yang menonjol. Waktu dalam milidetik.

| Peran | Layar | Unduh chunk JS | Eksekusi JS | RPC aktif | JS terkirim saat klik (KiB) |
| --- | --- | ---: | ---: | ---: | ---: |
| Owner | Rencana Produksi | 223 → 220 | 430 → 345 | 400 → 315 | 89.4 → 37.0 |
| Owner | Log Produksi | 232 → 225 | 443 → 383 | 435 → 448 | 95.5 → 37.0 |
| Owner | Inventori Stok | 322 → 247 | 448 → 276 | 322 → 239 | 109.3 → 38.7 |
| Inventory | Rencana Produksi | 235 → 211 | 464 → 384 | 482 → 298 | 89.4 → 36.4 |
| Inventory | Log Produksi | 234 → 171 | 441 → 365 | 505 → 294 | 95.5 → 26.1 |
| Inventory | Inventori Stok | 324 → 199 | 427 → 305 | 244 → 188 | 109.3 → 27.8 |

Beban laptop (load average 1/5/15 menit) dicatat saat tiap putaran dimulai. Putaran kedua menjalankan P11p lebih dulu.

| Putaran | P11m | P11p |
| --- | --- | --- |
| 1 | 21:02 WIB · 34.72 72.17 57.74 | 21:05 WIB · 32.51 53.84 52.96 |
| 2 | 21:11 WIB · 44.08 39.23 45.89 | 21:08 WIB · 29.77 43.83 48.94 |
| 3 | 21:14 WIB · 59.86 44.77 46.70 | 21:17 WIB · 78.45 55.93 50.71 |

## Tambahan unduhan per sesi

Transfer statis pada 12 detik waktu senggang sesudah Beranda siap. Payload navigasi `.txt` dan chunk JavaScript dihitung bersama.

| Peran | P11m (KiB) | P11p (KiB) | Tambahan (KiB) | REST tambahan saat senggang |
| --- | ---: | ---: | ---: | ---: |
| Owner | 120.7 | 409.4 | 288.7 | 0 |
| Inventory | 120.7 | 409.4 | 288.7 | 0 |

Pada kedua peran, emulasi Hemat Data, 2G, dan 2G lambat menghasilkan 0 permintaan payload rute CK dan 0 permintaan REST dalam 4,5 detik waktu senggang. Transfer 120,7 KiB yang tetap terlihat juga muncul pada P11m dan mencakup kode yang dimuat Beranda. Pada 48 sampel P11p sebelum klik, jumlah permintaan REST selama jeda adalah 0.

## Hasil terhadap target

- Median pindah pertama membaik pada 15 dari 16 pasangan peran dan layar. Hanya Detail Stok untuk Inventory memenuhi 500 ms (449 ms). Rentang median P11p 449–1.386 ms.
- Median buka awal membaik pada 12 dari 16 pasangan. Sebanyak 14 pasangan memenuhi 2 detik, dari 8 pada baseline. Median buka awal naik pada Log, Harga Produk dan Detail Stok untuk Owner serta Acuan Produksi untuk Inventory. Beban awal putaran berubah antara 29,77 dan 78,45. Empat kenaikan ini belum bisa dipisahkan dari pengaruh beban laptop.
- Sebelum perubahan, ketiga menu yang diprofilkan masih mengunduh 89–109 KiB JavaScript setelah klik. P11p menurunkan sisa transfer itu menjadi 26–39 KiB. Aktivitas RPC saat klik masih mencapai 448 ms pada median Log Owner, sementara eksekusi JavaScript masih mencapai 384 ms pada median Rencana Inventory. Kedua bagian ikut memengaruhi waktu pertama.
- Median pindah ulang memenuhi 500 ms pada semua pasangan. Waktu HP fisik dan jaringan 4G asli belum terverifikasi.

## Verifikasi

- Typecheck, lint, unit, dan build produksi lulus.
- Playwright lulus 18/18. P6k menu dan cache diuji pada Chromium 360 dan WebKit 360. Matriks akses peran CK diuji pada Chromium 360 sesuai konfigurasi tes.
- P11m masih menjadi dasar cabang karena revisinya belum ada di `origin/main` saat pengecekan sebelum push.
