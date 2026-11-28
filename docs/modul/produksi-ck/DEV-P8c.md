# P8c · Revisi P8r

- Grup Produksi mengikuti keputusan 168. Acuan Packing masuk setelah Acuan Produksi, lalu Rencana Produksi dan Log Produksi. Rute Daftar Log dihapus. Halaman Acuan Packing memakai tampilan bawaan “Segera hadir” sampai P8a digabung.
- Penjualan mengambil Produk, Sub Produk, Produk kemasan, dan Bahan Baku bertanda **Bisa dijual ke Outlet**. Kerupuk Kemasan memakai satu data Bahan Baku dengan harga awal Rp12.000. Jenis Dagang dihapus. Harga awal mengikuti contoh brief. Produk tanpa harga contoh perlu diisi ketika membuat penjualan.
- Dokumen penjualan dan perubahan saldo tetap di memori. Draf tidak mengurangi saldo. Final memeriksa saldo saat tanggal penjualan hingga transaksi terakhir. Void memulihkan saldo dan alasan tercatat di riwayat. Penjualan tetap satu kolom seperti PO.
- U29 memakai ukuran 16 px di komponen kepala detail. U31 menempatkan Hapus atau Void sebelum aksi lain dan menggeser aksi utama ke kolom kanan saat tombol ketiga jatuh ke baris kedua di HP. Bilah Bahan Baku dan Supplier sudah tampil Batal lalu Simpan.
- U32 menggunakan sel Diterima dengan lebar terarah dan isi rata kanan. Konversi turun ke bawah isian bila lebarnya tidak cukup. Jika teks sangat panjang, teks bisa turun baris di dalam sel. Form Faktur tetap satu kolom sesuai brief. Gambar referensi dipakai untuk posisi konversi.

## Pertanyaan untuk PM

Tidak ada keputusan tambahan yang dibutuhkan untuk prototipe ini. Tanda jual dan harga jual di form Bahan Baku menunggu penyambungan database sesuai brief.
