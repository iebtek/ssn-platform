# Runbook impor Central Kitchen hari-H

**Owner** menjalankan impor dan menyetujui hasil akhir. **Manager** bisa membantu menyiapkan master, meninjau resep, dan melakukan opname. **PM** memastikan rilis dan cadangan siap serta mengatur tanggal mulai stok. Jalankan sebelum tim mulai mencatat transaksi.

Siapkan workbook stok/resep yang disetujui dan CSV supplier. Siapkan juga SKU dan satuan dasar tiga bahan K2, resep **Adonan Wonton tanpa daun Pre**, isi dan komposisi untuk usulan kemasan, serta hasil hitung fisik. Simpan angka dan isi workbook di sumber yang disetujui.

## 1. Impor data induk · 5–10 menit

1. Buka **Central Kitchen › Data Utama › Bahan Baku** sebagai Owner. Klik **Impor data awal**.
2. Pada **Berkas stok (.xlsx)**, pilih workbook. Pada **Berkas supplier (.csv)**, pilih CSV supplier. Klik **Periksa berkas**.
3. Laporan harus menampilkan **122 bahan · 52 produk · 28 supplier** untuk berkas yang dipakai saat gladi. Buka **Catatan pemeriksaan**. Bila jumlah berbeda atau nama ditolak, cocokkan sumber dan perbaiki berkas yang ditunjuk sebelum melanjutkan.
4. Klik **Konfirmasi impor** sekali. Pada database kosong, hasil yang diharapkan **Dibuat 202 · Diperbarui 0 · Dilewati 0**. Bila tampilan terputus, buka ulang daftar Bahan Baku dan Supplier untuk memeriksa apakah data sudah tersimpan.
5. Bila perlu mengulang unggahan, lakukan sekarang, sebelum master K2, Draf resep, atau transaksi dibuat. Berkas identik pada hasil impor utuh menghasilkan **Dibuat 0 · Diperbarui 0 · Dilewati 202**. Sesudah ada Acuan, impor menyeluruh dapat ditolak dengan `PRODUK_SUDAH_PUNYA_ACUAN`. Laporkan ke PM dan gunakan form koreksi untuk barang terkait.

## 2. Siapkan master K2 · 10–20 menit di luar penyiapan resep

1. Di **Bahan Baku**, klik **Buat bahan baku**. Buat **CK Cheese kerry Pure**, **CK Keju Bubuk Kerry Mix**, dan **Premix F** satu per satu. Isi **SKU bahan** yang unik dan **Satuan bahan** sesuai sumber, biarkan status **Aktif**, lalu klik **Simpan**. Cari ketiga nama untuk memastikan semuanya ada. Bila SKU ditolak, periksa apakah barang sudah tercatat.
2. Buka **Produksi › Acuan Produksi › Acuan Baru**. Untuk **Bumbu Kuah Creamy Kerry**, simpan master lewat Draf persiapan dengan **Jenis: Sub Produk**. Isi **Satuan hasil**, **Hasil standar per batch**, **Biaya tambahan**, dan **Toleransi waste** sesuai data yang disetujui. Klik **Simpan Draf** tanpa menambahkan kemasan. Jenis Sub Produk sementara memungkinkan master dibuat sebelum kemasan disiapkan. Impor akan menetapkan jenis hasil baca workbook.
3. Pada halaman Draf Creamy Kerry yang baru dibuat itu, klik **Hapus**, lalu **Hapus draf**. Pesan yang diharapkan **Draf berhasil dihapus.** Cari kembali produknya dan pastikan master masih ada tanpa Draf. Kerjakan hanya pada Draf persiapan yang baru dibuat, karena impor melewati produk yang sudah punya versi. Bila Draf itu berisi pekerjaan yang perlu dipertahankan, minta PM meninjau.
4. Klik **Acuan Baru** lagi. Buat **Adonan Wonton tanpa daun Pre** dengan **Jenis: Sub Produk** dan satuan hasil yang benar. Masukkan resep tanpa daun Pre yang sudah diverifikasi. Klik **Simpan Draf**. Bila resep belum lengkap, tahan penggantian rujukan Dimsum sampai Owner atau Manager bisa melengkapi dan mengaktifkannya.

## 3. Impor Resep Draf · 5–10 menit untuk impor, tinjau terpisah

