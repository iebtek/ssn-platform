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
