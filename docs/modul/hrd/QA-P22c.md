# QA P22c — Desain bersama kartu ringkasan

| Kriteria | Bukti |
| --- | --- |
| Gradasi 7% dan mode tema | Tes Faktur bertab, Faktur tanpa tab, Data Karyawan, dan kartu keuangan membaca latar hasil render. Panel bertab transparan. Kartu dan tabel dibandingkan pada tema terang dan gelap. |
| Keadaan kosong | PO, Onboarding, Opname, dan kartu keuangan memeriksa angka 0, bilah, atau ketiadaan pesan lama dan panah. PO lama tetap punya tautan Lihat saat jumlah 10 hari terakhir 0. |
| Tabel bersama | Tes mengukur baris 40 px pada 1280 dan bobot 600 pada kolom pertama. Opname tidak punya kolom Aksi. Log Produksi menampilkan produk hari ini dan sisa sebagai dua tabel. |
| Aksi | Tes lama memeriksa Buat faktur, Opname sekarang, Lanjutkan, Packing dari Log hari ini dan sisa, serta navigasi Layar penuh di laptop. Tes HP memeriksa area sentuh kartu. |
| Muat dan persistensi | Tes P13f mengukur pergeseran tabel daftar di bawah kartu ketika data masuk. Tes P13b dan P22 memeriksa pilihan buka/tutup, tab, dan keadaan setelah muat ulang. |

## Tangkapan berdampingan

Aplikasi memakai data uji fiktif. Untuk keadaan yang tidak disediakan sebagai contoh tersendiri, gambar kiri menunjukkan pola terdekat dari halaman contoh. Untuk perbandingan keadaan tertutup, isi di bawah kepala contoh disembunyikan jika hanya versi dibuka yang tersedia. Jatuh tempo dan Dibayar tidak punya keadaan dibuka.

| Kartu | 360 terang | 360 gelap | 1280 terang | 1280 gelap |
| --- | --- | --- | --- | --- |
| Faktur bertab | [Lihat](qa-screenshot/p22c/banding-faktur-360-terang.png) | [Lihat](qa-screenshot/p22c/banding-faktur-360-gelap.png) | [Lihat](qa-screenshot/p22c/banding-faktur-1280-terang.png) | [Lihat](qa-screenshot/p22c/banding-faktur-1280-gelap.png) |
| Faktur tanpa tab | [Lihat](qa-screenshot/p22c/banding-po-360-terang.png) | [Lihat](qa-screenshot/p22c/banding-po-360-gelap.png) | [Lihat](qa-screenshot/p22c/banding-po-1280-terang.png) | [Lihat](qa-screenshot/p22c/banding-po-1280-gelap.png) |
| Data Karyawan | [Lihat](qa-screenshot/p22c/banding-hrd-360-terang.png) | [Lihat](qa-screenshot/p22c/banding-hrd-360-gelap.png) | [Lihat](qa-screenshot/p22c/banding-hrd-1280-terang.png) | [Lihat](qa-screenshot/p22c/banding-hrd-1280-gelap.png) |
| Log Produksi | [Lihat](qa-screenshot/p22c/banding-produksi-360-terang.png) | [Lihat](qa-screenshot/p22c/banding-produksi-360-gelap.png) | [Lihat](qa-screenshot/p22c/banding-produksi-1280-terang.png) | [Lihat](qa-screenshot/p22c/banding-produksi-1280-gelap.png) |
| Stok Opname | [Lihat](qa-screenshot/p22c/banding-opname-360-terang.png) | [Lihat](qa-screenshot/p22c/banding-opname-360-gelap.png) | [Lihat](qa-screenshot/p22c/banding-opname-1280-terang.png) | [Lihat](qa-screenshot/p22c/banding-opname-1280-gelap.png) |
| Pembayaran Supplier | [Lihat](qa-screenshot/p22c/banding-jatuh-tempo-360-terang.png) | [Lihat](qa-screenshot/p22c/banding-jatuh-tempo-360-gelap.png) | [Lihat](qa-screenshot/p22c/banding-jatuh-tempo-1280-terang.png) | [Lihat](qa-screenshot/p22c/banding-jatuh-tempo-1280-gelap.png) |
| Laporan Pembayaran | [Lihat](qa-screenshot/p22c/banding-dibayar-360-terang.png) | [Lihat](qa-screenshot/p22c/banding-dibayar-360-gelap.png) | [Lihat](qa-screenshot/p22c/banding-dibayar-1280-terang.png) | [Lihat](qa-screenshot/p22c/banding-dibayar-1280-gelap.png) |

## Hasil uji lokal

- Typecheck, lint, unit, dan build statis Webpack lulus setelah menggabungkan P21f dari main. P22c tidak menambahkan migrasi.
- Playwright **109 lulus** di Chromium 360, Chromium 1280, dan WebKit 360. Delapan kasus bersyarat adalah pengambilan tangkapan P13 lama atau pemeriksaan khusus ukuran monitor. Tangkapan P22c di atas dijalankan pada kedua lebar.
- Staging, CI, dan perangkat fisik belum diuji.

## Revisi peninjau kedua

- Tabel **Belum dikemas** di laptop menampilkan kembali nomor LP pada kolom **Batch**. Uji P13c memeriksa nomor asli pada barisnya, tinggi baris 40 px, dan label umur kuning berikon jam di HP dan laptop. Tangkapan Log Produksi di atas telah diperbarui.
- Uji Beranda P13a memeriksa ikon lingkaran minus pada status **Belum**. Daftar Opname tetap memakai varian lencananya sendiri.
- Uji P13e mengukur satu sela grid antara kepala dan catatan PO lama di 1280 px. Keadaan ini tetap menampilkan 0 PO dan tautan **Lihat** tanpa panah.

| Keadaan | 360 terang | 360 gelap | 1280 terang | 1280 gelap |
| --- | --- | --- | --- | --- |
| Faktur kosong dengan PO lama | [Lihat](qa-screenshot/p22c/banding-po-lama-kosong-360-terang.png) | [Lihat](qa-screenshot/p22c/banding-po-lama-kosong-360-gelap.png) | [Lihat](qa-screenshot/p22c/banding-po-lama-kosong-1280-terang.png) | [Lihat](qa-screenshot/p22c/banding-po-lama-kosong-1280-gelap.png) |

Typecheck, lint, unit, dan build statis lulus. Playwright mencatat 94 lulus di Chromium 360, Chromium 1280, dan WebKit 360. Delapan tes bersyarat dilewati. Seluruh 27 skenario P13f lulus, termasuk pengukuran posisi saat kerangka muat Opname dan Produksi berganti ke data. Staging dan perangkat fisik belum diuji.
