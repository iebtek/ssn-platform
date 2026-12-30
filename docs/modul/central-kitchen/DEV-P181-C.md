# DEV P181-C · Popup pemilih barang Central Kitchen

Enam pemakai Central Kitchen sekarang memakai `PopupPilihBarang` dari P181-A/B.

- Purchase Order memakai kolom Pilih, Nama, Kategori, dan Satuan.
- Penjualan ke Outlet memakai kolom Pilih, Barang, Stok CK, Satuan, dan Harga Jual. Kepala kelompok, saringan Jenis/Kategori, SKU dari view `ck_harga_produk`, serta data harga dan stok tetap dipakai.
- Stok Opname memakai kolom Pilih, Nama, Kategori, Satuan, Jenis, dan Stok Sistem atau Stok Tersedia.
- Acuan Produksi dan Acuan Packing memakai pemilih bahan bersama dengan SKU di bawah nama, saringan Kategori, dan pencarian nama/SKU.
- Rencana Produksi memakai pemilih produk bersama, pilihan terkunci tetap nonaktif, dan pesan khusus saat produk aktif belum tersedia.

Semua popup memakai pencarian sebelum pagination, hitungan `n dipilih`, tombol `Terapkan (n)`, kolom Pilih dan Nama beku di HP bila tabel bergeser, serta tanpa Pilih Semua. Warna utama mengikuti tema oranye Central Kitchen. SKU Penjualan diteruskan dari kolom yang sudah tersedia pada view `ck_harga_produk`. Tidak ada migrasi atau RPC baru.

## Kerangka yang digunakan

Kerangka P181-B dari `origin/codex/p181` commit puncak `24721f0f` sudah digabung ke cabang ini melalui merge commit `f83ee221`. Tidak ada perubahan pada Outlet atau kerangka bersama di luar kebutuhan pemakai CK.

## Sisa

Tidak ada sisa implementasi yang membutuhkan migrasi atau RPC. Kategori per barang pada beberapa katalog CK memang belum tersedia dari sumber data lama, sehingga saringan Kategori hanya diaktifkan pada pemakai yang sudah memiliki kategori. (Rencana Produksi sudah dilengkapi, lihat bagian Pelengkap sebelum gabung.) Pagination memakai data lengkap yang sudah dikirim pemakai ke klien.

## Koreksi tinjauan PM

- `Terapkan (n)` PO/Faktur kini langsung meneruskan ID pilihan baru ke `simpanBarang`, sehingga tambah, hapus, `isiDariNota`, dan galat barang tidak tersedia memakai pilihan yang benar.
- State pencarian dan hasil pencarian lama di alur PO dihapus karena pencarian dan pagination sudah ditangani popup bersama.
- `Hapus filter` Stok Opname mengosongkan cari dan Kategori. Pergantian Kategori mengembalikan halaman ke 1 pada popup CK.
- Atur Kemasan memakai kolom Pilih, Nama, dan Satuan tanpa kolom Kategori kosong. Pilihan Rencana Produksi diurutkan berdasarkan nama sebelum dikirim ke popup.
- Tes P4 menekan Terapkan untuk menambah, menghapus, dan menambah kembali baris barang. Tidak ada migrasi, RPC, perubahan hak akses, atau P179.

## Perbaikan setelah CI WebKit merah (29 Des)

Bug aplikasi akibat migrasi, sudah diperbaiki:

- Kerangka `PopupPilihBarang` punya dua area gulir bertumpuk. Tabel menjulur melewati tombol Terapkan dan gulir sampingnya tersembunyi. Sekarang hanya wadah tabel yang bergulir dan kepala tabel tetap terlihat, sama seperti popup CK sebelum migrasi. Popup Outlet memakai kerangka yang sama sehingga ikut berubah.
- Penjualan: jenis barang kembali terbaca pembaca layar, dan tombol Jenis serta Kategori kembali berjarak 8 px.
- Purchase Order dan Faktur: barang kembali urut nama.
- Pencarian kembali hanya mencocokkan nama (dan SKU), bukan kategori, jenis, atau satuan.
- Pesan kosong Penjualan, Acuan, Stok Opname, dan Stok Terbuang kembali seperti sebelum migrasi. Kategori kosong di Acuan kembali tampil "—".

Tes yang usang disesuaikan tanpa menghapus pemeriksaan: tombol `Terapkan (n)` diperiksa dengan jumlah pasti, kotak cari memakai role `searchbox`, label centang memakai awalan `Pilih `, dan barang dicari dulu karena popup kini berhalaman. Pola longgar `Terapkan` dengan angka opsional di P4, P5, P8a, P8b, dan P8f diganti jumlah pasti. P88 ditambah pemeriksaan kepala tabel tetap terlihat saat digulir.

## Pelengkap sebelum gabung (Owner memilih B, 29 Des)

- Rencana Produksi, Atur Produk: kolom dan saringan Kategori, SKU di bawah nama, dan pencarian nama atau SKU. `ck_data_produksi` tidak mengirim SKU maupun kategori, jadi keduanya dibaca lewat `produkCK()` dan `kategoriCK()` yang sudah dipakai Inventori Stok. Hak baca view-nya mencakup semua peran yang bisa membuka Rencana. Bila bacaan itu gagal, produk tetap bisa dipilih dan popup menampilkan pesan dengan tombol Coba lagi. Kolom dan saringannya meniru Atur Bahan di Acuan Produksi, sel namanya meniru Purchase Order CK.
- Atur Kemasan di Log Produksi memakai komponen yang sama dan tetap tiga kolom tanpa Kategori.
- Acuan Produksi, Atur Bahan: baris Produk kini membawa SKU, sehingga tampil dan bisa dicari.
- Pencarian mengabaikan spasi berlebih. Perbaikannya di kerangka bersama, jadi berlaku untuk semua popup CK dan Outlet.
- Tidak ada migrasi, RPC, atau perubahan hak akses. Tidak ada bagian yang ternyata membutuhkan database. Saringan Kategori popup Outlet tetap menjadi P181-E.

## Nama bahan panjang di HP

`DialogAtur` memakai `TeksSel bukaSaatDiketuk` untuk nama pada tabel **Atur Bahan** di Acuan Produksi dan Acuan Packing, mengikuti popup Purchase Order CK. Satu ketukan membuka nama lengkap ketika teks terpotong. Opsi ini hanya aktif pada tabel bahan dan sumber.

## Sisa untuk PM

- `tests/p146-produk.spec.ts:514` kadang gagal di WebKit, juga di `main`: isian jumlah kembali ke nilai awal sesaat setelah diisi.
- `tests/p136-tabel-geser.spec.ts:46` (stok-terbuang) gagal di layar 360 bila nama barang pertama di database membuat pesan galat panjang, juga di `main`.
