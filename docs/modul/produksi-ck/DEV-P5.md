# P5 · Stok CK

Daftar Stok membaca katalog bahan dan produk serta rekap periode dari P2b. Periode awal adalah bulan berjalan sampai hari ini di Jakarta. Status pada daftar mengikuti saldo akhir periode dan pengaturan monitor barang. Detail Stok menampilkan saldo sekarang. Pencarian mencakup nama dan SKU.

- Kolom utama tampil saat dibuka. Panel Kolom mengatur rincian per kelompok. Pada fase 1 seluruh Masuk berasal dari Faktur dan seluruh Keluar berasal dari Terbuang. Nilai Void sudah diperhitungkan oleh rekap database.
- Stok Opname memakai rincian satuan, termasuk nol. Semua isian kosong berarti barang belum dihitung. Form memakai saldo pada tanggal dokumen sebagai petunjuk. Detail memakai hasil final yang disimpan dan menjumlahkan gerakan Telat Input berdasarkan ID opname patokan.
- Atur Barang menyimpan pilihan saat pencarian berganti. Tombol Pilih semua bahan memilih bahan aktif. Stok Terbuang memakai satu jumlah dan satuan pilihan pada setiap baris sesuai kontrak P2b. Simpan final dan Void memakai konfirmasi. Galat minus menyebut barang, tersedia dan diminta.
- Daftar, form, dan detail kedua dokumen memakai komponen lokal P5. Alamat detail mengikuti kesepakatan PM di Tambahan 1. Ikon mata menggunakan ID dokumen pemicu, termasuk pada baris penyesuaian.
- Pembacaan katalog memakai kolom eksplisit. Detail meminta hak lihat harga sebelum mengambil modal atau riwayat harga. P5 memakai proteksi database P1/P2b. Pembacaan daftar dibagi per 500 baris dengan urutan tetap.
- Tombol Void memakai garis merah dari token tema dan teks warna utama. Tabel dapat menerima fokus untuk digulir memakai papan ketik. Kedua keputusan mengikuti temuan axe di jalur 3.

Paket, fungsi database, dan komponen bersama yang dipakai sudah tersedia di cabang. Tes berada di `tests/p5-stok.spec.ts`.
