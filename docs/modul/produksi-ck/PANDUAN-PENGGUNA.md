# Panduan harian Central Kitchen

Pilih tugas yang mau kamu kerjakan. Di HP, geser tabel ke samping untuk melihat kolom lain.

[Masuk](#1-masuk-dan-mengenal-menu) · [Bahan Baku](#2-tambah-bahan-baku-dan-satuannya) · [Supplier](#3-tambah-supplier) · [Purchase Order](#4-buat-dan-cetak-purchase-order) · [Faktur](#5-terima-barang-dari-purchase-order) · [Opname](#6-hitung-stok-fisik) · [Barang terbuang](#7-catat-barang-terbuang) · [Stok](#8-baca-inventori-stok-dan-detail-stok) · [Void](#9-batalkan-dokumen-final-dengan-void) · [Status](#10-pahami-status) · [Galat](#11-atasi-pesan-galat)

## 1. Masuk dan mengenal menu

**Siapa yang boleh:** Owner, Manager, Inventory dengan akun Google yang sudah diundang.

1. Buka tautan aplikasi dari Owner, lalu tekan **Masuk dengan Google**.
2. Pilih akun Google yang diundang. Kalau HP menampilkan beberapa akun, cek pilihanmu sebelum lanjut.
3. Di **Central Kitchen**, tekan ikon menu di kiri atas. **Data Utama** berisi Bahan Baku dan Supplier. **Pembelian** berisi Purchase Order dan Faktur Pembelian. **Stok** berisi Inventori Stok, Stok Opname, dan Stok Terbuang.

![Menu Central Kitchen di HP](panduan/01-masuk-dan-menu.jpg)

**Kalau gagal…** Coba akun Google yang diundang. Jika masih ditolak atau menu CK tidak muncul, minta Owner cek undangan dan peranmu.

## 2. Tambah Bahan Baku dan satuannya

**Siapa yang boleh:** Owner, Manager, Inventory.

1. Buka **Data Utama → Bahan Baku**, lalu tekan **Buat bahan baku**.
2. Isi **Nama bahan** (maksimal 30 karakter) dan **SKU bahan** (kode unik barang). Pilih kategori jika perlu.
3. Di **Satuan bahan**, isi satuan terkecil sebagai **satuan dasar**, misalnya `g`. Satuan dasar terkunci setelah disimpan.
4. Tekan **Tambah satuan**. Isi `kg` dengan konversi `1.000` ke g. Tambah `sak` dan isi `25.000` ke g. Artinya 1 sak = 25.000 g. SKU satuan boleh kosong.
5. Kalau mau peringatan stok menipis, nyalakan **Monitor** dan isi **Min** dalam satuan dasar. Tekan **Simpan**.

![Form bahan contoh dengan tabel satuan dan kolom konversi ke g](panduan/02-bahan-dan-satuan.jpg)

**Kalau gagal…** Cek nama, SKU, dan konversi. Kalau SKU sudah dipakai, cari bahan atau satuan yang memakainya sebelum memilih kode lain.

## 3. Tambah Supplier

**Siapa yang boleh:** Owner, Manager, Inventory.

1. Buka **Data Utama → Supplier**, lalu tekan **Buat supplier**.
2. Isi **Nama supplier** dan **Telepon**. Kota, alamat, dan keterangan boleh dikosongkan.
3. Biarkan **Aktif** menyala agar pemasok bisa dipilih saat pembelian. Tekan **Simpan** dan cari namanya di daftar.

![Form supplier dengan nama pemasok contoh](panduan/03-supplier.jpg)

**Kalau gagal…** Isi kolom wajib. Kalau nama sudah dipakai, cari supplier yang ada dan perbarui datanya bila perlu.

## 4. Buat dan cetak Purchase Order

**Siapa yang boleh:** Owner, Manager, Inventory.

1. Buka **Pembelian → Purchase Order**, lalu tekan **Buat Dokumen**.
2. Cek **Tanggal** dan pilih **Supplier**.
3. Tekan **Atur Barang**, centang barang yang mau dipesan, lalu tekan **Terapkan**.
4. Isi satuan, jumlah, dan harga satuan. Tambahkan **Catatan** bila perlu.
5. Tekan **Simpan Draf**. Buka draf itu dan tekan **Ubah** kalau masih ada yang perlu dikoreksi.
6. Setelah benar, tekan **Simpan Final → Ya, Simpan**. Status PO menjadi **Menunggu**. Stok baru bertambah saat barang diterima lewat faktur final.
7. Tekan **Cetak → Ya, Lanjutkan**, lalu pilih printer atau **Simpan sebagai PDF** bila tersedia di HP.

![Purchase Order final dengan tombol Cetak dan Buat Faktur Pembelian](panduan/04-purchase-order.jpg)

**Kalau gagal…** Cek supplier, barang, jumlah, dan harga. Kalau jendela cetak belum muncul, coba **Cetak** lagi dari detail PO.

## 5. Terima barang dari Purchase Order

**Siapa yang boleh:** Owner, Manager, Inventory.

1. Buka PO yang berstatus **Menunggu** atau **Diproses**, lalu tekan **Buat Faktur Pembelian**. Bisa juga mulai dari **Faktur Pembelian → Buat Dokumen**, pilih **Sumber → Dari PO**, lalu pilih nomor PO.
2. Cek tanggal penerimaan, nomor PO, dan satuan di tiap baris.
3. Isi **Diterima** sesuai barang yang datang, misalnya 1 sak dari pesanan 2 sak. Cek harga dan angka **Sisa**. Jangan isi melebihi sisa pesanan.
4. Tekan **Simpan Final → Ya, Simpan**. Jika baru sebagian, PO menjadi **Diproses** dan stok bertambah sebanyak yang diterima.
5. Saat sisanya datang, buat faktur baru dari PO yang sama. Setelah lengkap, status PO menjadi **Diterima**.

![Faktur dengan sumber Dari PO dan total untuk penerimaan satu sak](panduan/05-faktur-sebagian.jpg)

**Kalau gagal…** Cek **Sisa** dan satuannya. Kalau PO sudah **Diterima** atau **Void**, cari dokumen yang benar sebelum mencatat penerimaan.

## 6. Hitung stok fisik

**Siapa yang boleh:** Owner, Manager, Inventory.

1. Buka **Stok → Stok Opname**, lalu tekan **Buat dokumen**.
2. Pilih tanggal hitung. Tekan **Atur Barang**, centang barang yang dihitung, lalu tekan **Terapkan**.
3. Isi jumlah fisik per satuan. Contoh **1 sak + 2 kg + 3 g = 27.003 g**. Isi `0` untuk stok yang sudah dihitung dan memang habis. Kolom yang kosong berarti belum dihitung.
4. Periksa ringkasannya. Tekan **Simpan Draf** bila hitungan belum selesai.
5. Saat sudah benar, tekan **Simpan Final → Ya, simpan**. Hitungan fisik menjadi patokan saldo pada tanggal itu. Untuk barang yang belum punya riwayat stok, hitungan final pertama dicatat sebagai stok awal.

![Stok Opname dengan ringkasan selisih dan tombol Simpan Final](panduan/06-stok-opname.jpg)

**Kalau gagal…** Jika muncul **Belum ada stok fisik**, kembali ke draf, tekan **Ubah**, dan isi jumlah untuk barang yang sudah dihitung.

## 7. Catat barang terbuang

**Siapa yang boleh:** Owner, Manager, Inventory.

1. Buka **Stok → Stok Terbuang**, lalu tekan **Buat dokumen**. Pilih tanggal barang terbuang.
2. Tekan **Atur Barang**, centang barang yang dibuang, lalu tekan **Terapkan**.
3. Isi satuan, jumlah, dan **Alasan** tiap barang.
4. Tekan **Ambil/Pilih foto** pada tiap baris. Ambil dari kamera atau galeri. Tiap barang perlu satu foto.
5. Tekan **Simpan Final → Ya, simpan** untuk mengurangi stok. Kalau foto belum lengkap, simpan draf dulu. Catatan terbuang yang dibuat otomatis oleh sistem dikecualikan dari kewajiban foto.

![Stok Terbuang menampilkan pesan foto wajib dan pratinjau foto yang baru dipilih](panduan/07-stok-terbuang.jpg)

Contoh di atas menunjukkan foto yang baru dipilih setelah pesan **Foto wajib** muncul. Tekan **Simpan Final** lagi untuk menyimpan.

**Kalau gagal…** Lengkapi foto pada baris yang disebut. Kalau stok kurang, cek satuan, jumlah, tanggal, dan penerimaan yang seharusnya sudah tercatat.

## 8. Baca Inventori Stok dan Detail Stok

**Siapa yang boleh:** Owner, Manager, Inventory.

1. Buka **Stok → Inventori Stok** dan cari nama barang. Cek filter tanggal sebelum membaca angka.
2. Baca **Awal** (saldo pembuka), **Masuk**, **Keluar**, dan **Selisih Opname**. **Akhir** adalah Awal ditambah Masuk, dikurangi Keluar, lalu ditambah Selisih Opname sesuai tandanya.
3. Tekan **Kolom** atau panah di judul grup untuk melihat rincian seperti Faktur, Terbuang, dan Selisih Opname.
4. Geser tabel sampai kolom **Aksi** dan tekan ikon mata pada barang. Di **Detail Stok**, cek satuan, saldo, dan riwayat perubahan. Buka tautan nomor dokumen untuk melihat asal satu perubahan.

![Detail Stok bahan contoh dengan satuan, saldo, dan riwayat](panduan/08-daftar-dan-detail-stok.jpg)

**Kalau gagal…** Bersihkan pencarian dan filter, lalu cek lagi periode yang dipilih. Di HP, geser bagian tabel untuk mencari ikon mata.

## 9. Batalkan dokumen final dengan Void

**Siapa yang boleh:** Owner, Manager, Inventory.

1. Buka detail dokumen yang salah. Untuk **Draf**, pilih **Ubah** atau **Hapus** sesuai kebutuhan.
2. Pada dokumen final yang masih bisa dibatalkan, tekan **Void**. Isi **Alasan Void**, lalu konfirmasi. PO yang masih punya faktur terkait yang belum di-Void tidak bisa dibatalkan.
3. Cek status **Void** dan lihat dampaknya di **Detail Stok**. Void Stok Terbuang mengembalikan jumlah yang tadi dikurangi. Void Faktur membatalkan barang masuk dan menghitung ulang harga modal rata-rata. Kalau faktur berasal dari PO, cek status dan sisa penerimaannya juga.
4. Bila pembatalan menyentuh catatan lama, cek hasil di tanggal dokumen dan tanggal sesudahnya. Opname final berikutnya tetap jadi patokan saldo fisik.

![Dialog Void dengan alasan koreksi contoh](panduan/09-void.jpg)

**Kalau gagal…** Jika Void ditolak, cek dokumen terkait, saldo setelah pembatalan, dan apakah ada opname final berikutnya. Minta Manager atau Owner bantu menelusuri urutannya.

## 10. Pahami status

**Siapa yang boleh:** Owner, Manager, Inventory.

1. **Draf** berarti catatan sudah disimpan sementara. Masih bisa diubah dan belum mengubah stok.
2. **Tersimpan** berarti Stok Opname atau Stok Terbuang sudah final. Faktur final berstatus **Diterima**. Untuk PO, status mengikuti penerimaan: **Menunggu**, **Diproses**, atau **Diterima**.
3. **Void** berarti dokumen final sudah dibatalkan. Nomor dan alasan pembatalan masih bisa ditelusuri.
4. **Menipis** berarti saldo barang yang dipantau berada di bawah **Min**. Buka **Detail Stok** untuk cek saldo dan satuannya.

![Inventori Stok dengan status Menipis pada bahan contoh](panduan/10-status.jpg)

**Kalau gagal…** Buka detail dan cek kembali status serta filter tanggal pada daftar.

## 11. Atasi pesan galat

**Siapa yang boleh:** Owner, Manager, Inventory.

1. **Stok minus.** Cocokkan jumlah yang diminta dengan stok yang tersedia. Cek satuan, tanggal, dan dokumen yang belum final. Simpan draf dulu bila perlu.
2. **SKU sudah dipakai.** Cari SKU pada bahan dan satuan yang ada. Gunakan kode lain jika memang barang atau satuannya berbeda.
3. **Foto wajib.** Tambahkan satu foto pada tiap baris Stok Terbuang manual yang disebut.
4. **Koneksi lambat atau terputus.** Sambungkan lagi internet, lalu tekan **Coba lagi** jika tombol muncul. Jika putus saat menyimpan, cek daftar dokumen untuk memastikan apakah sudah tercatat sebelum mengirim ulang.

![Pesan stok minus dengan jumlah tersedia dan jumlah diminta untuk bahan contoh](panduan/11-pesan-galat.jpg)

**Kalau gagal…** Catat menu, nomor dokumen jika ada, dan pesan yang muncul. Sampaikan ke Manager atau Owner supaya mudah ditelusuri.

## Catatan untuk PM

- Bagian peran mengikuti akses aplikasi saat ini. Owner, Manager, dan Inventory dapat membuka CK. PPIC disebut dalam persona PRD bagian 2.1 untuk pekerjaan produksi, tetapi tidak tersedia sebagai peran akses CK pada versi ini.
- Keputusan 150 menetapkan halaman daftar persediaan sebagai tujuan setelah masuk. Saat masuk tanpa tautan tujuan khusus, aplikasi sekarang membuka Beranda Central Kitchen. Langkah panduan memakai menu samping agar bisa diikuti dari kedua halaman.
- Pada tangkapan galat stok minus, rincian di dalam tabel bertumpuk pada lebar 360 px. Pesan merah di atas tabel tetap terbaca. Pada Stok Terbuang, pesan foto wajib masih terlihat setelah pratinjau foto muncul sampai pengguna mencoba simpan lagi.
- Pemeriksaan panduan memakai aplikasi lokal, Chrome 360 px terang, dan sesi uji Manager. Tautan 11 gambar cocok dengan berkas JPEG berukuran total 438.449 byte. Pemilihan akun Google sungguhan, kamera HP asli, dan hasil cetak di printer belum diuji.
