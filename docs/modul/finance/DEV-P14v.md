# DEV P14v — Cek harga dan Faktur dari PO

- Cek harga mengikuti pola `useJejakDetail` CK. Jejak menambahkan nomor Faktur sebagai tautan ke detail dan Cek harga sebagai halaman aktif. Tautan kembali selalu menuju detail yang sama, termasuk jika layar dibuka langsung.
- Mode Contoh untuk Faktur Final memakai nama, satuan, dan jumlah positif dari Faktur. Harga baris pertama dinaikkan 12,5%, dengan batas minimal Rp1, sehingga selalu ada selisih untuk dicoba. Subtotal dan total dihitung dari hasil contoh. Pembacaan Final tidak memakai ulang hasil pratinjau contoh. Tanpa PO sebelum Final masih memakai contoh pratinjau P14b agar pengisian harga dari foto fiktif bisa dicoba sebelum jumlah dan harga lengkap.
- Cek harga menjelaskan asal hasil Contoh. Hasil Contoh lama yang memang gagal dicocokkan tetap bisa dibaca ulang lewat tombol yang sudah ada. Hasil lama tidak ditulis ulang otomatis.
- Form pembelian mengikuti pola galat baris Penerimaan. Data PO menyertakan nama dan status bahan dari master, termasuk nama bahan yang dihapus lunak. Simpan Draf dan Simpan Final ditolak ketika baris nonaktif masih ada. Pada penerimaan dari PO, hapus hanya tersedia untuk baris yang bermasalah. Draf yang dibuka lagi melewati baris nonaktif yang sudah dibuang.
- Migrasi menambahkan nama pada rincian galat `BARANG_TIDAK_AKTIF` untuk PO dan Faktur. Form pembelian mengubah rincian itu menjadi pesan bernama. Syarat aktif, pembatasan peran, dan pemeriksaan buku stok tetap berada di fungsi dokumen yang sama.

## PO-20261127-004 di Staging

Browser tanpa sesi dialihkan ke halaman Masuk. Gambar owner membuktikan server menolak Faktur dari PO tersebut, sedangkan kondisi master bahan di dokumen itu belum dapat diperiksa dari sesi ini. Skema mengharuskan setiap baris PO merujuk `ck.bahan` melalui foreign key, sehingga baris produk bukan bentuk data PO yang normal. Tes lokal membuktikan kedua keadaan yang mungkin pada master bahan, yaitu nonaktif dan dihapus lunak, memicu penolakan sambil tetap menampilkan nama bahan. Data Staging tidak diubah.