1. Pada daftar **Acuan Produksi**, klik **Impor**, **Pilih berkas**, lalu pilih workbook yang memuat tab **HPP Database**. Klik **Periksa**.
2. Dengan master K2 sudah siap, hasil gladi menunjukkan **29 Draf, 25 perlu ditinjau, dan 0 Draf dilewati**. Baca daftar masalah. Bila Creamy Kerry tidak masuk calon atau ada nama yang tidak cocok, cek ejaan dan pastikan Draf persiapannya sudah dihapus. Bila jumlah berbeda, cocokkan dengan isi dan versi workbook sebelum menekan **Impor**.
3. Klik **Impor** lalu **Selesai** setelah pesan hasil muncul. Cari **Bumbu Kuah Creamy Kerry**, buka versi **Draf**, dan periksa ketiga bahan K2. Bila ada baris kosong, cek padanan dan satuannya sebelum mengaktifkan.
4. Lengkapi semua Draf yang ditandai, termasuk takaran/satuan bahan dan sub-resep. Siapkan komposisi di **Produksi › Acuan Packing**, lalu tautkan melalui **Atur Kemasan** di resep terkait. Lengkapi 10 usulan isi kemasan dan komposisinya sesuai keputusan K2. Simpan perubahan sebagai Draf sampai selesai ditinjau.

## 4. Ganti sub-resep Dimsum · 5–10 menit setelah resep sumber lengkap

1. Buka Draf **Adonan Wonton tanpa daun Pre**. Klik **Ubah** bila detail masih baca saja. Setelah Owner atau Manager memeriksa resep dan modal bahan, klik **Aktifkan**, isi **Alasan perubahan**, lalu klik **Aktifkan versi**. Pastikan versi tampil **Aktif**. Pemilih **Atur Bahan** hanya menawarkan produk sumber yang sudah punya versi Aktif.
2. Buka Draf **CK-Dimsum Goreng Keju**, klik **Ubah**, hapus baris rujukan Adonan Wonton lama, lalu klik **Atur Bahan**. Cari dan centang **Adonan Wonton tanpa daun Pre**, pertahankan baris lain yang relevan, dan klik **Terapkan**. Isi takaran yang telah disetujui, lalu klik **Simpan Draf**.
3. Buka ulang Draf Dimsum dan pastikan rujukan baru tersimpan. Jika nama sumber baru tidak muncul, pastikan produknya aktif dan memiliki versi **Aktif**, lalu buka ulang form. Tinjau kelengkapan Dimsum sebelum mengaktifkan resepnya.

## 5. Stok Opname awal dan tanggal mulai · sesuai jumlah barang

1. Buka **Stok › Stok Opname › Buat dokumen**. Pilih tanggal hitung yang disepakati. Klik **Atur Barang**, pilih barang yang benar-benar dihitung, lalu klik **Terapkan**.
2. Pada **bahan**, isi jumlah per satuan (mis. sak, pack, gram) sekali untuk tiap bagian yang dihitung. Stok Fisik dan Selisih di baris bahan sudah menjumlahkan semua satuan ke satu saldo. Pada **produk**, isi **Belum dikemas** dan tiap varian aktif secara terpisah. Baris produk hanya menampilkan total setara. Isi nol bila satu stok sudah dihitung dan habis. Biarkan kosong bila belum dihitung. Klik **Simpan Final**, periksa konfirmasi **Simpan final?**, lalu klik **Ya, simpan**.
3. Pastikan dokumen berstatus **Tersimpan**. Di **Inventori Stok**, buka Detail Stok dan cocokkan saldo bahan, Belum dikemas, dan varian secara terpisah. Opname final pertama untuk barang tanpa pergerakan sebelumnya harus tercatat sebagai **Awal**.
4. Owner konfirmasi **tanggal mulai stok produksi** kepada PM. Pengaturan ini belum punya menu Owner. PM mengisi dan membaca ulang `ck.aturan_stok_produksi.mulai` lewat proses rilis yang disetujui. Tunggu konfirmasi PM sebelum tim mulai mencatat Log atau Penjualan.

## Daftar periksa sebelum tim mulai memakai CK

- [ ] Hasil impor data induk dicatat dan master K2 ditambahkan tanpa duplikat.
- [ ] Draf Creamy Kerry berisi tiga bahan K2. Draf Dimsum menunjuk Sub Produk tanpa daun Pre yang benar.
- [ ] Semua Draf yang akan diaktifkan sudah ditinjau, termasuk 25 tanda tinjau dan 10 usulan kemasan. Resep yang belum siap tetap Draf.
- [ ] Opname awal final, saldo sampel cocok, dan barang yang belum dihitung tercatat untuk ditindaklanjuti.
- [ ] PM sudah mengonfirmasi tanggal mulai stok terpasang dan Owner menyetujui pembukaan transaksi.
