# DEV P10i · Kartu barang produksi dan jarak angka cetak

Kartu memakai `KartuBarangHP` dan `LabelBarangHP` dari P10g. Dua kolom di HP mengikuti susunan sel asal, dengan nama selebar kartu dan tombol hapus di kanan bawah seperti PO dan stok. Pemilih Acuan dan Penjualan menempatkan kotak centang di samping nama. Pemilih Acuan tetap menampilkan Pilih semua hasil dan pemilih Penjualan menampilkan Satuan di HP.

Tabel yang memakai kartu mencakup Bahan masak, Kemasan jual, Riwayat versi, dan pemilih bahan Acuan Produksi, Komposisi Acuan Packing, Produk yang Dimasak dan Total Kebutuhan Bahan di Rencana, Kebutuhan Bahan, Packing dan ringkasan di Log, serta pemilih dan rincian Nota Penjualan. Rencana dan Log memanggil renderer yang sama dengan opsi kartu. Baris kelompok tetap utuh dan input memakai urutan DOM yang sama di HP dan laptop.

Cetak Rencana dan Log memakai `jarakTabel`, `TableHead`, dan `TableCell` dengan penanda angka. Aturan lokal `.kanan` dihapus. Cetak PO menandai QTY sebagai angka. QTY dan Satuan sudah merupakan dua kolom terpisah.
