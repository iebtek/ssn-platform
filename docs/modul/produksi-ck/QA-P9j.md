# QA P9j · Kecepatan menu fase 1

## Tahap 2 · Main dibandingkan dengan P9j pada laptop yang sama

Dua putaran berurutan `main → p9j → main → p9j` membandingkan main `40c9a15` dan P9j `f5bb7d9` di jalur 3. Setiap giliran memakai data uji baru dengan jumlah yang sama. Angka di tabel adalah median tiga sampel per giliran. Setiap sel menampilkan **main → P9j** dalam ms. Profil perangkat dan jaringan sama dengan P9h. Beranda dihitung siap ketika isi data asli tampil. Waktu sampai grafik selesai dimuat berada di luar titik ukur.

Beban laptop dicatat tepat sebelum tiap giliran pengukuran. **Tinggi** berarti angka rata-rata 1 menit lebih dari 6.

| Giliran | Beban 1 menit | 5 menit | 15 menit | Penanda |
| --- | ---: | ---: | ---: | --- |
| 1 · main | 4,14 | 3,81 | 7,04 | ≤ 6 |
| 1 · p9j | 2,30 | 2,88 | 5,76 | ≤ 6 |
| 2 · main | 3,23 | 2,89 | 5,01 | ≤ 6 |
| 2 · p9j | 3,72 | 3,67 | 4,82 | ≤ 6 |

| Menu | P1 buka | P1 pindah pertama | P2 buka | P2 pindah pertama |
| --- | ---: | ---: | ---: | ---: |
| Beranda CK | 1.368 → 1.377 | 424 → 428 | 1.375 → 1.375 | 451 → 430 |
| Bahan Baku | 1.442 → 1.437 | 1.176 → 438 | 1.466 → 1.449 | 1.179 → 448 |
| Supplier | 1.436 → 1.438 | 602 → 422 | 1.464 → 1.449 | 610 → 416 |
| Pembeli | 1.439 → 1.431 | 560 → 380 | 1.445 → 1.526 | 574 → 382 |
| Purchase Order | 1.458 → 1.466 | 701 → 460 | 1.483 → 1.460 | 724 → 477 |
| Faktur Pembelian | 1.470 → 1.464 | 712 → 450 | 1.499 → 1.459 | 737 → 482 |
| Daftar Stok | 1.448 → 1.458 | 721 → 499 | 1.460 → 1.483 | 736 → 510 |
| Stok Opname | 1.444 → 1.424 | 704 → 431 | 1.452 → 1.428 | 706 → 440 |
| Stok Terbuang | 1.433 → 1.428 | 708 → 414 | 1.440 → 1.439 | 704 → 437 |
| Acuan Produksi | 942 → 953 | 417 → 378 | 972 → 960 | 424 → 383 |
| Acuan Packing | 955 → 955 | 405 → 386 | 940 → 961 | 419 → 386 |
| Rencana Produksi | 936 → 935 | 394 → 363 | 949 → 954 | 392 → 389 |
| Log Produksi | 962 → 951 | 419 → 393 | 953 → 954 | 432 → 398 |
| Harga Produk | 946 → 952 | 390 → 365 | 951 → 948 | 419 → 368 |
| Penjualan | 949 → 956 | 409 → 395 | 974 → 949 | 420 → 394 |

| Aksi simpan | Putaran 1 | Putaran 2 |
| --- | ---: | ---: |
| Purchase Order | 908 → 311 | 912 → 308 |
| Faktur Pembelian | 1.139 → 516 | 1.139 → 525 |
| Stok Terbuang | 1.052 → 1.057 | 1.051 → 1.043 |
| Stok Opname | 340 → 347 | 340 → 339 |
| Bahan Baku | 328 → 330 | 338 → 332 |
| Supplier | 318 → 314 | 325 → 323 |
| Pembeli | 330 → 337 | 330 → 329 |

Ringkasan menganggap selisih sampai 5% relatif sama. Arah disebut konsisten bila kedua putaran searah atau salah satunya relatif sama.

