# Panduan uji tim Central Kitchen · fase 1 dan 2

**Langkah 17 · mulai 3 Desember 2026 · sekitar 60 menit per orang di HP sendiri.** Pilih bagian sesuai peran. Tim mengerjakan satu rangkaian bersama agar setiap orang bisa mengikuti dokumen dari pembelian sampai penjualan.

## Sebelum mulai (Owner)

- [ ] Undang akun Google penguji lewat menu **Pengguna**, lalu tetapkan peran **Manager** atau **Inventory**. Owner memakai akun Owner. **PPIC** adalah tugas perencanaan di tim. Untuk latihan ini, petugas PPIC memakai akun **Inventory** yang diundang Owner. Aplikasi belum menyediakan peran masuk bernama PPIC.
- [ ] Kirim tautan [Staging Central Kitchen](https://stag.sngroup.workers.dev/central-kitchen/) ke tim. Gunakan data fiktif berawalan **[Uji]**, foto benda latihan, dan catatan tanpa data pribadi. Staging terpisah dari stok asli dan Majoo.
- [ ] Sepakati satu tanggal latihan (hari ini, WIB). Bila beberapa kelompok latihan, beri akhiran singkat yang berbeda pada nama dan SKU. Pakai satu dokumen Rencana per tanggal dan tambahkan baris latihan bila sudah ada Rencana yang boleh dilengkapi. Bila terkunci atau sudah selesai, sepakati tanggal latihan lain dengan Owner.
- [ ] Bagikan tugas. Inventory menangani pembelian, pencatatan produksi dan stok. Manager menyiapkan dan mengaktifkan resep. Owner menyiapkan harga jual sebelum Inventory memfinalkan Penjualan. Bila sendiri, gunakan peran Owner dan jalankan urutan yang sama.

## Semua peran · sekitar 10 menit

- [ ] Buka tautan Staging → **Masuk dengan Google** → pilih akun undangan. Cek peran di menu akun dan buka **Beranda Central Kitchen**. Lihat **Perlu dibeli**, **Produksi hari ini**, **Opname hari ini**, dan **Telat Input**. Ringkasan Beranda menjumlahkan data Staging bersama. Cocokkan angka persediaan latihan di **Inventori Stok** dengan mencari barang latihan. [Beranda di HP](panduan-uji/01-beranda.png)
- [ ] Buka ikon menu di kiri atas. Coba grup **Data Utama**, **Pembelian**, **Stok**, **Produksi**, dan **Penjualan**. Coba pindah menu lewat nama grup pada jejak halaman di atas judul.
- [ ] Di daftar, ikon mata membuka detail, pensil membuka Ubah, dan **⋯** membuka pilihan tambahan. Periksa bilah bawah detail untuk **Void**, **Kirim ke WA**, dan **Cetak** sesuai jenis dan status dokumen. **Hapus** membuang draf atau data yang diizinkan, sementara **Void** membatalkan dokumen tersimpan dan meninggalkan jejak. Periksa dokumen dan alasan sebelum menyetujui dialog merah.
- [ ] Pindah menu, kembali ke layar sebelumnya, lalu pindahkan browser ke latar belakang selama beberapa menit. Cek data tampil kembali, tulisan terbaca, dan hanya bagian tabel yang perlu digeser ke samping. Coba tema gelap dari ikon tema.

## Satu hari latihan · target angka

Gunakan barang latihan yang saldonya masih nol. Isi angka tanpa tanda ribuan saat mengetik. Aplikasi menampilkannya dengan format Indonesia.

| Tahap | Angka yang dicocokkan |
| --- | --- |
| Terima dua Faktur dari satu PO | Tepung **2 sak × 25.000 g = 50.000 g**, botol kosong **10 pcs** |
| Masak 1 batch | Pakai **1.000 g** tepung, hasil **1.000 g** Belum dikemas. Tepung tersisa **49.000 g** |
| Packing | **8 Layak jual + 1 Tidak layak**, isi **100 g** per botol. Terpakai **900 g** dan **9 pcs** botol kosong. Sisa Belum dikemas **100 g**, varian siap jual **8 botol**, botol kosong **1 pcs** |
| Penjualan | Jual **3 botol × Rp2.000 = Rp6.000**. Stok jual tersisa **5 botol** |
| Terbuang manual, lalu Opname | Buang **100 g** tepung → **48.900 g**. Baru hitung tepung sebagai **1 sak + 23 kg + 900 g = 48.900 g**, selisih **0** |
| Inventori produk akhir | **100 g Belum dikemas + 5 × 100 g = 600 g setara**. Lihat stok Belum dikemas dan varian pada baris terpisah |

## Inventory · pembelian, produksi, dan stok

### 1. Siapkan data dan terima pembelian

- [ ] Buka **Data Utama → Bahan Baku → Buat bahan baku**. Buat **[Uji] Tepung**. Isi SKU **UJI-TEP**, satuan dasar **g**, lalu **Tambah satuan** untuk **kg = 1.000 g** dan **sak = 25.000 g**. Buat **[Uji] Botol kosong**, SKU **UJI-BTL**, satuan dasar **pcs**. Opsional, atur jadwal hitung tepung **Harian** untuk cek Beranda.
- [ ] Buka **Data Utama → Supplier → Buat supplier**. Isi **[Uji] Pemasok**. Buka **Pembeli → Buat pembeli**, isi **[Uji] Outlet**. Jika kontak wajib, isi teks fiktif seperti “uji”. Saat membuka Kirim ke WA, hapus isian penerima contoh jika terisi.
- [ ] Buka **Pembelian → Purchase Order → Buat dokumen**. Pilih pemasok latihan → **Atur Barang** → pilih tepung dan botol kosong → **Terapkan**. Pilih **sak** dan isi **2 × Rp25.000** untuk tepung. Isi **10 × Rp100** untuk botol. Tekan **Simpan Draf**, buka draf itu, lalu **Simpan Final** dan setujui. Cek status **Menunggu** dan total **Rp51.000**. [PO dan pilihan satuan](panduan-uji/03-po.png)
- [ ] Buka detail PO yang sudah final. Ketuk **Cetak** di bilah bawah dan periksa logo, nomor, barang, dan harga di A4. Kembali → **Kirim ke WA**. Cek penerima, pesan dan lampiran PDF. Bila meneruskan ke menu bagikan HP, pilih tujuan uji yang disepakati atau batalkan sebelum mengirim. Di perangkat yang mengunduh PDF, cek berkas dan lampirkan sendiri jika perlu. [Dialog Kirim ke WA](panduan-uji/04-kirim-wa.png)
- [ ] Pada detail PO ketuk **Buat Faktur Pembelian**. Isi **Diterima** tepung **1 sak** dan botol kosong **10 pcs**. **Simpan Final** → konfirmasi. Cek PO **Diproses** dan **Sisa** tepung **1 sak**. Buka PO lagi → **Buat Faktur Pembelian** → isi sisa **1 sak** → **Simpan Final**. Cek PO **Diterima** dan tepung **50.000 g** di Inventori. Buka Faktur → **Cetak** untuk cek angka yang diterima dan kolom **Dibuat oleh**. [Faktur dari PO](panduan-uji/05-faktur.png)

### 2. Catat Rencana, masak, dan packing

- [ ] Setelah Manager mengaktifkan resep, buka **Produksi → Rencana Produksi → Buat Rencana**. Pilih tanggal latihan → **Atur Produk** → centang **[Uji] Adonan** → **Terapkan**. Isi **Batch 1**, PIC **Tim Uji**, dan target packing **9** bila diisi. Tekan **Simpan**. Di detail cek progres **0/1 batch**. Coba **Cetak** dan buka **Kirim ke WA** untuk memeriksa PDF Rencana, lalu batalkan sebelum mengirim. Jika pemilih kosong, buka tautan **Buka Acuan Produksi** dan minta Manager cek versi **Aktif**. [Isian Rencana](panduan-uji/07-rencana.png)
- [ ] Buka **Produksi → Log Produksi** → cari **[Uji] Adonan** → **Catat hasil masak**. Cek tanggal dan **Batch 1**. Isi **Hasil Real 1.000 g**, **Tidak layak saat masak 0** atau kosong. Tekan **Simpan hasil masak**, setujui, lalu cocokkan hasil Belum dikemas dan pemakaian tepung. Jika mencoba hasil masak Tidak layak dengan data latihan lain, isi catatan dan foto. [Isian masak](panduan-uji/08-masak.png)
- [ ] Di tahap **Packing**, isi **Layak jual 8**, **Tidak layak 1** untuk varian latihan. Masukkan catatan singkat seperti “Satu botol rusak” dan foto benda latihan. Coba isi **Layak jual 10** dulu untuk memastikan 11 botol ditolak. Kembalikan ke **8**, lalu **Simpan packing** dan setujui. Cek sisa **100 g**, buka tautan **Stok Terbuang** untuk melihat catatan otomatis **Tidak layak 1 botol**, lalu kembali dan tekan **Selesaikan Log**. Cek Log **Selesai**, Rencana **1/1 batch**, dan stok jual **8 botol**. [Kolom Layak dan Tidak layak](panduan-uji/09-packing.png)

### 3. Jual, hitung, dan cocokkan stok

- [ ] Setelah Owner mengisi Harga Produk, buka **Penjualan → Penjualan → Buat dokumen**. Pilih **[Uji] Outlet**, buka **Atur Barang** → pilih varian **[Uji] Adonan** → **Terapkan**. Isi **Jumlah 3**. Cek harga terkunci **Rp2.000** dan total **Rp6.000** → **Simpan Final** → **Ya, Simpan**. Cari nomor Nota dan cek status **Final**.
- [ ] Di daftar dan detail Nota Final, tekan **Cetak**. Cek **Nota Penjualan** A4 dengan harga terpilih awal. Pilih **Surat Jalan** untuk satu halaman 80 mm, isi 78 mm, tanpa harga, dengan panjang sesuai isi. Tekan **Ya, Lanjutkan** dan periksa pratinjau. Di HP, pilih aplikasi printer dari **Bagikan PDF**. Buka **Kirim ke WA**, beralih dari **Nota A4** ke **Surat Jalan**, lalu periksa nama dan ukuran lampiran. Batalkan sebelum mengirim. [Pilihan Cetak format lama (arsip P12f)](panduan-uji/12-cetak-penjualan.png)
- [ ] Sebelum membuat Opname, buka **Stok → Stok Terbuang → Buat dokumen → Atur Barang**. Cari produk latihan dan cek **Belum dikemas** serta variannya bisa dipilih sendiri-sendiri. Untuk transaksi ini, pilih **[Uji] Tepung**, isi **100 g** dan **Alasan**. Coba **Simpan Final** tanpa foto, lalu pasang foto benda latihan dan ulangi. Stok tepung harus turun menjadi **48.900 g**. [Pemilih stok fisik](panduan-uji/11-terbuang.png)
- [ ] Buka **Stok → Stok Opname → Buat dokumen → Atur Barang**. Pilih **[Uji] Tepung** dan **[Uji] Adonan** → **Terapkan**. Isi tepung **1 sak + 23 kg + 900 g**, lalu cek total **48.900 g** (form bisa menampilkan **48,9 kg**). Isi **Belum dikemas 100 g** dan varian latihan **5**. Isi catatan varian lewat **Catatan per varian** di dasar kartu. Kosong berarti belum dihitung, sedangkan **0** berarti sudah dihitung dan habis. Tepung yang dibuang tadi sudah tercatat. Jika ada dokumen lama yang baru dimasukkan setelah Opname, perhatikan pesan **Telat Input** sebelum konfirmasi. **Simpan Draf**, buka dan periksa kembali satuan serta catatan, lalu **Simpan Final**. Cek selisih **0** dan coba **Cetak**. [Rincian Opname per satuan dan varian](panduan-uji/10-opname.png)
- [ ] Buka **Inventori Stok** → cari **[Uji] Adonan**. Baris induk harus **600 g setara**. Cek anak **Belum dikemas 100 g** berstatus **Menunggu packing** dan anak varian **5 botol**. Ikon mata pada masing-masing anak membuka **Detail Stok** dengan saldo fisik dan pergerakannya. Cari tepung dan botol kosong, lalu cocokkan dengan tabel angka latihan. [Detail Stok Belum dikemas](panduan-uji/13-detail-stok.png)

## Manager · siapkan resep dan cek koreksi

- [ ] Setelah bahan dibuat, buka **Produksi → Acuan Packing → Tambah Acuan Packing**. Isi nama **[Uji] Botol 100 g**. Pilih satuan kemasan **botol**, atau buat lewat **Atur satuan…** pada pilihan satuan. Tekan **Atur Bahan** → pilih **[Uji] Botol kosong** → **Terapkan**, isi jumlah **1 pcs** dan **Simpan**.
- [ ] Buka **Acuan Produksi → Acuan Baru**. Isi **[Uji] Adonan**, jenis **Produk**, satuan hasil **g**, dan **Hasil standar per batch 1.000**. **Atur Bahan** → pilih tepung → isi **Takaran 1.000 g**. **Atur Kemasan** → pilih **[Uji] Botol 100 g** → isi **Isi 100 g**. **Simpan Draf**, buka versi draf, lalu **Aktifkan** → isi alasan latihan → **Aktifkan versi**. Cek status **Aktif** dan beri tahu Inventory. Dari detail, coba **Cetak** Acuan Produksi dan Packing. [Aktifkan versi resep](panduan-uji/06-acuan.png)
- [ ] Di **Harga Produk**, cocokkan harga dan modal. Di **Penjualan**, buat **draf latihan terpisah** dan cek harga per baris dapat diubah. Hapus draf setelah cek supaya angka contoh tetap cocok.
- [ ] Buat satu dokumen pembelian atau pembuangan **terpisah** agar pembatalan tidak mengubah angka alur utama. Buka detail tersimpan → **Void** → isi alasan → setujui. Cek lencana **Void** dan pergerakan balik di Inventori. Uji penghapusan data induk hanya pada data latihan yang belum dipakai.

## Owner · harga, Import, dan pemeriksaan akhir

- [ ] Setelah resep aktif dan varian tersedia, buka **Penjualan → Harga Produk**. Cari **[Uji] Adonan**, isi **Harga Jual Rp2.000** pada baris varian, lalu tekan **Simpan** di bilah bawah HP. Beri tahu Inventory bahwa Penjualan sudah bisa difinalkan. Cek jika harga diubah saat Nota masih draf, baris yang mengikuti Harga Produk memakai harga terbaru saat disimpan. Harga Nota **Final** tetap.
- [ ] Buka **Data Utama → Bahan Baku → Import data awal → Unduh template (.xlsx)**. Buka tab **Petunjuk** dan isi salinan lembar dengan nama/SKU latihan yang berbeda dari alur utama. Pilih kembali berkas → **Periksa berkas** → cek jumlah bahan, produk, dan supplier. Lanjutkan **Konfirmasi import** hanya bila isinya data fiktif dan hasil pemeriksaannya sesuai. Di **Acuan Produksi → Import resep**, coba unduh template resep dan periksa hasilnya. Resep masuk sebagai draf untuk ditinjau dan diaktifkan. [Dialog dan template Import](panduan-uji/02-import.png)
- [ ] Cocokkan nomor PO, dua Faktur, Rencana, Log, Nota, Opname, dan Terbuang dengan tabel angka latihan. Ulang cek **Produksi hari ini** dan **Opname hari ini** di Beranda. Jadwal Opname dihitung sekali per bahan yang dijadwalkan, meskipun hitungan bahan memakai beberapa satuan.
- [ ] Nilai tampilan di HP asli dan laptop. Cek status, tanggal, dialog, keterbacaan tema terang/gelap, bilah bawah, dan A4. Bila printer uji tersedia, pilih **Xprinter XP-D4601B**, kertas menerus **80 mm**, **Ukuran asli / 100%**, dan matikan **Fit to page**. Periksa logo 22 mm, kedua tepi, pembungkusan nama barang, tanda tangan, dan garis potong. [Panduan cetak dan PDF acuan](../ui/referensi-mockup/batch-17des/draf/pdf-uji/PANDUAN-UJI-CETAK.md)

## PPIC · tugas perencanaan dengan akses Inventory

- [ ] Minta Owner memastikan akun yang dipakai berperan **Inventory**. Ikuti bagian **Catat Rencana, masak, dan packing** sampai Rencana tersimpan. Cocokkan nama produk, tanggal, jumlah batch, PIC, dan kebutuhan bahan.
- [ ] Serahkan nomor Rencana ke petugas yang mencatat Log. Setelah masak, buka kembali Rencana dan Beranda. Cek progres batch dan status bergerak sesuai hasil. Untuk latihan satu kelompok, gunakan Rencana yang sama agar transaksi tidak tercatat dua kali.

## Cek batas akses setelah alur selesai

- [ ] **Inventory dan petugas PPIC yang login sebagai Inventory** → buka Bahan Baku, Supplier, dan Pembeli. Aksi **Hapus** data induk tidak tersedia. Di Acuan Produksi boleh menyimpan perubahan sebagai draf pada acuan yang ada, tetapi **Acuan Baru** dan **Aktifkan** tidak tersedia. Di Acuan Packing cek **Hapus** tidak tersedia. Di Harga Produk cek harga terbaca tanpa aksi ubah. Di Nota cek harga baris tidak bisa diedit.
- [ ] **Manager** → boleh mengaktifkan resep dan mengubah harga baris pada Nota, tetapi tombol ubah Harga Produk, **Import data awal**, **Import resep**, dan menu **Pengguna** tidak tersedia.
- [ ] **Owner** → cek **Pengguna**, **Import**, dan ubah harga tersedia. Coba hapus data latihan yang sudah dipakai, lalu pastikan aplikasi memberi penolakan. Jangan konfirmasi penghapusan data di luar latihan.
- [ ] **Semua peran CK** → cek Void tersedia untuk dokumen final yang bisa dibatalkan. Void yang membuat stok minus harus ditolak. Dokumen Terbuang otomatis dari Log dikoreksi melalui Log, dan tidak menawarkan Void langsung.
- [ ] **Akun di luar CK** → jika ada akun HRD atau Logistik yang diizinkan Owner untuk uji akses, buka tautan CK. Halaman menolak akses dan tidak memperlihatkan data CK. Tidak ada pilihan peran PPIC tersendiri di undangan Pengguna.

## Cara melapor masalah

Kirim ke grup uji atau Owner. Sertakan **peran**, jenis HP dan browser, **menu dan nomor dokumen [Uji]**, urutan ketukan, hasil yang muncul, dan hasil yang diharapkan. Lampirkan tangkapan layar setelah menutupi data pribadi. Untuk masalah lambat, sebut apakah layar baru pertama dibuka atau sudah pernah dibuka.

Contoh: “Inventory, Android Chrome. Buka Rencana [Uji], lalu Log → Packing. Isi 8 Layak jual dan 1 Tidak layak untuk isi 100 g. Tampil sisa 0 g, seharusnya 100 g.”

Setelah uji, PM merangkum laporan ke `QA-UJI-TIM.md` dan Owner memutuskan kesiapan rilis fase 1 dan 2.
