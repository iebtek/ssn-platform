# QA P29 · Dokumen HRD

| Kriteria | Bukti |
|---|---|
| Berlaku untuk, sakelar, hasil Uji link | Playwright P24/P29 memeriksa pilihan tunggal, pengaturan yang dikirim, dan hasil berhasil/gagal tepat di dialog. |
| Nonaktifkan | Playwright memeriksa kategori dan jumlah dokumen di konfirmasi, tombol sumber Template SPK mati, serta dialog terpisah saat server menolak. SQL P24/P29 menguji proteksi, pergantian, dan arsip. |
| Dokumen langsung tersedia | SQL P24/P29 memeriksa sasaran, aturan kategori dan versi terbit. Playwright membuka dokumen baru dengan status Tampil, aturan kategori terisi, serta menyimpan pengecualian. |
| Sinkron hanya di Sumber dokumen | Playwright P24/P29 memeriksa tombol tunggal, hasil sinkron, dan tidak adanya tombol di Dokumen. |
| Aksi tabel dan daftar | Playwright memakai ikon Ubah/Nonaktifkan/Atur/Lihat, membuka pratinjau, dan memeriksa daftar singkat tanpa pagination. Posisi judul, cari, serta tabel Sumber dokumen diperiksa terhadap Supplier. |
| Kop dan versi SPK | Playwright memeriksa logo Seblak Ngambek, keterangan HRD, garis merah, dan lembar cetak. SQL P15b menguji nomor hasil tanda tangan. SQL P29 memeriksa penyimpanan riwayat dan pembacaan versi tertinggi. |
| Design system | Kartu Saklar & dialog dokumen di hub menunjuk ke bagian 6 mockup. |

## Pemeriksaan lokal

- Typecheck, lint, tes paket, dan build lulus. Tes paket mencakup 658 pemeriksaan lulus dan 4 dilewati oleh konfigurasi yang sudah ada.
- Playwright: Chromium 360 dan 1280 masing-masing 4/4. WebKit 360 lulus 3/4 pada putaran akhir, lalu 1/1 pada ulangan tes Manager. Pada percobaan sebelumnya sesi WebKit masih dimuat saat pemeriksaan judul habis waktu.
- Percobaan SQL awal memakai snapshot jalur 2 yang berisi data uji terdahulu. Data itu menambah hitungan Panduan dan lokasi kerja serta menyebabkan bentrok tanggal rencana produksi. Verifikasi diulang memakai database sementara yang bersih pada port jalur 2. Uji migrasi dengan satu dokumen menunggu membuktikan sasaran, langkah onboarding, dan versi tampil mengikuti bawaan.
- Putaran SQL bersih pertama menemukan penggantian sumber SPK melanggar pasangan versi tampil dan versi konfirmasi. Perbaikan mempertahankan kedua versi saat menyembunyikan dokumen lama. Putaran akhir lulus 2.011 pemeriksaan SQL dalam 49 berkas.

## Tangkapan banding

| Layar | HP 360 | Laptop 1280 |
|---|---|---|
| Sumber dokumen · hasil gagal | [360](qa-screenshot/p29/banding-sumber-uji-gagal-360.png) | [1280](qa-screenshot/p29/banding-sumber-uji-gagal-1280.png) |
| Hasil Uji link berhasil | [360](qa-screenshot/p29/uji-link-berhasil-360.png) | [1280](qa-screenshot/p29/uji-link-berhasil-1280.png) |
| Atur dokumen | [360](qa-screenshot/p29/banding-atur-dokumen-360.png) | [1280](qa-screenshot/p29/banding-atur-dokumen-1280.png) |
| Kop SPK | [360](qa-screenshot/p29/banding-kop-spk-360.png) | [1280](qa-screenshot/p29/banding-kop-spk-1280.png) |

Google Drive sungguhan, Safari di iPhone fisik, dan hasil cetak printer belum diuji. Data bukti fiktif. PM menjalankan CI.

## Uji ulang CI 48243048627

P15b, P24, dan P29 lulus 18/18 dengan Edge lokal jalur 2, masing-masing 6 kasus di Chromium 360, Chromium 1280, dan WebKit 360. Uji P15b tetap melakukan sinkron, konfirmasi awal dan ulang, tanda tangan SPK, serta aksi HRD untuk mencentang dan membatalkan. Run CI setelah push dijalankan pemantau.

Empat kasus CK yang gagal di CI (P14t, P14x, P7k, P8c) gagal lagi pada Chromium 1280 dan WebKit 360 (0/8). Semua tangkapan galat menunjukkan “Memuat dokumen…”. P14x dan P7k juga gagal pada build bebas perubahan P29 dari `origin/main` `12a5bab5`, dengan database jalur 2 yang sama. Pada sampel P14x dari main, header dan baris PO sudah menerima HTTP 200 dalam satu detik, tetapi pemuatan detail menunggu pembacaan katalog satuan. Halaman pertama katalog baru merespons sekitar detik keempat dari awal navigasi, lalu halaman berikutnya mulai diminta ketika batas asersi mendekat. Gerbang dan batas waktu tes di repo tidak diubah.

## Pemeriksaan CI 48251761767

Percobaan 1 di `dd2fc09c` mencatat 1.204 lulus, 98 dilewati, tujuh lulus setelah ulang, dan 15 tetap gagal. P15b pada WebKit lulus pada percobaan pertama (31,9 detik). Ringkasan akhir tidak mencatat kegagalan HRD di profil mana pun. Seluruh kegagalan dan percobaan ulang berasal dari CK di WebKit.

P14x, P14t, P7k, dan P8c mengulang pola pemuatan detail yang dicatat di run sebelumnya. P12d juga mencapai batas waktu saat menunggu hasil impor atau tombol Import resep. Log belum membuktikan seluruh kasus CK punya penyebab yang sama. Batas perbaikan P29 tetap pada dokumen HRD dan salinan SPK.

Ulang WebKit di jalur 2: P15b/P24/P29 lulus 6/6 dengan Edge lokal dan build lulus. P14x/P7k gagal 2/2 dengan “Memuat dokumen…”. Pada P14x, PO sempat siap, lalu Faktur masih memuat ketika tes mencari Cetak.

Pengukuran SQL baca-saja sebagai Owner uji pada data jalur 2 membandingkan permintaan 500 satuan dengan urutan yang sama. Dengan `harga_beli` waktu eksekusi 1.566 ms, tanpa kolom tersebut 3 ms. Rencana eksekusi memproses 1.462 satuan sebelum membatasi hasil menjadi 500. View `public.ck_bahan_satuan` menjalankan `boleh_lihat_harga()` pada tiap baris saat harga diminta, sedangkan izin masuk CK sudah dievaluasi sekali. `satuanCK` mengambil halaman secara berurutan dan detail menunggu katalog. Ini menjelaskan hambatan yang terukur pada sampel PO/Faktur, tanpa menyimpulkan penyebab kasus CK lain yang belum diukur.