- **Buka** · 0 lebih cepat, 14 relatif sama, 1 lebih lambat, 0 berubah arah. P9j mencapai target 2.000 ms pada 15 dan 15 dari 15 di putaran 1 dan 2. Relatif sama · Beranda CK, Bahan Baku, Supplier, Purchase Order, Faktur Pembelian, Daftar Stok, Stok Opname, Stok Terbuang, Acuan Produksi, Acuan Packing, Rencana Produksi, Log Produksi, Harga Produk, Penjualan. Lebih lambat · Pembeli.
- **Pindah pertama** · 14 lebih cepat, 1 relatif sama, 0 lebih lambat, 0 berubah arah. P9j mencapai target 500 ms pada 15 dan 14 dari 15 di putaran 1 dan 2. Lebih cepat · Bahan Baku, Supplier, Pembeli, Purchase Order, Faktur Pembelian, Daftar Stok, Stok Opname, Stok Terbuang, Acuan Produksi, Acuan Packing, Rencana Produksi, Log Produksi, Harga Produk, Penjualan. Relatif sama · Beranda CK.
- **Simpan** · 2 lebih cepat, 5 relatif sama, 0 lebih lambat, 0 berubah arah. P9j mencapai target 1.000 ms pada 6 dan 6 dari 7 di putaran 1 dan 2. Lebih cepat · Purchase Order, Faktur Pembelian. Relatif sama · Stok Terbuang, Stok Opname, Bahan Baku, Supplier, Pembeli.

Pembeli lebih lambat saat buka pada putaran 2 (1.445 → 1.526 ms), sedangkan putaran 1 hampir sama (1.439 → 1.431 ms). Daftar Stok melampaui target pindah sebesar 10 ms pada putaran 2. Stok Terbuang masih melampaui target simpan pada kedua putaran. Dalam sampel median P9j, satu foto memerlukan tiga langkah berurutan setelah klik Simpan. Pembuatan draf memakan 181–183 ms, unggah foto 211–212 ms, dan simpan final 180–188 ms. Waktu sebelum RPC pertama 251–263 ms dan waktu setelah respons final hingga pesan tampil 206–213 ms.

Pengukuran dilakukan di Chromium dengan data lokal fiktif, tanpa menjalankan suite tes lain selama empat giliran. Build kedua revisi lolos. Pada commit P9j yang diukur, tahap 1 juga sudah meluluskan typecheck, lint, unit, dan 86 tes Chromium 360. Hasil untuk HP fisik, jaringan Staging, dan beberapa foto dalam satu dokumen belum diukur.

## Pengukuran awal · P9h dibandingkan dengan P9j sebelum tahap 2

Pengukuran **P9h → P9j** menggunakan skrip dan titik ukur yang sama. Chromium 360 × 800, CPU diperlambat 4×, jaringan 9 Mbps unduh / 1,5 Mbps unggah, dan latensi 20 ms ditambah 150 ms per panggilan Supabase. Setiap angka adalah median tiga percobaan. Database lokal jalur 3 direset sebelum seed P6k berisi 120 bahan, 30 supplier, dan 50 dokumen per jenis transaksi. Pembeli kosong pada saat ukur daftar. Acuan, Rencana, Log, Harga Produk, dan Penjualan memakai data prototipe. JS adalah ukuran gzip berkas unik yang mulai diminta sampai isi tampil. API adalah jumlah panggilan Supabase saat buka.

Target ✅ adalah 2.000 ms untuk buka, 500 ms untuk pindah, dan 1.000 ms untuk simpan. Target pendamping ukuran JS dari P6k adalah 300 KiB. API tidak memiliki ambang angka.

