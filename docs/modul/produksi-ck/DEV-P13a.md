# DEV P13a — Jadwal opname produk dan Beranda

- Commit awal `905a8cb` menyediakan `ck_ubah_jadwal_opname_produk`, `ck_opname_hari_ini`, tipe RPC dan `susunOpnameHariIni` untuk C#2. RPC baca memakai tanggal Asia/Jakarta bila tanggal kosong. Opname final dengan angka fisik nol tetap dihitung. Baris varian, baris fisik kosong dan dokumen Void tidak menjadi patokan produk induk.
- Jadwal produk tersimpan terpisah dari versi resep. Owner dan Manager bisa mengubahnya. Inventory dapat membacanya. Jadwal dilepas bila jenis Draf pertama berubah menjadi Sub Produk, sehingga perubahan jenis yang sebelumnya diizinkan tetap berfungsi.
- Dialog memakai isian Frekuensi opname Bahan Baku yang sama. Bahan Baku tetap menerapkan hasil ke form hingga form disimpan. Acuan Produksi menyimpan langsung dan memakai kotak pesan berhasil dari Acuan. Pilihan hari, jarak dan susunan tombol dialog produk mengikuti mockup bagian 4.
- Beranda tetap memakai satu permintaan. `ck_beranda` menambahkan hasil `ck_opname_hari_ini` pada tanggal Beranda. Kedua layar memakai angka target, sudah, dan terlewat langsung dari `susunOpnameHariIni`. Jumlah bahan dan produk di Beranda berasal dari baris target. Payload `jadwal` lama dipertahankan untuk pemakai versi lama.
- Revisi Beranda hanya mengubah kartu angka dan daftar Opname hari ini. Kartu angka mengikuti susunan bagian 5 mockup, memakai komponen Angka Beranda. Daftar menampilkan produk dengan akhiran “Belum dikemas” dan memakai ikon serta warna Draf dari kartu P13b. Tautan kaki membuka Stok Opname.
- Sesuai keputusan PM, nomor SO final tetap dibaca oleh layar P13b dari dokumen. Kontrak RPC tetap sama.

## Sisa untuk PM

- Penggabungan layar Stok Opname dan integrasi end-to-end dengan cabang P13b tetap di wilayah C#2.
