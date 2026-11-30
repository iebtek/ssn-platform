# DEV P10d · Urutan barang PO dan Faktur

- Form baru, form ubah, dan detail baca memakai tabel yang sama di `purchase-order/isian-pembelian.tsx`. Urutan sel menjadi Bahan, Jumlah/Diterima, Satuan, Harga, dan Subtotal/Total. Pada Faktur dari PO, Sisa berada tepat setelah Diterima.
- Di laptop, pola lebar ringkas dari tabel Faktur dipakai untuk kolom isian. Bahan mengisi ruang sisa. Konversi tetap berada di sel jumlah dan dapat membungkus di bawah isian.
- Di HP, kartu barang mengikuti kartu isian pembelian yang sudah ada. Setiap baris tabel memakai satu kartu dengan Bahan selebar kartu dan dua kolom untuk angka serta satuan. Tampilan memakai kontrol yang sama dengan laptop, sehingga posisi Tab mengikuti urutan visual. Peran tabel ditulis eksplisit agar struktur tetap tersedia saat CSS mengubah baris menjadi grid.
- Cetak PO sudah berurutan Produk, QTY, Satuan, Harga, Subtotal sesudah No. dan SKU. Urutan itu dikunci dengan tes. Faktur belum memiliki cetak tersendiri.
