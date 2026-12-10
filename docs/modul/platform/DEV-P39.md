# DEV P39 — Durasi uji browser CI

## Baseline CI

Antrean dihitung dari waktu job dibuat hingga job mulai. Waktu langkah browser mencakup penyiapan Edge dan restart percobaan bila ada. Waktu reporter mulai sesudah penyiapan itu.

| Run | Antre check | Langkah browser | Playwright | Worker dan hasil |
| --- | ---: | ---: | ---: | --- |
| [P37 48443183186, percobaan 1](https://github.com/iebtek/ssn-platform/actions/runs/48443183186/attempts/1) | 33 m 35 d | 45 m 12 d | 45,0 m | 2 worker, load 20,91 dari 8 CPU. 1.309 lulus, 1 lulus saat ulang, 25 belum jalan. |
| [P38 48449163925](https://github.com/iebtek/ssn-platform/actions/runs/48449163925) | 4 m 43 d | 45 m 16 d | 45,0 m | 2 worker, load 26,18 dari 8 CPU. 1.309 lulus, 1 lulus saat ulang, 11 belum jalan. |
| [P36 48452603687, pembanding selesai](https://github.com/iebtek/ssn-platform/actions/runs/48452603687) | 20 m 09 d | 38 m 31 d | 38,3 m | 2 worker, load 14,39 dari 8 CPU. 1.329 lulus, 103 dilewati. |
| [Main setelah P36 48462243966](https://github.com/iebtek/ssn-platform/actions/runs/48462243966) | 15 d | 2 m 03 d sampai pembatalan | — | Langkah terputus dan tidak ada ringkasan akhir. |

Percobaan kedua P37 dibatalkan sesudah 36 m 05 d pada langkah browser, dengan 2 worker dan load 10,43. Uji laptop lama menulis 10 kasus teratas pada akhir suite dan log percobaan lambat. Log itu belum menyimpan durasi lengkap tiap proyek. Sebagai patokan waktu, P38 masih mencatat Chromium 360 pada menit 12:40 suite, Chromium 1280 pada menit 26:21, dan WebKit pada menit 41:56. Itu waktu selesainya kasus lambat yang tercatat, bukan batas akhir proyek. Pada P37, Chromium 1280 masih tercatat pada menit 24:26 dan WebKit pada menit 42:19. Ringkasan per profil yang lengkap mulai tersedia dengan perubahan P39.

### 20 kasus terlama yang tercatat

Setiap baris mengambil durasi tertinggi yang tersedia dalam log P37 percobaan 1, P38, dan P36, per pasangan profil dan kasus. Ringkasan run menjumlahkan retry. Kasus di luar top 10 hanya teramati bila ada percobaan minimal 30 detik. Durasi historis yang tidak terekam tidak direkonstruksi.

| Profil | Berkas | Kasus | Detik | Run |
| --- | --- | --- | ---: | --- |
| webkit-360 | `tests/p5-stok.spec.ts` | P5 · alur stok | 47.42 | 48443183186 |
| webkit-360 | `tests/p11l-alur-satu-hari.spec.ts` | P11o · alur satu hari dan batas akses Manager | 45.06 | 48443183186 |
| webkit-360 | `tests/p11l-alur-satu-hari.spec.ts` | P11o · alur satu hari dan batas akses Inventory | 40.65 | 48443183186 |
| webkit-360 | `tests/p11c-acuan.spec.ts` | P11c · Owner menyimpan packing, versi, varian, dan menjaga produk terpakai | 38.94 | 48443183186 |
| webkit-360 | `tests/p8b-produksi.spec.ts` | P8b · rencana, masak, dua packing, selesai · terang | 38.84 | 48449163925 |
| chromium-1280 | `tests/p13d-lebar-penuh.spec.ts` | P13d · seluruh form dan detail sejajar dengan Penjualan di 1280 | 37.01 | 48443183186 |
| webkit-360 | `tests/p8b-produksi.spec.ts` | P8b · rencana, masak, dua packing, selesai · gelap | 36.88 | 48449163925 |
| chromium-1280 | `tests/p13d-lebar-penuh.spec.ts` | P13d · seluruh form dan detail sejajar dengan Penjualan di 1536 | 36.77 | 48443183186 |
| chromium-1280 | `tests/p5-stok.spec.ts` | P5 · alur stok | 35.54 | 48443183186 |
| chromium-360 | `tests/p5-stok.spec.ts` | P5 · alur stok | 35.39 | 48449163925 |
| chromium-1280 | `tests/p11c-acuan.spec.ts` | P11c · Owner menyimpan packing, versi, varian, dan menjaga produk terpakai | 34.65 | 48443183186 |
| webkit-360 | `tests/p11l-alur-satu-hari.spec.ts` | P11l · PO sampai penjualan satu hari, saldo dan modal konsisten antarmenu | 34.59 | 48452603687 |
| webkit-360 | `tests/p4-pembelian.spec.ts` | P4 · pembelian | 33.06 | 48443183186 |
| chromium-360 | `tests/p4-pembelian.spec.ts` | P4 · pembelian | 31.88 | 48449163925 |
| chromium-1280 | `tests/memuat-ck.spec.ts` | memuat kembali sesudah dua permintaan masing-masing mencapai 15 detik | 31.76 | 48443183186 |
| webkit-360 | `tests/p8a-acuan.spec.ts` | Owner mengelola kategori, menyimpan Sub Produk, dan menghapus draf baru | 31.09 | 48443183186 |
| chromium-1280 | `tests/p4-pembelian.spec.ts` | P4 · pembelian | 31.07 | 48443183186 |

## Kueri stok dan Purchase Order

`ck_daftar_stok` dan `ck_purchase_order` dipakai daftar stok/pembelian dan alur browser lintas menu. Keduanya berulang kali membaca hak harga pada hasil yang diurutkan sebelum mengambil 500 baris. Migrasi `20261210004000` memakai subkueri tanpa korelasi seperti P36 dan BUG-13. PostgreSQL menghitungnya sekali per cabang kueri melalui `InitPlan`. Nama, tipe, urutan kolom, `security_barrier`, isi daftar dan filter peran tetap setara dengan view lama.

Pengukuran sebagai Inventory pada jalur 1, median tiga eksekusi `EXPLAIN (ANALYZE, BUFFERS, TIMING OFF)`. Fixture fiktif membuat 2.000 saldo dan 1.000 PO dengan bahan, lalu dibatalkan di masing-masing transaksi. Kueri mengurutkan serta mengambil 500 baris dengan kolom harga.

| Kueri | Sebelum | Sesudah |
| --- | ---: | ---: |
| Daftar stok, proyeksi modal | 620,775 ms | 2,028 ms |
| Daftar PO, proyeksi total dan barang | 309,028 ms | 2,387 ms |

SQL membandingkan semua kolom dan baris dengan view pembanding untuk setiap peran. Fixture memuat stok bahan, bahan dihapus yang tercatat pada PO, dan produk tanpa mutasi. PgTAP juga membuktikan nol baris bagi peran di luar CK serta pengosongan kolom harga saat izin harga disimulasikan mati. Pemeriksaan akses baru lulus 39/39.
