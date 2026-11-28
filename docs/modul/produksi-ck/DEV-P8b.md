# DEV P8b · Rencana dan Log Produksi

- Kedua rute berada di bawah grup Produksi. Bentuk rute statis menang atas halaman “Segera hadir”. Pengaman workspace memakai peran yang sudah ada. Inventory mengisi Rencana dan Log bersama Owner dan Manager sesuai keputusan 160.
- `log-produksi/contoh.ts` menyimpan fixture yang dipakai oleh kedua layar P8b. Keadaan di memori bertahan selama navigasi dalam aplikasi. Muat ulang mengembalikan fixture. Login uji memakai layanan lokal, sedangkan Rencana dan Log membaca serta menulis data di memori.
- Setiap baris Rencana memiliki ID dan satu Log olah. Draf dapat dilanjutkan dan tidak mengunci Rencana. Log final mengunci batch, PIC, dan prioritas barisnya. Ubah Log tersimpan memakai ID yang sama dan menghitung ulang pratinjau. Lanjutan membuat baris packing baru yang menunjuk Log olah. Konfirmasi Rencana dan transaksi menggunakan komponen yang sudah dipakai Fase 1.
- Baseline memakai median hasil per batch dari maksimal lima log historis yang lolos QC dan sesuai resep, minimal tiga. Cadangannya Real awal, lalu Standar. Selisih Standar dan Waste dihitung terpisah. Hasil real yang dimasukkan diperlakukan sebagai total log untuk dibandingkan terhadap standar per batch × jumlah batch.
- Pratinjau bahan memakai BOM × batch. Wonton mengambil Adonan Wonton sebagai stok sub-resep. Kekurangan saldo contoh ditampilkan bersama jumlah tersedia, diminta, dan saldo sesudah. Jumlah yang gagal QC tampil sebagai pratinjau Stok Terbuang.

## Pertanyaan untuk PM

1. Untuk Log lintas hari dengan packing bertahap, apakah jumlah yang gagal QC perlu mengurangi angka “Total packing” di layar, atau ditampilkan terpisah? Prototipe menampilkan total hasil packing dan jumlah gagal sebagai angka berbeda.
2. Untuk integrasi nanti, apakah PIC pada tiap baris dipilih dari daftar anggota tim atau tetap pilihan peran? Prototipe menampilkan Inventory, Manager, dan Owner sebagai pilihan PIC bernama peran. Pencatat tetap pengguna login.
3. Apakah koreksi dan Void Log final perlu titik aksi tersendiri di Daftar Log? P8b memakai alur Ubah Log tersimpan dari kartu, dengan ID yang sama. Retensi transaksi, buku stok, koreksi dan dokumen otomatis masuk pekerjaan integrasi.
