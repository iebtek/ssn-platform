# QA P6k · Kecepatan CK sebelum live

## Putaran 2 pada database bersih

Kedua pengukuran dimulai dari database lokal jalur 2 yang baru direset dan diisi fixture yang sama, yaitu 120 bahan, 30 supplier, dan 50 dokumen per menu transaksi. Pengukuran selesai sebelum perubahan ke Staging. Build sebelum berasal dari `a4b1e32` dan build sesudah dari putaran 2. Setiap pengukuran simpan membuat tiga dokumen.

Angka adalah median tiga percobaan di Chromium 360 px dengan CPU 4× lebih lambat, unduh 9 Mbps, unggah 1,5 Mbps, dan latensi 20 ms ditambah 150 ms untuk tiap permintaan Supabase. Buka diukur dari konteks browser baru sampai isi tampil. Pindah pertama dan ulang diukur antara klik sidebar dan isi tampil, dalam sesi yang sama. Pada kunjungan ulang, isi boleh tampil dari salinan sesi disertai garis memuat. Simpan diukur dari konfirmasi final sampai pesan berhasil. JS menunjukkan jumlah gzip berkas unik yang diminta sampai isi tampil. Kolom API menghitung permintaan Supabase sampai titik yang sama pada buka pertama.

Target buka ≤ 2.000 ms, pindah ≤ 500 ms, simpan ≤ 1.000 ms, dan JS awal ≤ 300 KiB. Setiap sel menampilkan sebelum → sesudah.

| Layar | Buka (ms) | Pindah pertama (ms) | Pindah ulang (ms) | Simpan final (ms) | JS gzip (KiB) | API |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Beranda CK | 1.137 ✅ → 867 ✅ | 345 ✅ → 129 ✅ | 187 ✅ → 101 ✅ | — | 417,8 ❌ → 286,2 ✅ | 1 → 1 |
| Bahan Baku | 1.486 ✅ → 1.439 ✅ | 1.182 ❌ → 562 ❌ | 916 ❌ → 112 ✅ | — | 489,3 ❌ → 350,9 ❌ | 6 → 6 |
| Supplier | 1.432 ✅ → 1.459 ✅ | 582 ❌ → 385 ✅ | 431 ✅ → 121 ✅ | — | 482,5 ❌ → 351,1 ❌ | 2 → 2 |
| Daftar Stok | 1.466 ✅ → 1.463 ✅ | 748 ❌ → 661 ❌ | 446 ✅ → 116 ✅ | — | 520,0 ❌ → 380,7 ❌ | 7 → 8 |
| Purchase Order | 1.470 ✅ → 1.457 ✅ | 1.159 ❌ → 660 ❌ | 929 ❌ → 104 ✅ | 912 ✅ → 937 ✅ | 498,4 ❌ → 367,9 ❌ | 7 → 7 |
| Faktur Pembelian | 1.464 ✅ → 1.478 ✅ | 1.149 ❌ → 664 ❌ | 954 ❌ → 109 ✅ | 1.428 ❌ → 923 ✅ | 498,4 ❌ → 367,9 ❌ | 8 → 8 |
| Stok Opname | 1.466 ✅ → 1.430 ✅ | 640 ❌ → 631 ❌ | 469 ✅ → 118 ✅ | 337 ✅ → 345 ✅ | 497,4 ❌ → 365,9 ❌ | 7 → 8 |
| Stok Terbuang | 1.432 ✅ → 1.451 ✅ | 675 ❌ → 631 ❌ | 435 ✅ → 124 ✅ | 1.875 ❌ → 849 ✅ | 497,4 ❌ → 365,9 ❌ | 7 → 8 |

## Hasil dan sisa target

