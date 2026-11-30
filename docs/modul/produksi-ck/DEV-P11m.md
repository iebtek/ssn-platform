# P11m · Kecepatan layar Central Kitchen

Baseline memakai `619257b`. Build ekspor statis dilayani di jalur 2 dari database ukur yang terpisah. Data fiktif mencakup 90 hari dengan 130 bahan, 30 produk induk dan 30 varian, 30 supplier, 270 PO, 271 Faktur, 90 Rencana, 270 Log, 135 Nota, 12 Opname, dan 3.085 baris kartu stok. Skenario simpan menambah beberapa dokumen uji di setiap putaran.

## Cara ukur

Chromium 360 × 800, CPU 4×, CDP 4G dengan latensi 40 ms, unduh 9 Mbps dan unggah 1,5 Mbps. Buka pertama dimulai dari konteks baru dan menunggu data nyata tampil. Pindah pertama diukur dari klik tautan menu, atau klik mata untuk Detail Stok. Pindah ulang memakai konteks yang sama setelah kembali ke layar asal. Simpan diukur dari klik yang mengirim transaksi sampai pesan berhasil tampil. Pengukuran juga mencatat waktu sampai respons RPC diterima oleh browser.

Jalankan dari akar worktree dengan port 60201 dan 4221 tersedia. Gunakan proyek ukur kosong untuk `--seed`.

```sh
export SSN_JALUR=2
export P11M_DB_PROJECT=ssn-ck-p11m-jalur-2
export P11M_WORKDIR="$(mktemp -d)"
export NEXT_PUBLIC_APLIKASI_LAMA_URL=https://example.org/
node scripts/ck/ukur-kecepatan-p11m.mjs --start
node scripts/ck/ukur-kecepatan-p11m.mjs --seed
node scripts/ck/ukur-kecepatan-p11m.mjs --build
node scripts/ck/ukur-kecepatan-p11m.mjs --sql --browser
pnpm exec supabase stop --project-id ssn-ck-p11m-jalur-2
```

`--menu=<rute>`, `--layar-saja`, dan `--simpan-saja` membatasi pengukuran. `--cek` menjalankan satu putaran untuk memeriksa alat ukur. `--sql` tanpa `--browser` hanya menjalankan EXPLAIN ANALYZE dengan peran aplikasi. Skrip tidak dijalankan di CI.

Untuk mengulang dari nol setelah proyek ukur dipakai, jalankan `pnpm exec supabase db reset --local --no-seed --workdir "$P11M_WORKDIR"` pada konfigurasi proyek `ssn-ck-p11m-jalur-2`, lalu jalankan `--seed` lagi.

## Perubahan

- Rencana dan Log meminta mode ringkas dari RPC yang sama. Detail tetap membaca format lengkap. Daftar Rencana masih membawa PIC dan kemasan yang diperlukan saat membuat Log dari Rencana. Daftar Log tidak menghitung ukuran packing setiap dokumen hanya untuk menampilkan status.
- Katalog Produksi membaca modal dari gabungan saldo yang sudah ada. Aturan modal nol untuk hasil sampingan tetap berlaku. Rencana dan Log memakai objek pemformat tanggal yang sama untuk setiap baris.
- Detail Stok mulai membaca kartu dan dokumen tanpa menunggu cek izin harga. Modal dan riwayat harga tetap bergantung pada cek izin.

## Hasil browser

Median tiga putaran dalam milidetik. Kolom menampilkan sebelum → sesudah. Target buka 2.000 ms, pindah 500 ms, dan simpan 1.000 ms.

| Peran | Layar | Buka pertama | Pindah pertama | Pindah ulang |
| --- | --- | ---: | ---: | ---: |
| Owner | Beranda CK | 1062 → 1322 | 475 → 419 | 240 → 370 |
| Owner | Rencana Produksi | 1791 → 1665 | 1333 → 1061 | 278 → 309 |
| Owner | Log Produksi | 1864 → 1695 | 1348 → 1493 | 316 → 300 |
| Owner | Penjualan | 1258 → 1400 | 697 → 785 | 426 → 286 |
| Owner | Harga Produk | 1269 → 1494 | 667 → 767 | 230 → 312 |
| Owner | Inventori Stok | 1461 → 1760 | 999 → 1074 | 308 → 385 |
| Owner | Detail Stok | 1570 → 1967 | 364 → 318 | 272 → 238 |
| Owner | Acuan Produksi | 1330 → 1535 | 829 → 741 | 262 → 278 |
| Inventory | Beranda CK | 1416 → 1482 | 498 → 558 | 278 → 281 |
| Inventory | Rencana Produksi | 1870 → 1707 | 1342 → 1102 | 254 → 261 |
| Inventory | Log Produksi | 1884 → 1717 | 1361 → 1272 | 313 → 238 |
| Inventory | Penjualan | 1288 → 1494 | 788 → 819 | 226 → 341 |
| Inventory | Harga Produk | 1346 → 1490 | 582 → 631 | 188 → 286 |
| Inventory | Inventori Stok | 1421 → 1659 | 1005 → 1034 | 314 → 276 |
| Inventory | Detail Stok | 1596 → 1597 | 348 → 287 | 263 → 229 |
| Inventory | Acuan Produksi | 1229 → 1593 | 700 → 704 | 206 → 312 |

