# DEV BUG-7 — Barang di nota pada HP

Di bawah breakpoint `sm`, bagian **Barang di nota, tidak ada di PO ini** menampilkan satu kartu per barang. Baris nama dan harga mengikuti pola daftar perbandingan harga HP di layar Cek harga yang sama. Kartu mengikuti mockup A. Jumlah tampil di bawah nama. Pilihan Bahan Baku dan tombol **Tambahkan** memenuhi lebar isi kartu, dengan tautan **Tambah Bahan Baku** di antaranya.

Barang yang tercatat di PO lain menampilkan lencana biru **Ada di …** dan teks **Dibayar lewat PO itu**. Kartu tersebut tidak memiliki pilihan bahan, tautan tambah bahan, atau tombol. Tabel pada `sm` ke atas memakai lima kolom semula.

Kartu dan tabel memakai komponen `Pilihan` dan `TombolAksi` yang sama, beserta pilihan bahan, saran, syarat aktif tombol, dan tindakan simpan yang sudah ada. Tes BUG-7 memeriksa ukuran kontrol pada HP, kolom laptop, dan isi permintaan saat barang ditambahkan.
