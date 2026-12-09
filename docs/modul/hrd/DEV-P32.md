# DEV P32 · Revisi uji HRD 9 Des

## 1. Layar baca Panduan

Tangkapan Owner `127.png` menampilkan pola sebelum P30: banner memenuhi area isi, kartu lebih sempit dan menempel di kiri, serta judul tanpa lencana Terbit. Build lokal `origin/main` (1c525e99) menghasilkan susunan yang sama di 1280 px: banner 1.148 px, kartu 768 px. Tangkapan tidak mengidentifikasi commit yang disajikan saat Owner mengambilnya. Susunannya konsisten dengan layar lama.

Build P30 setelah merge menampilkan banner dan kartu tepat di kolom tengah 720 px. Di HP 360, keduanya memakai lebar area isi 328 px, sama seperti lebar lama di HP. Teks bacaan 16 px dengan tinggi baris 28 px. Lencana Terbit, peluru, blok Contoh dan petunjuk konfirmasi membedakan tampilan baru. Susunan P30 lolos pengukuran, sehingga butir ini hanya menambah asersi kesamaan lebar dan posisi.

Pengimpor menentukan judul dari gaya Heading dokumen sumber. Teks yang hanya ditebalkan tidak menjadi blok judul dan tidak otomatis tampil 20 px. Mengubah gaya judul di Google Docs lalu menyinkronkan ulang akan menghasilkan blok judul yang sesuai.

## 2. Enam daftar HRD

Enam daftar memakai TabelCK seperti Purchase Order. Kolom pertama dan Aksi tetap terlihat saat digeser, Status tampil kedua, dan kolom lain tetap tersedia di HP. Data Karyawan memakai Nama sebagai identitas beku dengan ID di kolom ketiga. Pengumuman untuk akun yang bukan penerima menampilkan Terkirim. Status baca dan konfirmasi tetap hanya berlaku bagi penerima. Pencarian memberi petunjuk pada keenam layar. Pembungkus kartu daftar HRD dan CSS-nya dihapus setelah pencarian referensi.

Pada baris kuning, TabelCK mencampur warna peringatan dengan warna latar untuk kedua sel beku. Acuan diperbarui di halaman Tabel pada hub. Tabel isian formulir tetap memakai KartuBarangHP.