| Menu | Buka (ms) | Pindah pertama (ms) | Pindah ulang (ms) | Simpan (ms) | JS gzip (KiB) | API |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Beranda CK | 1.508 → 2.610 ❌ | 513 → 1.048 ❌ | 170 → 384 ✅ | — | 430,2 → 308,2 ❌ | 2 → 2 |
| Bahan Baku | 1.678 → 2.501 ❌ | 1.273 → 1.062 ❌ | 192 → 475 ✅ | 339 → 557 ✅ | 382,7 → 383,3 ❌ | 6 → 4 |
| Supplier | 1.569 → 3.172 ❌ | 666 → 927 ❌ | 193 → 408 ✅ | 332 → 464 ✅ | 383,0 → 383,3 ❌ | 2 → 2 |
| Pembeli | 1.556 → 2.340 ❌ | 626 → 811 ❌ | 127 → 285 ✅ | 252 → 747 ✅ | 383,2 → 383,5 ❌ | 2 → 2 |
| Daftar Stok | 1.709 → 3.530 ❌ | 880 → 1.299 ❌ | 225 → 502 ❌ | — | 393,8 → 395,1 ❌ | 7 → 7 |
| Stok Opname | 1.781 → 2.845 ❌ | 931 → 1.834 ❌ | 327 → 653 ❌ | 421 → 1.648 ❌ | 396,6 → 387,1 ❌ | 7 → 2 |
| Stok Terbuang | 1.961 → 3.086 ❌ | 971 → 1.468 ❌ | 321 → 647 ❌ | 1.144 → 4.496 ❌ | 396,6 → 387,1 ❌ | 7 → 2 |
| Purchase Order | 2.418 → 3.378 ❌ | 1.606 → 1.624 ❌ | 386 → 594 ❌ | 1.071 → 1.896 ❌ | 399,1 → 395,4 ❌ | 7 → 4 |
| Faktur Pembelian | 2.316 → 3.850 ❌ | 1.188 → 1.180 ❌ | 384 → 531 ❌ | 1.294 → 2.691 ❌ | 399,1 → 395,4 ❌ | 8 → 4 |
| Acuan Produksi | 1.548 → 2.759 ❌ | 720 → 1.364 ❌ | 231 → 494 ✅ | — | 373,9 → 373,6 ❌ | 1 → 1 |
| Acuan Packing | 1.412 → 2.935 ❌ | 597 → 1.462 ❌ | 217 → 523 ❌ | — | 370,9 → 370,9 ❌ | 1 → 1 |
| Rencana Produksi | 1.346 → 2.633 ❌ | 554 → 1.935 ❌ | 190 → 420 ✅ | — | 369,4 → 370,2 ❌ | 1 → 1 |
| Log Produksi | 1.506 → 3.377 ❌ | 668 → 1.919 ❌ | 289 → 540 ❌ | — | 372,6 → 373,1 ❌ | 1 → 1 |
| Harga Produk | 1.432 → 2.506 ❌ | 662 → 1.313 ❌ | 240 → 396 ✅ | — | 363,6 → 364,2 ❌ | 1 → 1 |
| Penjualan | 1.546 → 2.799 ❌ | 645 → 1.325 ❌ | 199 → 432 ✅ | — | 372,2 → 373,1 ❌ | 1 → 1 |

## Target dan sisa waktu

Target buka 2.000 ms dan pindah pertama 500 ms tercapai di **0/15 menu**. Pindah pertama lebih cepat di Bahan Baku dan Faktur Pembelian. Target simpan 1.000 ms tercapai di **3/7 aksi**, semuanya dari Data Utama.

- **Purchase Order.** Saat buka, cek akses mulai pada 1.449 ms dan pembacaan daftar berlangsung 2.580–3.048 ms. Buka selesai pada 3.378 ms. Saat simpan, RPC berjalan 368–1.697 ms dan pesan tampil pada 1.896 ms. Pada pindah pertama, permintaan daftar berlangsung 387–815 ms, tabel siap pada 1.624 ms.
- **Faktur Pembelian.** Saat buka, cek akses mulai pada 1.465 ms dan pembacaan daftar berlangsung 2.639–3.591 ms. Buka selesai pada 3.850 ms. Saat simpan, RPC berjalan 1.263–2.404 ms dan pesan tampil pada 2.691 ms. Pada pindah pertama, permintaan daftar berlangsung 312–884 ms, tabel siap pada 1.180 ms.
- **Stok Terbuang.** Simpan draf berlangsung 525–974 ms, unggah foto 1.022–3.625 ms, simpan final 3.631–4.307 ms, dan pesan muncul pada 4.496 ms. Penyimpanan satu foto masih menunggu tiga respons berurutan sesuai aturan akses Storage. Kompresi sudah dimulai saat memilih foto. Unggah paralel hanya memperpendek jalur untuk dokumen yang berisi beberapa foto.

