# DEV P76 · Revisi hasil uji Jadwal

## 1 · Analisa kosong

Pakai slot aksi kartu ringkasan. Tautan Buka Omzet Majoo mengikuti izin pengelola yang sama dengan pembaca Pengaturan jadwal. Halaman tujuan membuka tab Omzet Majoo dari query, mengikuti pola Dokumen yang membaca tab dari URL.

## 2 · Pagination dialog Jadwal

Playwright Chromium 360 mengulang temuan dengan 32 calon aktif. Setelah membuka pilihan 50, tombol Batal pada dialog Radix menerima klik di posisi yang sama. Select Base UI membuka daftar di luar lapisan dialog Radix, sehingga pilihan tidak diterapkan. Perhitungan ukuran halaman sudah benar.

Tambah orang dan snapshot Riwayat versi memakai dialog Base UI, mengikuti pola Data Karyawan dan pemilih kalender. Di kedua dialog, 25 baris menjadi 32 dan navigasi berganti dari 1 dari 2 ke 1 dari 1. Pratinjau Pakai pola contoh berisi paling banyak sembilan baris, sehingga tidak punya pemilih ukuran halaman.

## 3 · Outlet asal

Kolom di Tambah orang dan Info pada tabel Jadwal memakai format kode-nama seperti Data Karyawan. Bila nama Outlet lama tidak ada pada daftar yang dimuat, tampilkan kodenya.

## 4 · Bilah simpan

Jadwal mengaktifkan pilihan sejajar bawah pada BilahAksi. Perataan dasar mengikuti isian Jumlah dan Satuan di formulir CK. Di HP tombol tetap di bawah isian sesuai pola BilahAksi.

## 5 · Tanggal berlaku

Hanya Jadwal mengisi `min` pada pemilih tanggal. Pilihan tanggal sebelum hari ini WIB dinonaktifkan sejak kalender dibuka. RPC simpan sudah menolak tanggal lampau dan tes SQL P49 membuktikannya.

## 6 · Mengganti tanggal draf

Ganti tanggal pada Outlet yang sama memperbarui data acuan dan batas versi. Isian Alasan serta roster yang sudah diubah dipertahankan, dan status anggota mengikuti tanggal baru. Draf yang diubah tetap memakai nomor revisi awal agar versi simpanan pengguna lain tidak tertimpa. Data yang belum diubah mengikuti versi efektif tanggal baru. Dialog Buang perubahan tetap dipakai ketika pindah Outlet atau memilih Batal.
