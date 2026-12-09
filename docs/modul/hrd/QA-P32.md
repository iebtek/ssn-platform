# QA P32 · Revisi uji HRD 9 Des

## 1. Layar baca Panduan

Lulus di Chromium 360 dan 1280 dengan dokumen contoh yang sama pada dua build. Tes memeriksa tepi kiri dan lebar banner, kartu, dan kolom, posisi kolom di tengah, ukuran teks 16/28 px, judul Heading 20 px, serta konfirmasi setelah gulir. Tangkapan Owner menjadi acuan susunan awal. Build asal tangkapan itu belum bisa diidentifikasi dari gambar saja.

- [Banding sebelum dan sesudah · 360 px](qa-screenshot/p32/banding-baca-360.png)
- [Banding sebelum dan sesudah · 1280 px](qa-screenshot/p32/banding-baca-1280.png)

## 2. Enam daftar di HP dan laptop

20 tes Chromium lulus pada putaran butir 2, termasuk P30. Pemeriksaan mencakup urutan kolom, semua kolom tersedia, petunjuk cari, pagination tersembunyi untuk data pendek, halaman tidak melebar, serta kedua tepi tabel tetap pada tempatnya selama digeser. Baris pengajuan Data Karyawan memeriksa latar sel beku opak. Di 1280 px seluruh kolom muat dengan data contoh, sehingga bukti geser diambil pada 360 px.

## 3. Status per kategori

Lulus di Chromium 360, Chromium 1280 dan WebKit 360. Kategori contoh Tersinkron, Gagal dan Belum diisi menampilkan hasil masing-masing. Tes memeriksa elipsis terpakai (teks lebih lebar dari sel), isi tooltip utuh, ikon gagal, sorot opak, dan pengaturan kolom Sinkron terakhir.

## 4. Popup Hasil sinkron

P24 dan P30 lulus di Chromium 360 dan 1280 untuk hasil campuran dan semua berhasil. Tes melihat lencana, jumlah dokumen dan dilewati, satu tombol Tutup, dan tautan yang membuka kategori tepat dengan galat tetap pada barisnya.

## 5. BUG-15 · Unduh gambar

Tes unit memakai respons tiruan. Lihat [QA BUG-15](QA-BUG15.md). Unduhan gambar nyata dan pemasangan Edge Function di Staging baru dapat dikonfirmasi setelah cabang digabung ke main.

## 6. Cek harga Faktur

Tiga profil lulus untuk skenario tanda nota dan barang luar PO, termasuk cek warna latar token peringatan, dua nominal dalam teks tebal, label normal, ikon, dan hitungan sesudah perubahan harga.

## Bukti layar aplikasi

| Daftar | HP 360 awal | HP 360 digeser | Laptop 1280 |
| --- | --- | --- | --- |
| Broadcast | [Awal](qa-screenshot/p32/broadcast-360-awal.png) | [Digeser](qa-screenshot/p32/broadcast-360-geser.png) | [Laptop](qa-screenshot/p32/broadcast-1280-awal.png) |
| Dokumen | [Awal](qa-screenshot/p32/dokumen-360-awal.png) | [Digeser](qa-screenshot/p32/dokumen-360-geser.png) | [Laptop](qa-screenshot/p32/dokumen-1280-awal.png) |
| Kelola kategori | [Awal](qa-screenshot/p32/kategori-360-awal.png) | [Digeser](qa-screenshot/p32/kategori-360-geser.png) | [Laptop](qa-screenshot/p32/kategori-1280-awal.png) |
| Data Karyawan | [Awal](qa-screenshot/p32/data-karyawan-360-awal.png) | [Digeser](qa-screenshot/p32/data-karyawan-360-geser.png) | [Laptop](qa-screenshot/p32/data-karyawan-1280-awal.png) |
| Panduan Outlet | [Awal](qa-screenshot/p32/panduan-360-awal.png) | [Digeser](qa-screenshot/p32/panduan-360-geser.png) | [Laptop](qa-screenshot/p32/panduan-1280-awal.png) |
| Pengumuman Outlet | [Awal](qa-screenshot/p32/pengumuman-360-awal.png) | [Digeser](qa-screenshot/p32/pengumuman-360-geser.png) | [Laptop](qa-screenshot/p32/pengumuman-1280-awal.png) |

- Tooltip galat kategori [HP](qa-screenshot/p32/kategori-360-tooltip.png) dan [laptop](qa-screenshot/p32/kategori-1280-tooltip.png).
- Hasil sinkron campuran [HP](qa-screenshot/p32/hasil-sinkron-360.png) dan [laptop](qa-screenshot/p32/hasil-sinkron-1280.png).
- Cek harga [HP](qa-screenshot/p32/cek-harga-360.png) dan [laptop](qa-screenshot/p32/cek-harga-1280.png).

Seluruh contoh memakai data fiktif. Komponen tabel asli memakai lebar isi, sehingga nama panjang di HP menyisakan lebih sedikit ruang untuk Status daripada beberapa baris mockup. Ketuk judul panjang untuk melihat teks utuh. Di laptop semua kolom contoh muat dalam satu tampilan, sehingga tidak ada keadaan geser terpisah.

## Batas uji

Tangkapan memakai browser lokal, termasuk WebKit untuk tes. HP asli, login Google, dan sinkron Google nyata belum diuji. Sinkron parsial memakai panggilan RPC terpisah. Putus sambungan antar-panggilan belum diuji. Uji SOP Outlet di Staging menunggu pemasangan Edge Function melalui main.

## Putaran akhir lokal

Typecheck, lint, unit, dan build lulus. Playwright lulus 78/78 di Chromium 360/1280 dan WebKit 360, satu worker. Cakupannya P32, P30, P29, P24, P21b, P15b, dan P14z2. Tes P15b memakai Edge dengan mode contoh. Asersi lama yang melarang gulir tabel Panduan diganti dengan cek gulir hanya pada wadah tabel dan lebar halaman tetap 360 px. Tes Google tiruan lulus 13/13 dan tes SQL parsial lulus 4/4. Peninjau kedua memeriksa ulang perbaikan tanpa menemukan penghalang baru.
