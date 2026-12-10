# DEV P37 · Pengajuan M2

- Aturan domain mencakup hari kalender, kuota sakit, H+1, H-3, jam masuk/pulang, tenggat banding, serta batas pengaju kompensasi.
- Migrasi `20261210002400_hrd_pengajuan_m2.sql` menambah tabel pengajuan M2, bukti, kompensasi, riwayat dan pengaturan. Data Karyawan tetap memakai tabelnya sendiri. RPC memakai identitas sesi dan waktu server. Kunci transaksi menjaga kuota per karyawan dan menolak kompensasi ganda per orang/tanggal. Nomor memakai penghitung terpisah per jenis dan tanggal WIB.
- Satu pengajuan izin mencakup maksimal 31 hari kalender termasuk tanggal awal dan akhir. Server memeriksa batas sebelum membuat baris.
- Bukti kesehatan memakai bucket privat. Pengaju, HRD, dan Owner dapat membuka tautan bertanda waktu. Manager dapat memverifikasi berdasarkan data teks. Bukti transfer dapat dibaca Finance, HRD, Owner, dan pengaju.
- Keputusan Owner 10 Des sudah diterapkan. Manager boleh Setujui/Tolak pengajuan. Nilai awal kompensasi Rp40.000 dan dapat diubah di pengaturan.
- Kebijakan `storage.objects` untuk bukti P37 memakai awalan `hrd_`. `uji-bersamaan.mjs` menyaring kebijakan aplikasi itu dari salinan skema awal, lalu membuatnya kembali lewat migrasi setelah fungsi `hrd_m2_boleh_foto(text, boolean)` tersedia. Nama lama tanpa awalan membuat CI `48421327264` gagal saat mengimpor salinan skema.
- M4/M5 dapat membaca hasil dari tabel pengajuan dan kompensasi setelah kontrak konsumennya disepakati. Retensi tiga bulan dihitung setelah M5 menyediakan penutupan periode.

## Perlu keputusan Owner

- Tenggat Banding menunggu jadwal periode, jadi kosong sebagai nilai awal.
- Selama data hadir M4 belum tersedia, pengaju menjadi penerima default. Owner/HRD bisa memilih pengganti dari outlet yang sama sebelum setuju.

## Wallet outlet

Migrasi `20261210002500_hrd_wallet_kompensasi.sql` berjalan setelah migrasi Pengajuan M2. P41 mengurutkan ulang kedua migrasi setelah P36 agar bisa diterapkan di Staging.

Pengaturan Wallet memakai pemetaan 01–05. Aktifkan satu akun berbeda untuk masing-masing outlet. RPC pengaturan menyimpan pemetaan dan pengaturan supplier dalam transaksi yang sama. Opsi akun outlet dikecualikan dari Bayar supplier. Kompensasi masuk antrean setelah bukti TF dan perubahan status tersimpan.