- Semua buka pertama dan kunjungan ulang memenuhi target. Pindah pertama ke Beranda dari PO dan ke Supplier dari Beranda memenuhi 500 ms. Enam layar lain masih menunggu chunk daftar dan respons data segar. Bahan Baku masih menunggu izin sebelum membaca harga modal. Putaran berikutnya bisa memisahkan daftar dari formulir dan memuat rute yang dituju saat grup menu dibuka.
- Analisis chunk baseline menemukan Recharts sekitar 134 KiB gzip dan pembaca XLSX sekitar 119 KiB. Pembaca XLSX sudah berupa chunk terpisah dan dimuat saat pemeriksaan berkas. Beranda memenuhi 300 KiB setelah grafik ditunda. Layar lain masih mengirim kode React/Next sekitar 114 KiB, Supabase sekitar 59 KiB, serta paket komponen dan kode layar. Pemecahan formulir dokumen dan kerangka yang dipakai bersama perlu diukur terpisah.
- Stok Opname, Stok Terbuang, dan Daftar Stok masing-masing memiliki satu permintaan tambahan pada buka pertama untuk izin harga data satuan yang dipakai bersama. Kunjungan ulang memakai data induk sesi dan tetap menyegarkan daftar atau rekap.

## Gladi impor dan pemeriksaan

- **Gladi impor lulus.** Owner membuka dialog Impor di build `5d21884` dengan database lokal kosong. Pemeriksaan berkas sumber selesai dalam 2.845 ms. Simpan selesai dalam 922 ms dan membuat 202 entri, sesuai acuan 122 bahan, 52 produk, dan 28 supplier. Bahan Baku, Supplier, dan Daftar Stok menampilkan data sesudah impor. Database direset sesudah gladi sebelum memasukkan data contoh. Berkas sumber dan data asli tidak masuk commit.
- **Menu contoh tetap tersembunyi.** Bukti dari putaran 1 ada pada [tangkapan hasil pencarian](qa-screenshot/p6k/menu-chromium-360.png).
- **Build dan regresi lokal lulus.** Typecheck, lint, tes unit, build statis, 332 tes SQL, serta 10 tes Chromium 360 untuk Bahan Baku, Supplier, PO/Faktur, dan cache Daftar Stok. Benchmark juga menyelesaikan tiga simpan final per dokumen, termasuk Stok Opname dan Stok Terbuang dengan foto.
- **Penyegaran saldo lulus.** Tes menahan respons rekap setelah kembali ke Daftar Stok. Daftar lama tampil dengan garis memuat, data bahan tidak dibaca ulang, dan garis hilang ketika respons masuk. [Tangkapan Chromium 360](qa-screenshot/p6k/stok-menyegarkan-chromium-360.png)
- **Belum diuji.** `tests/p5-stok.spec.ts` belum mendukung port 60201 jalur 2. Spec milik C#1 tidak diubah. CI, Staging, Chromium 1280, dan HP asli belum diverifikasi pada putaran ini.

## Tindak lanjut cache data induk

Setelah tinjauan PM, data induk disegarkan ketika layar atau formulir dibuka. Daftar yang sudah pernah dibuka tetap langsung menampilkan salinan sesi. Pemilih barang dan supplier mengikuti hasil terbaru tanpa mengosongkan isian formulir. Tes Chromium 360 membuka PO sebagai Inventory, menambahkan bahan melalui API sebagai Manager, lalu memastikan bahan muncul di dialog yang masih terbuka tanpa muat ulang. Tes Daftar Stok kini memeriksa bahwa bahan dan rekap dibaca lagi saat kunjungan ulang. Angka benchmark di atas berasal dari putaran 2 sebelum tindak lanjut ini.

## Regresi CI setelah penggabungan langkah 15b

Typecheck, lint, tes unit, dan build statis jalur 2 lulus. Ketiga berkas `gaya.spec.ts`, `p5-ui.spec.ts`, dan `p6k-cache.spec.ts` meluluskan 12 tes di Chromium 360, Chromium 1280, dan WebKit 360. Pemeriksaan keyboard memastikan area Beranda menerima fokus dan merespons Page Down pada layar 360. Dialog kalender hanya memiliki satu status untuk ringkasan rentang.

- Beranda dengan fokus keyboard. [360 px](qa-screenshot/p6k/beranda-fokus-360.png) · [1280 px](qa-screenshot/p6k/beranda-fokus-1280.png)
- Kalender setelah dimuat. [360 px](qa-screenshot/p6k/kalender-status-360.png) · [1280 px](qa-screenshot/p6k/kalender-status-1280.png)
