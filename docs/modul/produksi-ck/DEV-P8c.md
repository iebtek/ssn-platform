# P8c · Daftar Log dan Penjualan ke Outlet

- Daftar Log membuka detail baca-saja dan mempertahankan filter saat kembali. Data contoh mencakup lima tahap produksi, draf, Void, serta QC packing yang gagal sebagian. Halaman ini tidak memuat harga, HPP (biaya produksi), atau margin.
- Penjualan memakai dokumen lokal dalam memori. Draf belum mengurangi saldo. Final menggunakan saldo contoh dan mengurangi jumlah sejak tanggal dokumen. Validasi memeriksa saldo sejak tanggal itu sampai perubahan terakhir. Void memulihkan saldo dan menyimpan alasannya di riwayat. Nota A4 memakai logo Seblak Ngambek.
- Harga jual Outlet muncul sebagai nilai awal dan boleh diubah. Produk dengan harga contoh yang belum ditentukan memakai isian harga kosong. Tiap produk contoh memakai satu satuan penjualan. Tidak ada penyimpanan atau permintaan data transaksi Prototipe ke Supabase. Masuk dan izin menu tetap lewat sistem login yang ada.
- Keputusan 160 dipakai untuk akses. Inventory dapat membuka Daftar Log dan mencoba Penjualan bersama Owner dan Manager. Rencana dan Log diisi Inventory. Profil memakai nama workspace yang sedang aktif supaya label Central Kitchen tidak muncul di ruang lain.

## Pertanyaan untuk PM

1. Jenis Penjualan di brief menyebut Produksi dan Dagang, sementara Bumbu Kencur 250 g (Kemasan ulang) diberi harga jual Outlet. Prototipe menyertakan produk kemasan itu sesuai harga contoh. Mohon konfirmasi jenis yang boleh dijual sebelum penyambungan data.
2. Draf Daftar Log memiliki tautan **Lanjutkan** ke menu Log Produksi. Daftar Log dan Log Produksi memakai contoh masing-masing. Penentuan kartu draf yang sama perlu disepakati saat penggabungan atau sambung data.