Waktu buka mencakup pemuatan kode, pemeriksaan akses, dan pembuatan tabel di browser. Saat membuka PO dan Faktur, sekitar 1,45 detik berlalu sebelum permintaan cek akses pertama. Saat pindah ke PO, sekitar 0,81 detik berlalu antara akhir respons daftar dan tabel siap. Beban laptop berubah selama pengukuran. Semua enam menu prototipe fase 2 juga lebih lambat saat buka meskipun kode layarnya tidak diedit dan jumlah permintaannya tetap satu. Perbandingan P9h dan P9j karenanya belum mengisolasi pengaruh perubahan kode dari beban mesin.

## Perbandingan chunk P6k dan main

P6k putaran 2 dibangun ulang dari `657d853`, perubahan optimasi yang mengikuti `a4b1e32`. Build P9h berasal dari `56792e3`. Perbandingan berikut menghitung gzip pada skrip yang dirujuk langsung di HTML statis. Hitungan ini berbeda dari total browser karena browser juga meminta chunk secara dinamis.

| Rute | P6k putaran 2 | main P9h | P9j |
| --- | ---: | ---: | ---: |
| Bahan Baku | 384,2 KiB | 398,6 KiB | 398,9 KiB |
| Supplier | 384,4 KiB | 398,9 KiB | 398,9 KiB |
| PO dan Faktur | 401,2 KiB | 415,1 KiB | 410,9 KiB |
| Stok Opname | 399,1 KiB | 412,6 KiB | 402,7 KiB |

Dua chunk React/Next identik pada masing-masing 70,0 dan 44,6 KiB. Chunk Supabase naik sedikit dari 58,5 ke 58,9 KiB. Di main, kelompok skrip komponen tabel dan pagination CK terukur 13,9 KiB. Pengemasan komponen dialog, navigasi, dan tabel juga berubah di beberapa chunk lain. Kenaikan sekitar 14 KiB pada skrip yang dirujuk HTML menjelaskan sebagian selisih sekitar 31 KiB pada pengukuran browser fase 1 P9h. Selisih sisanya terlihat pada himpunan chunk tambahan yang diminta browser. Jejak ini belum mengisolasi satu perubahan sebagai penyebab seluruh selisih. PDF dan pembaca XLSX tetap dimuat sesuai tindakan pengguna.

P9j memisahkan kode untuk daftar dan isi dokumen, serta memutus ketergantungan daftar PO/Opname pada modul tabel yang sebelumnya ikut terbawa hanya untuk kelas tombol. Beranda juga menunda Recharts 121,1 KiB hingga setelah kartu tampil.

## Regresi lokal

- Lolos `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` di jalur 3.
- Playwright fase 1 dan Gaya pada Chromium 360 dan 1280 lulus 214 tes, 0 gagal. Lima kasus dilewati sesuai konfigurasi proyek, variabel benchmark P9d, atau build khusus DSN. Cakupan meliputi akses peran, alur beli dan stok, tema gelap, galat foto, serta ukuran tabel dan form. Harapan tampilan di tes lama tetap sama.
- Tiga tes P9j membuktikan daftar PO baru diminta ketika memilih sumber Faktur, konfirmasi PO muncul saat pembaruan daftar masih ditahan, dan daftar Stok Opname baru meminta katalog ketika form dibuka. Ketiganya lulus di kedua lebar.
- Pengukuran memakai tiga sampel pada setiap menu dan aksi simpan. WebKit, HP fisik, Staging, login Google sungguhan, dan kinerja data produksi belum diuji pada putaran ini.
