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
