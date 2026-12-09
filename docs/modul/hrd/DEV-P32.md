# DEV P32 · Revisi uji HRD 9 Des

## 1. Layar baca Panduan

Tangkapan Owner `127.png` menampilkan pola sebelum P30: banner memenuhi area isi, kartu lebih sempit dan menempel di kiri, serta judul tanpa lencana Terbit. Build lokal `origin/main` (1c525e99) menghasilkan susunan yang sama di 1280 px: banner 1.148 px, kartu 768 px. Tangkapan tidak mengidentifikasi commit yang disajikan saat Owner mengambilnya. Susunannya konsisten dengan layar lama.

Build P30 setelah merge menampilkan banner dan kartu tepat di kolom tengah 720 px. Di HP 360, keduanya memakai lebar area isi 328 px, sama seperti lebar lama di HP. Teks bacaan 16 px dengan tinggi baris 28 px. Lencana Terbit, peluru, blok Contoh dan petunjuk konfirmasi membedakan tampilan baru. Susunan P30 lolos pengukuran, sehingga butir ini hanya menambah asersi kesamaan lebar dan posisi.

Pengimpor menentukan judul dari gaya Heading dokumen sumber. Teks yang hanya ditebalkan tidak menjadi blok judul dan tidak otomatis tampil 20 px. Mengubah gaya judul di Google Docs lalu menyinkronkan ulang akan menghasilkan blok judul yang sesuai.

## 2. Enam daftar HRD

Enam daftar memakai TabelCK seperti Purchase Order. Kolom pertama dan Aksi tetap terlihat saat digeser, Status tampil kedua, dan kolom lain tetap tersedia di HP. Data Karyawan memakai Nama sebagai identitas beku dengan ID di kolom ketiga. Pengumuman untuk akun yang bukan penerima menampilkan Terkirim. Status baca dan konfirmasi tetap hanya berlaku bagi penerima. Pencarian memberi petunjuk pada keenam layar. Pembungkus kartu daftar HRD dan CSS-nya dihapus setelah pencarian referensi.

Pada baris kuning, TabelCK mencampur warna peringatan dengan warna latar untuk kedua sel beku. Acuan diperbarui di halaman Tabel pada hub. Tabel isian formulir tetap memakai KartuBarangHP.

## 3. Status per kategori

Kelola kategori membaca `hasil_sinkron` dan `sync_pada` dari baris yang sama. Status sinkron berisi lencana dan keterangan satu baris. Galat memakai Tooltip merah bersama. Ketuk di HP, sorot dengan kursor, atau fokus dengan papan ketik untuk membaca selengkapnya. Kolom Sinkron terakhir dapat disembunyikan. Tanggal berasal dari sinkron terakhir yang tersimpan. Kategori aktif dengan link baru tetap menampilkan Belum sinkron sampai ada hasil, sedangkan kategori tanpa sumber menampilkan Belum diisi.

## 4. Popup Hasil sinkron

Dialog mengikuti mockup B. Lencana menampilkan jumlah kategori berhasil, gagal, dan belum diisi bila masing-masing ada. Total dokumen dan file dilewati menjadi satu baris. Blok kuning hanya memuat nama kategori yang gagal. Lihat status per kategori membawa pengguna langsung ke tabel kategori dan menutup popup. Indikator selama proses dan satu tombol Tutup tetap tersedia.

## 5. BUG-15 · Unduh gambar

Lihat [DEV BUG-15](DEV-BUG15.md). Respons gambar yang gagal tetap di daftar galat dan tidak menggagalkan dokumen lain yang konversinya berhasil dalam kategori yang sama.

## 6. Cek harga Faktur

Kotak selisih Total nota dan Total bayar mengikuti acuan Finance: latar peringatan, warna teks peringatan, ikon tetap, dan hanya kedua nominal yang tebal. Syarat kemunculan dan hitungan tetap memakai alur Cek harga semula.

## Peninjauan kedua

Peninjau memeriksa diff dan menemukan rekonsiliasi hasil parsial perlu melihat semua ID dari Drive. Perbaikan mempertahankan dokumen yang gagal dikonversi sekaligus menandai file yang benar-benar hilang. Karakter kontrol kini ditolak sebelum memeriksa pengalihan. Judul panjang pada enam daftar dapat diketuk untuk membuka tooltip yang sama. Rincian lengkap beberapa dokumen gagal tersedia di respons Edge. Kelola kategori tetap memakai batas pesan tersimpan 240 karakter, sedangkan popup hanya menampilkan nama kategori.
