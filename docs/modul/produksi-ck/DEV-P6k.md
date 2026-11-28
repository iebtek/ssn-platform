# DEV P6k · Kecepatan CK sebelum live

`scripts/ck/ukur-kecepatan.mjs` menyajikan build statis di port tes jalur 2. Jalankan dengan Supabase lokal jalur 2 yang sudah aktif, termasuk Storage untuk foto Stok Terbuang. Arahkan `P6K_WORKDIR` ke direktori yang berisi konfigurasi Supabase jalur itu, jalankan `SSN_JALUR=2 pnpm jalur build`, lalu gunakan perintah berikut.

```sh
SSN_JALUR=2 P6K_WORKDIR=/jalur/konfigurasi/lokal node scripts/ck/ukur-kecepatan.mjs --seed
SSN_JALUR=2 P6K_WORKDIR=/jalur/konfigurasi/lokal node scripts/ck/ukur-kecepatan.mjs
```

`--seed` membuat 120 bahan, 30 supplier, dan 50 dokumen fiktif per menu transaksi dengan penanda P6k. Data lokal yang sudah ada ikut terbaca. Pakai `SSN_QA_OUT` untuk memilih salinan build dan `--layar-saja` atau `--simpan-saja` untuk mengulang satu jenis pengukuran. Jalankan pengukuran satu per satu karena port statis dipakai bersama oleh putaran pada jalur ini.

Untuk gladi dialog Impor, gunakan `--impor` dan pasok path sumber lewat `P6K_XLSX` serta `P6K_CSV`. Pemasukan nama lama yang lebih dari 30 karakter mengikuti aturan impor pertama pada database kosong.

Katalog Pembelian memulai cek izin dan pembacaan data secara bersamaan. Permintaan master hanya mengambil kolom yang dipakai. Setelah simpan, katalog dan baris dokumen dibaca pada giliran jaringan yang sama. Bahan Baku mengambil daftar dan kategori sambil memeriksa izin, lalu membaca data harga sesuai izin. Simpan dokumen Terbuang baru melewati pencarian foto lama karena dokumen tersebut belum punya foto saat mulai operasi.

Pencarian memakai daftar menu yang mengecualikan rute acuan. Sidebar membaca grup menu operasional. Rute acuan masih bisa dibuka lewat alamat langsung.

Putaran 2 memakai data induk bersama selama sesi CK. Permintaan yang masih berjalan dipakai bersama antarlayar. Beranda mulai menyiapkan data induk saat pengguna berinteraksi. Izin harga tetap diperiksa sebelum meminta kolom harga. Saat daftar dibuka ulang, salinan sesi tampil dengan garis memuat sampai respons baru diterima. Simpan, Void, hapus, keluar, dan perubahan peran membuang simpanan. Data stok lama diganti dengan pesan galat bila penyegaran gagal.

Grafik Beranda dimuat setelah bagian awal tampil. Modul dialog impor dimuat saat tombol dibuka dan pembaca XLSX saat pemeriksaan berkas dimulai. Kisi kalender serta kompresi foto dimuat saat dibutuhkan. Kompresi dimulai saat foto dipilih. Migrasi `20261128000400_ck_terbuang_hasil_baris.sql` mengembalikan ID baris dalam hasil draf sehingga unggahan dapat langsung memakai jalur foto milik baris tersebut. Database tetap memeriksa berkas foto saat simpan final. Draf dipertahankan saat unggah atau finalisasi gagal. Kode masih dapat membaca ID baris lewat API pada database yang belum menerima migrasi.

Tindak lanjut tinjauan PM menyegarkan data induk di latar saat layar atau formulir dibuka agar perubahan dari pengguna lain masuk ke pemilih. Pembacaan sejenis yang masih berjalan tetap dipakai bersama.

Tindak lanjut CI 46085617370 memberi bagian Beranda nama dari judulnya dan fokus keyboard agar area gulir dapat dikendalikan saat grafik masih dimuat. Kalender tetap menampilkan teks tunggu sambil mempertahankan satu status yang dibacakan, yaitu ringkasan rentang. Beranda menyiapkan data awal hanya ketika pengguna mulai memilih menu CK.

Tes cache P6k memakai satu bahan dan daftar produk kosong untuk menguji penyegaran data induk dan saldo secara terisolasi. Data produk dari suite lain bisa memenuhi halaman pertama dan menyembunyikan bahan uji. Tes menahan URL rekap termasuk parameter query dan menunggu permintaannya. Navigasi tes mengikuti keadaan sidebar di HP dan desktop. Pemeriksaan axe dan tes P5 tetap memakai pemeriksaan aslinya dari main.