| Peran | Aksi simpan | Sampai pesan tampil | Sampai respons RPC |
| --- | --- | ---: | ---: |
| Owner | Rencana | 148 → 163 | 111 → 134 |
| Owner | Log masak | 283 → 359 | 154 → 188 |
| Owner | Log packing | 515 → 483 | 396 → 350 |
| Owner | Nota Final | 304 → 306 | 195 → 182 |
| Inventory | Rencana | 133 → 133 | 110 → 111 |
| Inventory | Log masak | 216 → 247 | 103 → 119 |
| Inventory | Log packing | 329 → 346 | 224 → 241 |
| Inventory | Nota Final | 256 → 244 | 148 → 126 |

## Waktu database

Median tiga `EXPLAIN (ANALYZE, BUFFERS)` dalam milidetik. Pengukuran ini mencakup eksekusi SQL tanpa perjalanan HTTP dan render browser.

| Query | Owner | Inventory |
| --- | ---: | ---: |
| beranda | 41.6 → 48.3 | 27.7 → 34.4 |
| daftarStok | 5.6 → 4.7 | 2.3 → 2.4 |
| rekapStok | 16.4 → 9.7 | 8.6 → 14.4 |
| log | 19.0 → 6.9 | 14.0 → 12.4 |
| rencana | 16.1 → 13.7 | 20.3 → 13.7 |
| katalogProduksi | 20.0 → 17.0 | 14.7 → 19.3 |
| penjualan | 3.2 → 3.3 | 2.2 → 5.8 |

Pada data yang sama, JSON lengkap → ringkas: Log 240.5 → 83.9 KiB dan Rencana 199.0 → 77.3 KiB sebelum kompresi.

## Beban laptop

Sebelum (load average 1/5/15 menit)

- Putaran 1 · 20:21 WIB · 14.50 16.84 15.21
- Putaran 2 · 20:23 WIB · 13.07 15.59 14.93
- Putaran 3 · 20:25 WIB · 12.39 14.75 14.67

Sesudah (load average 1/5/15 menit)

- Putaran 1 · 20:28 WIB · 12.84 14.77 14.75
- Putaran 2 · 20:30 WIB · 20.56 17.52 15.85
- Putaran 3 · 20:31 WIB · 27.75 22.15 17.92

Beban laptop naik pada dua putaran sesudah. Data pada awal pengukuran sebelum memuat 92 Rencana, 272 Log, dan 137 Nota. Sesudah memuat 98 Rencana, 278 Log, dan 143 Nota karena aksi simpan pengukuran ikut menambah dokumen.

## Hasil terhadap target

- Median buka pertama 1.322–1.967 ms untuk 16 pasangan peran dan layar, semuanya memenuhi target 2 detik. Median pindah ulang 229–385 ms dan simpan 133–483 ms juga memenuhi target.
- Pindah pertama masih meleset pada 13 dari 16 pasangan, hingga 1.493 ms. Owner memenuhi target di Beranda, dan kedua peran memenuhi target di Detail Stok.
- Sebelum perubahan, daftar mengambil kolom detail yang tidak dipakai dan Log menghitung total packing untuk setiap dokumen. Setelah perubahan, query daftar Rencana dan Log lebih cepat pada kedua peran, walaupun pindah pertama ke Log untuk Owner lebih lambat pada putaran ini. Query terukur sesudah paling lambat 48,3 ms (median). Selisih dengan waktu layar menunjukkan perjalanan HTTP dan kerja browser masih perlu diukur secara terpisah.
- Pengukuran memakai emulasi Chromium. Hasil HP fisik dan 4G asli belum terverifikasi.

## Verifikasi

- Seluruh pgTAP lulus 806/806. Mode ringkas menjaga PIC, packing, alasan Void, rincian berdasarkan ID, dan hak akses. Katalog menjaga modal bahan serta modal nol untuk hasil sampingan.
- Regresi layar Rencana, Log, Detail Stok, dan Inventori lulus 24/24 pada Chromium 360 dan 1280. Setelah menyusulkan `main` (`472a1ab`), regresi filter dan Void lulus 12/12 pada Chromium 360. Pembaruan `main` di antara kedua revisi tersebut berisi tes, skrip, dan dokumen.
- Typecheck, lint, unit, dan build produksi lulus.