Pekerja memakai kunci, batas permintaan, dan koneksi Wallet Finance yang sudah ada. Pengeluaran kompensasi memakai kategori induk Beban Karyawan dari daftar kategori. Setelah timeout atau klaim kedaluwarsa, pekerja mencocokkan akun, jumlah, waktu, dan nomor pengajuan. Satu hasil cocok diakui sebagai catatan yang sudah tersimpan. Hasil kosong dari seluruh halaman yang berhasil dibaca mengizinkan POST selama masih ada jatah, seperti supplier (`upaya < 4`). Pencocokan gagal, ambigu, atau masih sinkron menghentikan POST. Coba lagi mengembalikan jatah dan mempertahankan akun pada kiriman tak pasti. [Dokumentasi API Wallet](https://rest.budgetbakers.com/wallet/reference)

OpenAPI Wallet v2.1.1 mendefinisikan `parentId` sebagai ID induk yang hanya dikirim untuk kategori kustom. Pada `GET /v1/api/categories`, `customCategory: false` menandai kategori sistem dan `true` menandai subkategori kustom. Pemilih memeriksa kategori aktif bernama Beban Karyawan. Respons tanpa `parentId` hanya diterima bila `customCategory` tegas bernilai `false`. Kandidat tanpa informasi hierarki menghasilkan pesan galat di detail Kompensasi. Kontrak diuji lewat respons tiruan. [OpenAPI Wallet, skema Category](https://rest.budgetbakers.com/wallet/openapi)

## Integrasi P35

P37 memakai menu, katalog rute, dan penjaga akses P35 (`3807369d`). Pilihan Kompensasi di tombol Buat pengajuan mengambil keputusan jabatan dari sesi P35. RPC `hrd_m2_ajukan` juga memeriksa peran serta jabatan aktif pada server dan mempertahankan batas outlet sendiri. Uji SQL mencakup Staff, SPV nonaktif, Wakil SPV yang sudah keluar, akun Head Office, SPV aktif, dan Wakil SPV aktif.

Daftar Finance mengikuti menu P35 sehingga Owner dan Manager punya akses baca. Tandai Sudah TF dan Coba lagi tetap khusus Finance. Tanggal Sakit dan Izin pribadi di masa depan tetap bisa diajukan sesuai keputusan Owner.

RPC pengajuan, putusan, dan transfer memanggil `hrd.buat_pemberitahuan` dari transaksi yang sudah memeriksa peran. Putusan dan transfer berbagi fungsi internal yang tidak dapat dijalankan klien. Satu pengajuan rentang tanggal menghasilkan satu pemberitahuan baru per penerima. Putusan dan transfer mengirim kabar ke pengaju. Isi lonceng hanya memuat nomor dan status pengajuan. Logika ini masuk ke `20261210002400_hrd_pengajuan_m2.sql`, menggantikan trigger sementara `20261210001200`.

Tipe RPC M2 dicocokkan ulang dengan generator skema lokal setelah P35 tergabung. Halaman daftar memakai `TabelCK`, `BilahFilter`, dan `Pagination` seperti Supplier. P37 memproses putusan dan transfer per pengajuan sesuai mockup, sehingga layar P37 tidak memakai prop centang massal. Bilah formulir memakai `BilahAksi` seperti formulir pembelian, dan bukti transfer memakai kompresi foto Stok Terbuang.

Pada CI `48424428159`, tes Pengaturan Wallet lama masih mencegat `fin_simpan_pengaturan_wallet`, sehingga aplikasi mengirim akun contoh ke RPC P37 yang nyata. Fixture sekarang mencegat `hrd_m2_wallet_simpan` dan menyediakan data pemetaan outlet. Penjaga bilah yang menemukan otomatis tiga formulir P37 diberi konteks M2 dan izin SPV. Tes lonceng baca-saja diberi respons pemberitahuan pribadi kosong agar fan-out SQL dari tes pengajuan P37 tidak mengubah hasilnya. Alur pemberitahuan pribadi tetap diuji di spec P35 dan P37.

CI `48435112232` menunjukkan dua jalur kegagalan browser. Setelah muat ulang di P11c, daftar Acuan Packing dan katalog bahan punya siklus muat terpisah. Tes menunggu indikator siap katalog dan satuan sebelum membuka komposisi. Galat luar tes `route.fetch: Test ended` berasal dari permintaan daftar `ck_pembeli` yang masih dilayani saat teardown. Kedua tes pemakai fixture Pembeli menunggu handler aktif selesai sebelum peramban menutup halaman.

P36 (`847bce54`) membawa optimasi view `ck_stok_saldo` untuk katalog Acuan serta perbaikan fixture Pembeli dan lonceng. Versi main dipertahankan. Penjaga bilah tetap memuat konteks M2, P11c tetap menunggu katalog selesai, dan pengujian lonceng tetap memeriksa kedua jalur tanda baca. Matriks menu memeriksa layar yang sudah aktif dari P36 dan P37.

## Sisa untuk PM

- Saat M4 dan M5 tersedia, sambungkan data hadir, pemilihan penerima, konsumsi hasil pengajuan, serta penghapusan bukti tiga bulan setelah periode gaji ditutup. Blok Pengajuan saya di beranda Team Outlet berada di luar wilayah P37.
- Saat peralihan, tentukan tenggat banding. Pengujian Wallet memakai simulasi. Login Google nyata dan kamera HP belum diuji.
