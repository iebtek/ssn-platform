# DEV P39 — Durasi uji browser CI

## Baseline CI

Antrean dihitung dari waktu job dibuat hingga job mulai. Waktu langkah browser mencakup penyiapan Edge dan restart percobaan bila ada. Waktu reporter mulai sesudah penyiapan itu.

| Run | Antre check | Langkah browser | Playwright | Worker dan hasil |
| --- | ---: | ---: | ---: | --- |
| [P37 48443183186, percobaan 1](https://github.com/iebtek/ssn-platform/actions/runs/48443183186/attempts/1) | 33 m 35 d | 45 m 12 d | 45,0 m | 2 worker, load 20,91 dari 8 CPU. 1.309 lulus, 1 lulus saat ulang, 25 belum jalan. |
| [P38 48449163925](https://github.com/iebtek/ssn-platform/actions/runs/48449163925) | 4 m 43 d | 45 m 16 d | 45,0 m | 2 worker, load 26,18 dari 8 CPU. 1.309 lulus, 1 lulus saat ulang, 11 belum jalan. |
| [P36 48452603687, pembanding selesai](https://github.com/iebtek/ssn-platform/actions/runs/48452603687) | 20 m 09 d | 38 m 31 d | 38,3 m | 2 worker, load 14,39 dari 8 CPU. 1.329 lulus, 103 dilewati. |
| [Main setelah P36 48462243966, percobaan 1](https://github.com/iebtek/ssn-platform/actions/runs/48462243966/attempts/1) | 15 d | 2 m 03 d sampai pembatalan | — | Langkah terputus dan tidak ada ringkasan akhir. |
| [Main setelah P36 48462243966, percobaan 2](https://github.com/iebtek/ssn-platform/actions/runs/48462243966/attempts/2) | — | — | 45,0 m | 1.263 lulus, 1 gagal, 2 lulus saat ulang, 102 dilewati, 64 belum jalan. Batas global tercapai. |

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

### Faktur setelah tinjauan kedua

Migrasi `20261202000900` memang memeriksa harga per baris. Definisi aktif sebelum P39 berasal dari `20261209003200` (BUG-13), yang sudah memakai `InitPlan` untuk total, ringkasan, dan selisih harga. P39 mempertahankan definisi aktif tersebut dan menuliskan cek akses CK sebagai subkueri sekali per kueri, seperti daftar stok dan PO.

Pengukuran sebagai Owner memakai 1.000 Faktur dan baris bahan fiktif pada transaksi lokal yang sama. Tiga definisi view dibaca bergantian, masing-masing lima kali, dengan proyeksi harga dan pengecekan, urutan tanggal/nomor, dan batas 500 baris. Median `EXPLAIN (ANALYZE, BUFFERS, TIMING OFF)` adalah 6.881,733 ms untuk definisi historis lengkap sebelum BUG-13, 14,357 ms untuk definisi aktif sebelum P39, dan 12,923 ms setelah revisi. Selisih dua definisi terakhir berada dalam variasi sampel, sehingga penghematan besar berasal dari BUG-13.

`p39_daftar_akses.test.sql` membandingkan Faktur dengan salinan definisi aktif sebelum P39 untuk semua peran, termasuk urutan dan tipe kolom, total, ringkasan, selisih, serta upaya baca nota aktif. Tes juga memeriksa nama bahan lama tetap muncul, dan total tetap disamarkan saat hanya izin harga yang dimatikan. Total tes kontrak ketiga view kini 75 asersi.

## Pembagian job laptop

Jika laptop terpilih, cabang `codex/*` dan `main` memisahkan Chromium 360/1280 ke `check` dan WebKit 360 ke `browser-webkit-laptop`. Keduanya dapat berjalan saat dua runner tersedia. Masing-masing memakai port Supabase dari runner yang mendapat job. Runner `ci` dan `ci2` sudah digunakan oleh job P37/P38. Setup dan model data tiap job berdiri sendiri. Saat kedua runner sibuk, job berikutnya antre menurut mekanisme GitHub. Kegagalan WebKit laptop membuat run gagal. Konkurensi `main` tetap memakai `run_id` sehingga dorongan baru tidak membatalkan run sebelumnya.

Batas suite per bagian 36 menit, dengan batas job Chromium 55 menit (termasuk SQL, lint, unit, build, alamat kosong, cleanup) dan WebKit 50 menit. WebKit mendapat 14 menit di luar suite untuk instalasi, migrasi, build, tes alamat kosong, laporan, dan cleanup. Worker tetap mengikuti load 1 menit, dengan 2 worker saat load ≥ jumlah CPU, 3 ketika lebih rendah, dan tidak melampaui jumlah CPU. Timeout kasus 120 detik dan retry tetap. Pembagian dan job laporan runner GitHub hosted tetap.

Perluasan ke `main` merespons batas 45 menit di percobaan kedua setelah P36. PM juga mencatat 94 tes belum jalan pada CI P38 [48464261247](https://github.com/iebtek/ssn-platform/actions/runs/48464261247), yang berlangsung 54 menit. Dengan garis waktu lama, WebKit menempati bagian akhir suite. Pemisahan memberi cadangan per job dan peluang tumpang tindih. Durasi penuh serta efek dua job pada laptop yang sama perlu diukur di CI. Pemeriksaan lokal actionlint lulus, bersama 10 tes pembagian profil dan reporter serta 14 tes skrip CI.

Inventaris lokal `playwright test --list` membuktikan gabungan dua job sama persis dengan daftar suite lama. Chromium 360 mencakup 485 kasus, Chromium 1280 mencakup 475, dan WebKit 360 mencakup 472 (total 1.432 dari 119 spec). Tes alamat kosong tetap tiga profil dan dibagi 2 + 1. Tidak ada tes yang dipindah dari tiga profil ke satu profil atau asersi yang dilemahkan. Reporter baru mencatat hingga 20 kasus terlama dan membedakan rentang waktu per profil dari jumlah detik semua percobaan, termasuk retry.

Pemeriksaan `actionlint` 1.7.12 memakai konfigurasi lokal label `ssn`, 10 tes Node, dan 14 tes pemilih cakupan/runner lulus.

Smoke test lokal dengan build statis dan satu worker per giliran menjalankan Acuan, Maintenance, dan alamat Inventori Stok. Lulus 24/24. Reporter mencatat rentang 19,57 detik Chromium 360, 55,74 detik Chromium 1280, dan 58,92 detik WebKit 360. Durasi sampel lokal menggambarkan pemeriksaan perubahan dan reporter, bukan proyeksi waktu seluruh suite. Typecheck, lint, unit, dan build Webpack lulus. Lint mencatat dua peringatan lama di `hrd-review.js`.

## Anggaran Actions

Pembagian menambah satu job self-hosted. Satu run `codex/*` atau `main` bisa memakai kedua runner laptop sekaligus. Saat `CI_LIMPAH=on`, run kedua yang masuk bersamaan bisa diarahkan ke GitHub hosted jika kedua runner sibuk atau ada antrean dan angka billing masih mengizinkan. Jalur GitHub tetap memakai dua profil Chromium, tiga shard WebKit, dan job laporan yang sudah ada. Pemilih P19 memilih laptop ketika API melaporkan ≥1.500 menit.

Billing Desember UTC mencatat **1.515 dari 1.500 menit** sebelum uji P39. Owner mematikan limpahan pada 10 Des sampai awal Januari dan nilai `CI_LIMPAH=off` sudah diverifikasi. Cabang lain kini bisa antre di laptop ketika dua job cabang pertama masih berjalan. Untuk uji penerimaan, jalankan `codex/p39` saat kedua runner tersedia. Catat durasi browser paling lambat dari `check` dan `WebKit (laptop)`, waktu antre masing-masing, serta tabel per profil. Target penerimaan adalah CI hijau pada percobaan pertama dengan langkah browser sekitar di bawah 30 menit.

## Sinkronisasi tes Maintenance di WebKit

Log main 48462243966 percobaan 2 menunjukkan baris laporan baru belum ditemukan saat asersi `Perlu validasi` habis pada 5 detik. CI cabang P36 lulus untuk kasus yang sama. Kode layar membuat dan mengunggah foto, menyimpan laporan, lalu menyegarkan daftar setelah simpan berhasil. Sebelumnya, waktu tunggu asersi mencakup seluruh rangkaian tersebut.

Di WebKit 360 lokal, menahan respons sukses RPC simpan selama 6,5 detik menghasilkan galat yang sama pada asersi lama. Tes kini menunggu tombol siap, respons simpan dan penyegaran daftar, serta pesan berhasil. Asersi `Perlu validasi` pada baris aset tetap memakai batas 5 detik. Kode aplikasi dan batas waktu tes tetap. Log CI tidak menyediakan waktu tiap permintaan, sehingga 6,5 detik adalah kondisi reproduksi lokal.

Pada build statis dan Supabase jalur 1, versi lama gagal 1/1 pada reproduksi lambat dan versi baru lulus 1/1. Kedua kasus spec P36 lulus di Chromium 360, Chromium 1280, dan WebKit 360 (6/6). Alur lapor lulus lagi pada tiga pengulangan WebKit 360. Typecheck, lint, unit, dan build Webpack lulus pada lanjutan ini. Dua peringatan lint lama tetap tercatat.

## Verifikasi akhir sebelum push

Setelah revisi peninjau kedua, database kosong menerapkan 112 migrasi dan seluruh 2.298 asersi SQL dari 58 berkas lulus. `scripts/ck/uji-bersamaan.mjs` lulus pada klon kosong dengan dua Faktur yang mengubah saldo 70 menjadi 75 dan Wallet tiruan yang menangani putus koneksi serta batas retry tanpa pencatatan ganda. Lint, typecheck, unit, build Webpack, dan actionlint 1.7.12 lulus. Stack uji jalur 1 dihentikan. CI penuh cabang setelah perubahan belum dijalankan oleh agent.
