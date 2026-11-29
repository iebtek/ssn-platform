# DEV P9a1 · Aturan hitung Acuan

| Fungsi domain | Aturan |
| --- | --- |
| `nilaiResepAcuan`, `hitungModalAcuan`, `subtotalModalAcuan` | Menjumlahkan takaran × modal sumber, menghitung biaya tambahan, modal batch dan modal per satuan. Sumber resep mengikuti versi Aktif hingga tiga tingkat. Putaran dan sumber tanpa versi Aktif ditolak. |
| `skalaModal`, `skalaHargaAcuan`, `selisihModalAcuan` | Skala tampilan 100 g / 100 ml atau satu untuk satuan lain, termasuk selisih terhadap versi Aktif. |
| `modalPackingAcuan`, `hitungModalKemasanAcuan`, `modalKemasanVersiAcuan`, `namaStokAcuan` | Modal komposisi packing, modal kemasan jual, dan nama varian stok sesuai PRD 165 dan 170. |
| `bekukanHargaAcuan`, `aktifkanVersiAcuan`, `ambilDrafAcuan` | Aktivasi mengambil salinan harga sumber dan total komposisi tiap packing. Versi lama menjadi Diganti dengan tanggal akhir. Draf baru menyalin isi versi Aktif dan toleransi waste awal bernilai 5%. |
| `validasiResepAcuan`, `alasanHapusAcuan` | Validasi hasil, takaran, alasan, jenis dan kemasan. Aktivasi juga menolak harga yang belum lengkap dengan nama bahan. Hapus memakai jumlah pemakaian dari pemanggil. |

## Keputusan teknis

- Harga sumber adalah harga modal satuan dasar, termasuk rata-rata tertimbang bila dipasok dari stok. Acuan menerima harga tersebut sebagai masukan. Hitungan memakai `Fraction`, dan kuantitas dasar harus kelipatan 0,001. Harga nol sah. Nilai yang belum diketahui dikembalikan sebagai `null`. Pecahan tetap utuh saat menghitung sub-resep dan kemasan. Tes menuliskan hasil pertukaran sebagai desimal hingga 12 angka pecahan, mengikuti P2a.
- Mengikuti keputusan PM P9a, Draf dan Aktif memakai harga terkini. Diganti memakai harga saat aktivasi, termasuk modal packing untuk setiap varian. Bagian Acuan di PRD lama menyebut modal yang dibekukan saat aktivasi. P9a menegaskan versi yang memakai salinan tersebut.
- PRD 174 memperbolehkan Produk dan Sub Produk menjadi sumber. Keduanya dihitung dari versi Aktif masing-masing. Form tetap membersihkan pilihan kemasan ketika disimpan sebagai Sub Produk. Fungsi domain menolak data Sub Produk yang masih membawa kemasan.
- Peringatan hasil standar muncul bersama pesan berhasil bila produk punya data hasil real awal dan standar melampauinya. Tidak ada nilai awal yang ditebak untuk data contoh tanpa hasil real awal.
- Nama stok Refill di Acuan memakai “Refill Pouch 250 g” sesuai nama Acuan Packing dan PRD 170. Prototipe Rencana dan Log masih punya alias “Refill 250 g” pada data mereka. Alias lintas wilayah ini perlu disamakan saat penyambungan data.
- Hak akses, susunan layar, dan penyimpanan prototipe tetap memakai jalur yang sama. Tidak ada perubahan skema. Fixture Acuan dijalankan oleh Vitest. Cakupan modul Acuan juga diukur langsung dengan Node karena pengukuran P2a hanya mencakup berkas tingkat atas.
