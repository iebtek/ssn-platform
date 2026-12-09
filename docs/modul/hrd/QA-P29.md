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
