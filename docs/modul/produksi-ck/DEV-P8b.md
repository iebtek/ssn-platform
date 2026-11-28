# DEV P8b · Rencana dan Log Produksi

- Kedua rute berada di bawah grup Produksi. Bentuk rute statis menang atas halaman “Segera hadir”. Pengaman workspace memakai peran yang sudah ada. Inventory mengisi Rencana dan Log bersama Owner dan Manager sesuai keputusan 160.
- `log-produksi/contoh.ts` menyimpan fixture yang dipakai oleh kedua layar P8b. Keadaan di memori bertahan selama navigasi dalam aplikasi. Muat ulang mengembalikan fixture. Login uji memakai layanan lokal, sedangkan Rencana dan Log membaca serta menulis data di memori.
- Setiap baris Rencana memiliki ID dan satu Log olah. Draf dapat dilanjutkan dan tidak mengunci Rencana. Log final mengunci batch, PIC, dan prioritas barisnya. Ubah Log tersimpan memakai ID yang sama dan menghitung ulang pratinjau. Lanjutan membuat baris packing baru yang menunjuk Log olah. Konfirmasi Rencana dan transaksi menggunakan komponen yang sudah dipakai Fase 1.
- Baseline memakai median hasil per batch dari maksimal lima log historis yang lolos QC dan sesuai resep, minimal tiga. Cadangannya Real awal, lalu Standar. Selisih Standar dan Waste dihitung terpisah. Hasil real yang dimasukkan diperlakukan sebagai total log untuk dibandingkan terhadap standar per batch × jumlah batch.
- Pratinjau bahan memakai BOM × batch. Wonton mengambil Adonan Wonton sebagai stok sub-resep. Kekurangan saldo contoh ditampilkan bersama jumlah tersedia, diminta, dan saldo sesudah. Jumlah yang gagal QC tampil sebagai pratinjau Stok Terbuang.

## Keputusan PM

- Jumlah gagal QC tampil terpisah dari total packing.
- PIC pada Rencana Produksi berupa teks bebas hingga 40 karakter dengan penghitung, sesuai PRD 161. Draf boleh tanpa PIC. Rencana aktif memerlukan PIC. Pencatat Log tetap pengguna login.
- Void dan koreksi Log diputuskan saat integrasi.
