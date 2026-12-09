# DEV P30 · Dokumen satu menu dan Panduan

- **Komunikasi** memuat Broadcast dan Dokumen. **Kelola kategori** membuka `/head-office/dokumen/?kelola=kategori` dalam menu yang sama. Alamat lama dialihkan dengan pola `/head-office/pengguna/`; pemeriksaan aksesnya memakai hak menu Dokumen untuk Owner, HRD, dan Manager. Kartu Onboarding mengarah langsung ke tujuan baru.
- Dokumen dan Kelola kategori memakai `TabelCK` seperti Supplier, termasuk gulir internal pada HP, cari/Kolom dan pagination bersyarat. Dokumen menampilkan waktu diperbarui secara terpisah. Kategori memakai `KembaliInduk`, satu ikon Ubah per baris dan dialog kategori dari P29. Nonaktifkan tetap ada di dialog Ubah dan tetap terkunci untuk Template SPK.
- **Sinkron sekarang** memakai tombol utama dan ikon RefreshCw seperti pada mockup serta pemicu hasil sinkron P29. Hasil tetap ditampilkan lewat `DialogHasilSinkronDokumen`. Daftar Dokumen dan peringatan onboarding disegarkan saat sinkron selesai. Jumlah dokumen dan file dilewati tetap tersedia pada status kategori.
- Panduan memakai `KembaliInduk` di sisi kiri area kerja, kolom baca 720 px maksimum, banner peringatan seperti Cek harga Faktur, serta `BilahAksi` seperti layar konfirmasi. Gaya baca hanya berlaku di Panduan. Paragraf yang diawali “Contoh:” ditampilkan sebagai blok lembut. Kalimat biasa berawalan “Contoh penerapan” tetap utuh. Konfirmasi memakai aturan akhir gulir yang sama, dan tombol hilang setelah RPC berhasil sekalipun daftar sedang disegarkan. Cap waktu berasal dari server.
- Hub design system mencatat layar baca baru dan letak pengelolaan dokumen. Rute RPC, hak akses database, sinkron terjadwal, format dokumen sumber, dan alur SPK tidak perlu berubah.


## Alasan susunan tabel

- **Dokumen** memakai kolom **Diperbarui** tersendiri karena mockup bagian 2 menampilkannya di laptop dan HP. **Berlaku untuk** serta **Onboarding** tampil di laptop. Pada 360 px, keduanya dilipat untuk mendahulukan judul, kategori, wajib baca, tanggal, dan aksi seperti mockup. Label **Judul** dan kolom **Status** dipertahankan dari P29. Status perubahan dokumen tetap bisa diperiksa di HP; Onboarding tersedia di laptop.
- **Kelola kategori** mempertahankan enam kolom data P29. Mockup bagian 3 menampilkan keenamnya dengan gulir mendatar di dalam tabel pada HP. P30 memakai tabel CK yang sama, menggantikan tampilan kartu HP, sehingga bagian lain halaman tetap selebar layar. Aksi Ubah membuka dialog P29 yang juga memuat Nonaktifkan.
- Perbandingan memakai Cari/Kolom dan kerangka aplikasi yang mengikuti standar CK. [Dokumen HP 360](qa-screenshot/p30/dokumen-360.png) · [Kelola kategori HP 360](qa-screenshot/p30/kategori-360.png)

## Bilah Panduan pada dokumen pendek

Halaman baca memakai `formHalaman` dari form CK agar tinggi area mengikuti workspace dan padding bawah diimbangi. Kolom baca di dalamnya ikut mengisi tinggi sisa. `BilahAksi` lalu menempel di dasar area, dengan lebar kolom baca tetap maksimum 720 px. Tes penjaga P14z tetap memakai toleransi 1 px.
