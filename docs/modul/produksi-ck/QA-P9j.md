# QA P9j · Kecepatan menu fase 1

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
