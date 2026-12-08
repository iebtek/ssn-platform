# DEV P22c — Desain bersama kartu ringkasan

- Gradasi merah 7% memakai satu token kelas bersama. Kartu tanpa tab memasangnya pada kartu. Kartu bertab memasangnya pada pembungkus dengan panel transparan agar gradasi tetap menyambung.
- `TabelKartuRingkas` mengikuti pola PO dan halaman contoh. Baris laptop 40 px, kolom pertama semibold, kepala abu, dan daftar HP dengan aksi teks minimal 36 px. Kolom Aksi hanya ditampilkan jika ada tindakan. Tanggal pendek memakai formatter bersama.
- Log Produksi memakai tabel yang sama untuk produk hari ini dan bagian **Belum dikemas dari hari sebelumnya**. Bagian kedua memakai judul berikon. Tindakan membuka formulir atau detail tetap memakai handler Log yang sama. **Layar penuh** tetap khusus laptop mengikuti keputusan PM.
- Stok Opname memakai tabel tanpa kolom Aksi dan komponen Status bersama. Tombol **Opname sekarang** dan **Lanjutkan** tetap memakai handler yang sama.
- Faktur bertab, Faktur tanpa hak cek harga, Data Karyawan, Log Produksi, Stok Opname, Pembayaran Supplier, dan Laporan Pembayaran mengambil bilah abu kosong dari komponen yang sama. Dua kartu Finance tanpa rincian tetap tidak bisa dilipat.
- Pengecualian aturan 11 yang disetujui PM. Jika Faktur punya 0 PO dalam 10 hari terakhir tetapi masih ada PO lama yang belum difakturkan, kartu tetap menampilkan angka 0 dan tautan **Lihat** ke daftar tersaring, tanpa panah.
- Jika Log Produksi belum punya Rencana tetapi masih ada Log di luar rencana atau sisa yang bisa diproses, keterangan kecil menunjukkan **belum ada rencana** dan rincian tetap bisa dibuka untuk menjalankan tindakan Packing.

## Revisi peninjau kedua

- Tabel sisa Packing di laptop kembali menampilkan nomor LP pada kolom **Batch**. Lencana **Umur** memakai jam dan warna peringatan yang sama pada kedua ukuran layar.
- Varian lencana Sudah, Belum, Terlewat, dan Draf khusus kartu Stok Opname dipilih lewat `varian`. Pemanggilan generik `Status nilai="Belum"` di Beranda CK kembali memakai ikon lingkaran minus.
- Catatan PO lama pada kartu Faktur kosong memakai baris kedua grid di laptop. Posisi ini mengikuti baris rincian kartu terbuka dan menghilangkan satu sela grid kosong.
