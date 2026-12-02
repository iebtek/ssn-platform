# QA P12h — Tombol aksi Central Kitchen

Typecheck, lint, unit, dan build statis jalur 1 lulus. Matriks P12h dan P12f lulus 21/21 di Chromium 360, Chromium 1280, dan WebKit 360. Pengujian akhir Batal edit PO dan alur Penjualan P8c lulus 6/6 di tiga proyek. Cek posisi Draf P8c sekarang mengukur tombol di baris terakhir dan selebar bilah di HP, serta tetap mengukur posisi kanan di laptop.

Regresi terpilih P4, P8b terang, P8h1, dan P9t lulus di Chromium 360. Skenario unduhan Nota dan PO P8g3 lulus di ketiga proyek.

| Kriteria | Bukti |
| --- | --- |
| Peta ikon, gaya berbahaya dan satu bilah detail | Tes penjaga statis di `tests/p12h-tombol-aksi.spec.ts`. |
| Urutan, ikon, ukuran HP, Void tunggal di kiri, serta variasi hak/status | Cek browser P12h untuk Penjualan, PO, Faktur, Opname, Terbuang, Log, Rencana, Acuan Produksi/Packing, dan data induk. Cek ikon dan label WA di menu PO dan Penjualan. |
| Cetak Nota A4 dan Surat Jalan tetap berjalan | `tests/p12f-surat-jalan.spec.ts` memeriksa PDF, ukuran, logo Nota dan kesamaan isi Surat Jalan. |
| Dialog Kirim ke WA tetap berfungsi | P12h membuka dialog dari daftar dan detail. P8g3 memeriksa unduhan Nota/PO dan pesan WA dari detail. |
| Tangkapan berdampingan dengan papan owner | [360 px](qa-screenshot/p12h/banding-360.png) dan [1280 px](qa-screenshot/p12h/banding-1280.png). |

Cetak fisik, pemilihan aplikasi WhatsApp/printer di HP asli, dan tampilan Staging belum diuji dalam putaran ini.

## Tambahan angka bilah

Typecheck, lint, unit, dan build lulus. Tes P12h memeriksa bahwa ringkasan bilah memakai `AngkaBilah`, mengukur label 14/16 px dan nilai 20/24 px, serta membandingkan ukuran Total Penjualan langsung dengan PO di Chromium 1280. Regresi P8b memeriksa angka bilah di lebar 820 px dan perpindahan ringkasan ke kartu samping pada desktop. Regresi P3a memastikan harga Contoh Komponen tetap tersembunyi bila akses ditolak.

Seluruh 21 skenario P12h lulus di Chromium 360/1280 dan WebKit 360. Kedua regresi P8b dan P3a lulus di Chromium 1280. Tangkapan pembanding 360 dan 1280 di atas sudah diperbarui.

## Regresi ikon Acuan dari CI 46860045942

P8a kini memeriksa tepat satu ikon yang sesuai pada Hapus, Cetak kartu resep, Simpan Draf, Aktifkan, dan Cetak pada pratinjau. Cek urutan tombol serta gaya merah lembut Hapus tetap ada. P8a dan P12h lulus 48/48 di Chromium 360/1280 dan WebKit 360.

## Label Cetak Acuan Produksi

Sesuai keputusan owner 2 B, bilah Acuan Produksi memakai label **Cetak** di HP dan laptop, dengan ikon printer. Pratinjau masih berjudul **Kartu Resep**. Tangkapan bilah Acuan Produksi pada kedua pembanding di atas sudah diperbarui.

Typecheck, lint, unit, dan build lulus. P8a dan P12h lulus 48/48 di Chromium 360/1280 dan WebKit 360. Dua skenario cetak Acuan yang memakai label baru di P10h dan P8h1 juga lulus di Chromium 360.
