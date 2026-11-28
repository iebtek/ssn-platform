# Prototipe Produksi & Stok CK

Buka [index.html](index.html) di browser. Data contoh berfungsi luring dan perubahan tersimpan selama tab terbuka. Tekan **Reset demo** untuk mengulang.

| Fase | Menu |
|---|---|
| **1** | Kerangka PROD dan Beranda CK, Data Stok, Pembelian, Daftar Stok, Stok Opname, Stok Terbuang, Absensi CK/Outlet/freelance, Checkpoint Logistik |
| **2** | Acuan Produksi, Rencana Produksi, Log Produksi, Daftar Log, Penjualan CK ke Outlet |

Di sidebar, buka **Produksi CK** untuk melihat **Data Stok**, **Pembelian**, **Stok**, **Produksi**, dan **Penjualan**. Label fase ada di panel review. Prototipe dibuka sebagai **Owner**. Pilih **Inventory** untuk mencoba pembelian dan stok. Pilih **PPIC** untuk mencoba Rencana dan Log serta melihat contoh pembatasan harga pada Faktur.

## Aturan tampilan semua menu CK

- Kartu pertama di setiap halaman memuat **Kembali**, judul, subjudul atau nomor, pesan sistem bila ada, dan isi pertama. Di Detail Dokumen isi pertama adalah **Informasi**. Kelompok berikutnya memakai kartu terpisah.
- Daftar berisi data memakai tabel pada semua lebar. Gulir mendatar jika kolom tidak muat. Bayangan tepi menunjukkan arah gulir yang tersedia. Ikon mata pada kelima dokumen bernomor membuka halaman **Detail Dokumen** di semua lebar. Data master memakai panel kanan mulai 768 px dan halaman detail di bawah 768 px. **Kembali** atau **Tutup** memulihkan halaman, filter, dan posisi sebelumnya.
- Daftar utama, Detail barang, Kartu Stok, dan riwayat harga beli memakai paging dengan nilai awal 25 dan pilihan 25, 50, 75, 100. Seluruh kontrol tetap tersedia di HP dan saat hanya ada satu halaman. Hasil kosong memakai pola data kosong tanpa paging. **Supplier** punya puluhan baris untuk mencoba loncat halaman. Untuk mencoba banyak versi, buka **Produk Demo 01 → Riwayat versi**.
- Letakkan aksi berbahaya bergaris merah di kiri, berupa ikon tong sampah pada form atau ikon dengan teks pada dialog. Kelompok kanan berurutan **Batal → Simpan Draf → Simpan** sesuai aksi yang tersedia. Gunakan satu tombol utama dan taruh paling kanan, misalnya **Terapkan** atau **Kirim**. Dialog jadwal memakai **Hapus jadwal** di kiri serta **Batal → Terapkan** di kanan.
- Bar aksi semua form halaman penuh berada di dasar layar dan mengikuti kolom kartu. Di HP, bar selebar area aplikasi dengan tombol 40 px. Di dialog, aksi tetap di dalam dialog dengan area polos dan penanda fokus keyboard.
- Gunakan **Tutup** di kanan untuk dialog informasi satu tombol. Gunakan **Batal** ketika keluar akan membuang perubahan.
- Isian mengikuti ukuran tombol. Label form berada di atas isian dan kontrol yang berkaitan tetap sebaris selama muat. Badge status berada di kartu Informasi dokumen atau di kepala detail data master. Token ukuran dan lebar ada di [DESIGN.md](DESIGN.md).
- Isian terkunci berwarna abu muda, dilewati saat menekan Tab, dan tetap diam saat diklik.

## Penyesuaian Revisi 10

- **Tabel bergulir.** Buka Daftar Stok, lalu geser tabel ke samping. Nama Barang dan judulnya tetap di kiri. Pada dialog Atur Barang, checkbox dan Nama tetap terlihat saat tabel bergulir. Teks acuan yang panjang membungkus pada layar sempit.
- **Rincian Barang Stok Opname.** Buat Opname dan pilih Isian Contoh serta Tepung Contoh. Isi **1 pak** dan **22 g** pada Isian, lalu **1 sak**, **2 kg**, dan **3 g** pada Tepung. Di laptop, periksa total **1.022 g** dan **27.003 g** sejajar dengan isian satuan, Selisih, Catatan, dan Aksi. Buka Detail Dokumen setelah menyimpan untuk melihat ringkasannya. Di HP, isian dan total tersusun di kolom Stok fisik.
- **QC turunan.** Jika Log Olah berstatus QC **Tidak Lolos** dan hasil packing tercatat **10 pack** tanpa keputusan QC tersendiri, seluruh **10 pack** masuk Stok Terbuang otomatis. Saat QC packing diisi, keputusan itu menentukan hasil packing. Contoh, QC packing **Tidak Lolos** dengan Jumlah Tidak Lolos **2 pack** menyisakan **2 pack** di Stok Terbuang.
- **Desain di pen.dev.** Paket A memuat token dan komponen baku. Layar dan alur diperiksa langsung di prototipe HTML.

## Penyesuaian Revisi 9

- **Tabel dan Nomor.** Pada form Purchase Order, tambahkan **Tepung Contoh**. Kotak Jumlah dan Harga Satuan mengisi kolom dengan angka rata kanan. Dropdown satuan dan teks rata kiri. **Nomor** baca saja ada di ujung kanan baris Tanggal Dokumen dan Supplier pada laptop. Simpan Draf lalu buka ulang untuk melihat nomor terbit. Pola yang sama dipakai pada Faktur, Opname, Terbuang, Penjualan, dan Log.
- **Pengalih tabel Log Produksi.** Gunakan **Hari Ini**, **Lanjutan**, atau **Rekap Packing** untuk menampilkan satu tabel. Pilih tanggal **23 Nov 2026** untuk melihat Lanjutan terpilih ketika Hari Ini kosong. Coba membuka detail lalu **Kembali ke Log Produksi**. Tanggal, segmen, paging, fokus, dan gulir dipulihkan. Segmen kosong masih dapat dibuka.
- **Void Stok Terbuang pada contoh.** Reset demo, cari **Garam Contoh** di Daftar Stok, lalu Void dokumen **ST-20261121-002** dari menu Stok Terbuang. Daftar Stok menunjukkan **Terbuang 120 → 0 g** dan saldo **0 → 120 g**. Masuk tetap sama. Void Penjualan mengurangi Terjual, dan Koreksi Pemakaian positif mengurangi Pakai Produksi. Jika periode hanya memuat pembalik, nilai bersih kolom asal dapat negatif.
- **Detail Stok dan Opname.** Pada **Tepung Contoh**, Harga Modal Rata-rata menampilkan **Rp16/g · Rp16.000/kg · Rp400.000/sak** bagi peran yang berhak melihat harga. Di **Buat Opname**, isi **1 sak, 2 kg, dan 3 g**. Stok sistem tampil di kotak baca saja **1.850 g**, total fisik menjadi **27.003 g**, dan Selisih menjadi **+25.153 g**. Panel **Kolom** memakai sakelar rata kanan dengan garis sama panjang.
- **QC parsial pada contoh.** Reset demo. **Produk Contoh QC** sudah punya **100 pack** dari packing 20 November dan dua Penjualan pada 21 dan 22 November senilai **30 pack**. Buka **Log Produksi**, pilih **23 Nov 2026** sebagai hari simulasi keputusan, lalu buka **Daftar Log** dan cari **LP-20261120-004**. Klik pensil **Ubah Packing**, pilih **Tidak Lolos**, ubah **Jumlah Tidak Lolos** dari 100 ke 20, isi Catatan, lalu simpan. **Stok Terbuang** memuat **Gagal QC · 20 pack** tanggal 23 November. Detail Stok menunjukkan **50 pack**. Jika Daftar Stok masih berakhir 22 November, hapus filter tanggal atau perpanjang sampai tanggal 23. Ubah jumlah untuk melihat dokumen otomatis diperbarui, atau pilih **Lolos** untuk melihat dokumen menjadi Void dan stok kembali 70 pack.
- **Tanggal Gagal QC.** Opsi A owner memakai tanggal keputusan, minimal tanggal packing. Dalam demo, hari keputusan berasal dari hari simulasi Log jika lebih baru dari hari demo. Edit jumlah pada keputusan yang sama mempertahankan tanggal awal. Isi **Jumlah Tidak Lolos** di Log packing wajib positif dan tidak boleh melampaui hasil packing. Catatan QC tetap wajib.

## Penyesuaian Revisi 8

- **Daftar Stok.** Di laptop, Cari, Tanggal, Jenis, Kategori, Status, dan **Kolom** berada sebaris. Panel berisi **Kolom Utama**, **Rincian Masuk**, **Rincian Keluar**, dan **Rincian Selisih Opname**. Rincian mati saat pertama dibuka. Nyalakan satu rincian dan pilih **Terapkan** untuk melihat kepala tabel dua tingkat. Nama Barang dan Aksi selalu tampil. **Hasil Produksi**, **Terjual**, dan **Pakai Produksi** baru terisi pada fase 2. Prototipe semua fase menampilkan pilihan ketiganya.
- **Rincian saldo.** Stok awal masuk **Awal**. Gunakan **Akhir = Awal + Masuk − Keluar + Selisih Opname**. **Masuk** berisi Faktur dan Hasil Produksi. **Keluar** berisi Terjual, Terbuang, dan Pakai Produksi. **Selisih Opname** menjumlahkan **Selisih Hitung** dan **Telat Input** sesuai tandanya. Void dan koreksi mengurangi kolom asalnya. Nol tampil **0**.
- **Detail Stok.** Cari **Tepung Contoh** lalu klik ikon mata. Kartu Informasi Stok memuat **Stok Sekarang** dan konversi. Pergerakan Stok memakai **Stok Setelah** untuk saldo berjalan. Klik mata pada rujukan untuk membuka dokumen, lalu **Kembali ke Detail Stok**. Kembali lagi ke daftar untuk melihat filter, paging, dan posisi gulir dipulihkan. Harga tersedia bagi peran yang berhak melihat harga beli.
- **Opname per satuan.** Tambahkan Tepung Contoh di **Buat Opname**. Isi **1 sak** dan **2 kg** untuk melihat **25.000 + 2.000 = 27.000 g**. Biarkan g kosong untuk menganggapnya nol. Simpan Draf dan buka kembali untuk melihat rincian yang sama.
- **Stok minus.** Coba buang **2 sak** Tepung Contoh saat tersedia **1.850 g**. Galat per baris menampilkan **50.000 g (2 sak)**. Draf dapat disimpan. Simpan final memeriksa tanggal dokumen dan setiap tanggal sesudahnya. Untuk Void, buka Faktur **FP-20261120-002** saat Garam Contoh sudah terpakai. Void ditahan. Void Stok Terbuang dapat mengembalikan stok.
- **Produksi dan QC.** Log Produksi, Stok Terbuang otomatis Gagal QC, dan Koreksi Pemakaian tetap dapat menghasilkan stok minus dengan peringatan beserta angkanya. Edit Log packing, pilih QC **Tidak Lolos**, isi catatan, lalu simpan untuk melihat dokumen otomatis dengan rujukan Log.
- **Angka tempelan.** Gunakan format Indonesia saat menempel. Ubah format angka di sumber lebih dulu bila spreadsheet memakai pemisah Inggris.

## Penyesuaian Revisi 7

- **Catatan dan teks panjang.** Form dokumen, Supplier, Log, Koreksi pemakaian, Alasan Void, Absensi, dan Logistik menyediakan textarea sekitar empat baris dengan tinggi minimum 120 px.
- **Angka saat diketik.** Di Purchase Order, pilih **Garam Contoh** dan isi jumlah `22222` serta harga `8`. Isian menampilkan **22.222** dan **Rp8**, dengan total **Rp177.776**. Coba Simpan Draf lalu buka kembali. Masukkan `1250,5` untuk melihat format **1.250,5**. Aturan yang sama berlaku pada Min stok, konversi dan harga, jumlah dokumen, jadwal, takaran, batch, berat, hasil produksi, dan koreksi saldo. **Ke Halaman** memakai bilangan bulat polos.
- **Kartu pertama.** Setelah menyimpan dokumen final, lihat **Dokumen tersimpan** dan **Informasi** di kartu yang sama dengan judul serta nomor dokumen. Gulir ke **Detail** dan **Riwayat status** untuk melihat kartu berikutnya.

## Penyesuaian Revisi 6

- **Simpan final.** Purchase Order, Faktur Pembelian, Stok Opname, Stok Terbuang, dan Penjualan CK memvalidasi isian sebelum membuka dialog. Tekan **Batal** untuk melanjutkan edit atau **Ya, Simpan** untuk menyelesaikan dokumen. **Simpan Draf** langsung menyimpan. Rencana, Log, dan Acuan Produksi mengikuti alur masing-masing.
- **Tabel tanpa paging.** Atur Barang, Atur bahan dan sub-resep, Atur produk, Catat Log, dan Salin teks memuat semua hasil dan membatasi tinggi area gulir tabel. Informasi Satuan dan Riwayat status juga tampil tanpa paging. Daftar utama, Detail barang, Kartu Stok, serta riwayat harga beli tetap berpaging.

## Komponen baku revisi 4 bagian 4

- **Bar filter.** Cari melalui kotak berikon kaca pembesar. Dropdown menampilkan nilai aktif di dalam kotak. Pencarian, tanggal, dan dropdown berbagi satu baris selama muat. Di Daftar Stok, **Semua jenis** memuat Semua/Produk/Bahan dan tombol **Kolom** berada di bar filter.
- **Kalender.** Pada Purchase Order, Faktur, Daftar Stok, Opname, Stok Terbuang, Daftar Log, dan Penjualan, klik ikon kalender untuk memilih rentang. Klik 23 November dua kali untuk menghasilkan **23 Nov 2026 - 23 Nov 2026**, lalu coba **Batal** dan **Terapkan**. Pada lebar di bawah 768 px, geser chip pilihan cepat di atas kalender. Rencana Produksi dan Log Produksi tetap bisa dipilih per hari dengan kalender yang sama. Isian tanggal tunggal pada form tetap memakai input bawaan perangkat.
- **Tanggal demo.** Pilihan **Hari Ini** memakai 22 November 2026 agar rencana dan log awal langsung muncul. Daftar dokumen mulai dengan **Semua tanggal**. Daftar Stok mulai dari tanggal buka stok sampai hari demo, dan Daftar Log mulai dari bulan demo. Tombol **Hapus filter** di kiri popup rentang langsung menutupnya dan mengembalikan daftar ke **Semua tanggal**. Daftar Stok menghitung saldo dari seluruh mutasi yang tercatat. Rencana dan Log memakai satu tanggal produksi.
- **Atur Barang, bahan, dan produk.** Gulir semua hasil dalam tabel dengan kepala tetap terlihat. Checkbox kepala memilih semua hasil filter yang dapat dipilih. Cari atau ganti kategori setelah mencentang beberapa barang untuk melihat pilihan di luar filter tetap tersimpan. Pilihan masuk ke form sesudah **Terapkan**. Di HP, geser tabel mendatar bila perlu.
- **Buang baris draf.** Di form, geser tabel sampai kolom **Aksi**, lalu klik tong sampah. Baris dibuang langsung. Coba isi jumlah dan harga dua barang, lalu buang satu untuk melihat total berubah. Barang yang tersisa mempertahankan isian. Dokumen final dan bahan Acuan aktif memakai rincian hanya-baca. Rencana yang sudah bernomor tetap memakai Void.
- **Pustaka.** Kalender dibuat inline agar prototipe berfungsi luring. Perbandingan Litepicker dan easepick serta catatan HtmlService ada di [DESIGN.md](DESIGN.md).
- **Prototipe kepadatan.** `opsi-kepadatan/index.html` berasal dari purwarupa pembanding Padat/Nyaman pada commit `f96764e`. Pilihan kepadatan tersedia di panel review `index.html` utama. Berkas pembanding dihapus sehingga semua rute demo dibuka dari satu HTML.

## Komponen baku bagian 5

- **Data kosong.** Pola baku mempertahankan kepala tabel, lalu menampilkan ilustrasi, judul, keterangan, dan satu aksi yang sesuai. Pilih **Keadaan → Kosong** di panel review untuk melihat daftar yang belum berisi data, lalu coba aksi tambah. Pilih **Normal** dan cari teks yang tidak cocok untuk melihat hasil filter kosong dengan aksi **Atur ulang filter**. Pada tabel form dan dialog, susunannya sama dengan ilustrasi dan jarak lebih ringkas. Rincian draf yang kosong menawarkan **Atur Barang** atau **Atur produk**.
- **Jenis stok.** Keputusan owner menetapkan dropdown **Semua jenis** di bar filter. Pilihan **Produk** dan **Bahan** tersedia dari dropdown. Ketentuan ini mengganti bentuk tab pada keputusan 72 PRD.
- **Isian berkaitan satu baris.** Pada laptop mulai 1024 px, cek empat isian identitas di Tambah/Ubah Bahan Baku dan Supplier. Di tablet, identitas dapat menjadi dua baris. Di HP, identitas ditumpuk. Cek juga kelompok isian pada Faktur, Acuan Baru, dan Log Produksi.
- **Toggle.** Coba **Status Aktif** di Bahan Baku atau Supplier dan **Aktifkan monitor persediaan** di Bahan Baku. Teks ON/OFF tetap di dalam trek 24 px pada laptop dan 28 px pada sentuhan. Label samping tetap. Min tampil saat Monitor ON. Untuk jadwal, hari mingguan tetap dapat dicentang dan **Hapus jadwal** mengosongkan jadwal yang aktif.
- **Frekuensi opname.** Coba Senin dan Selasa pada mode Mingguan. Di Bulanan, coba tanggal 31 dan **Hari ke-n dalam bulan → Senin → Kedua**. Perhatikan ringkasan, contoh tanggal, serta lajur Hari dan Urutan yang sejajar.
- **Bar aksi form.** Bandingkan Tambah Supplier yang pendek dan Purchase Order dengan 12 barang. Gulir sampai Catatan, lalu buka atau kecilkan sidebar di laptop. Bar tetap di dasar dan mengikuti lebar kolom. Pada HP, bar memakai inset aman dan mengikuti batas bawah area tampak saat keyboard membuka. Dialog tetap memakai aksi internal.
- **Navigasi.** **Kembali ke …** tampil tanpa garis bawah pada keadaan normal. Tekan Tab untuk memperlihatkan **Lewati ke isi** berwarna merah dan lanjutkan ke isi dengan Enter.

## Aturan hapus

- Ikon tong sampah bergaris merah di kiri bilah tersedia pada mode Ubah bagi peran yang diberi hak. Untuk Bahan Baku dan Supplier, pilih **Owner** (Nara Contoh) atau **Manager** (Rani Contoh) di panel demo. **Inventory** (Raka Contoh) dapat mengubah data.
- Data yang bebas dari pemakaian dapat dihapus lewat konfirmasi dengan **Hapus** bergaris merah di kiri dan **Batal** di kanan. Data hilang dari daftar dan pilihan transaksi baru. Nomor dokumen, SKU, dan nama Supplier tetap tersedia di riwayat. Untuk data yang masih dipakai, dialog menampilkan daftar rujukan serta **Buka**.
- Keputusan owner **1 A** berlaku untuk kedua arah. Bila koreksi atau Void mengubah saldo bahan terhapus, catat satu entri otomatis **Koreksi bahan terhapus** di Stok Terbuang. Detail menampilkan selisih bertanda plus atau minus, penyesuaian dengan tanda kebalikannya, dan rujukan dokumen asal. Saldo kembali nol dan bahan tetap tersembunyi. Entri otomatis dilindungi dari Void.
- Coba **Tepung Contoh** untuk melihat resep, Purchase Order draf, dan saldo. **Supplier Contoh A** dirujuk oleh Purchase Order draf dan **Supplier Contoh B** oleh Faktur draf. **Garam Contoh** dan **Supplier Contoh C** dapat dihapus. Faktur final **FP-20261120-002** tetap menampilkan keduanya.
- Purchase Order tetap memilih Supplier. Faktur belanja langsung juga memilih Supplier, sementara Faktur dari Purchase Order mengikuti Supplier pesanan. Penghapusan Supplier ditahan jika masih dirujuk Purchase Order draf atau Faktur belum final.

## Absensi dan Logistik

- Buka **Absensi → Absen Team CK** atau **Absen freelance**. Untuk tim outlet, pindah ke workspace **Outlet**. Gunakan **MASUK** atau **PULANG** untuk membuka komponen foto yang sama. Untuk Logistik, pindah ke **Head Office → Logistik dan Maintenance → CheckPoint logistik**, lalu pilih **Berangkat dari Central Kitchen** atau **Tiba di Outlet Contoh**.
- Di bawah 768 px, foto persegi selebar isi kartu berada di atas, lalu informasi dan isian, lalu tombol ambil foto. **Kirim** berada di bar aksi form. Mulai 768 px, foto di kiri dan informasi di kanan.
- Pilih **Keadaan** untuk mencoba sebelum dan sesudah foto, pencarian GPS, izin lokasi ditolak, sinyal tidak tersedia, akurasi kurang baik, di luar area, di luar jadwal, pulang lebih cepat, terlambat, siap kirim, berhasil, galat, dan antre luring. Alur demo menggunakan nama, jadwal, titik, dan respons fiktif. Foto yang dipilih dapat dipratinjau dan dikompresi di browser. Lokasi, respons server, dan antrean hanya simulasi selama tab terbuka.
- Terapkan tata letak ini ke PROD pada layar Absen MASUK/PULANG Outlet, CK, dan freelance, serta form Berangkat/Tiba Logistik. Pertahankan alur dan teks PROD, termasuk izin dan akurasi GPS, radius, jadwal, alasan, validasi, penyimpanan luring, serta umpan balik pengiriman.

## Satu berkas prototipe

Semua modul memakai `index.html` yang sama dan berpindah melalui sidebar. Saat menambah modul, daftarkan rute dan judul di `routes`, sambungkan fungsi layar di `views`, lalu tambahkan item ke grup atau area yang tepat di `navigationGroups`. Gunakan token dan komponen yang sudah ada, catat modul dan fase di panel review, dan tambahkan data fiktif untuk keadaan normal, kosong, memuat, galat, dan berhasil. Uji rute dan kerangka pada 360, 768, dan 1364 px.

## Paritas PROD

| Elemen | Sumber dan keputusan penerapan |
|---|---|
| Token, logo, header, drawer dan collapse | Diambil dari `src/ui/css.html` dan `src/ui/Index.html`. Logo sama dengan data gambar PROD. Dimensi dari sumber mencakup sidebar 264 px, sidebar kecil 80 px, drawer maksimal 320 px, header HP 80 px, header tablet/laptop 76 px, dan kontrol navigasi 44 px. |
| Workspace, Cari menu, item aktif, ikon dan breadcrumb | Mengikuti markup dan ikon `src/ui/js-kerangka.html`. Kerangka memakai pencarian per area, chevron grup, garis merah aktif, serta breadcrumb yang tampil mulai 768 px. Pembelian memakai ikon dokumen dari set yang sama dan Stok memakai ikon kotak. |
| Beranda Central Kitchen | Struktur, kartu Absensi, Pengajuan, Menu lain, dan teks layanan diambil dari `src/ui/view-ck.html`. Dua ubin Produksi berstatus Segera pada sumber diganti satu kartu Produksi CK yang membuka prototipe. Submenu Produksi CK memakai struktur modul ini. |
| Latar kolom halaman | **Perubahan PROD Fase 1, disetujui owner.** `src/ui/css.html` memakai `body` putih, dan `.main` belum memiliki latar sendiri. Prototipe memberi kolom halaman `--bg` (`#F2F3F5`) pada seluruh lebar. Sidebar, header, dan kartu memakai `--surface`. |
| Versi dan info Beranda CK | Fase 1 CK juga mengubah PROD. Pertahankan satu teks versi di kaki sidebar, hapus pengulangan versi di bawah konten, dan hapus kotak biru pemeriksaan HRD di Beranda CK. Prototipe menampilkan versi bawaan dari sumber. |
| Absensi dan CheckPoint | Penempatan foto dan tombol menurut lebar layar adalah perubahan Fase 1 yang juga diterapkan ke PROD. Nama, jam, GPS dan respons jaringan dalam prototipe fiktif. |
| Selisih prototipe | Panel review berada di luar kerangka. Akses Head Office dan identitas peran memakai simulasi lokal. Pengajuan, Menu lain, Ambil barang, dan Maintenance sudah punya pintu navigasi dan menampilkan keadaan **Belum tersedia di prototipe**. Isi Produksi CK memakai komponen CK yang disetujui owner. Font memakai font lokal atau fallback perangkat saat luring. Paritas diukur dari berkas sumber yang dapat dibaca. |

## Alur yang bisa dicoba

1. Buka **Bahan Baku** → **Tambah Bahan Baku**. Coba **Simpan** dengan form kosong untuk melihat galat. Pilih **+ Kategori baru**, ubah **Aktifkan monitor persediaan** antara ON dan OFF, lalu coba jadwal harian, mingguan, atau bulanan. **Tambah Satuan** bisa dipakai hingga tiga baris. Coba konversi 0 atau SKU satuan kembar. **Bumbu Contoh** memperagakan harga modal rata-rata. **Minyak Contoh** memperagakan keadaan belum ada Faktur atau harga awal.
2. Buka **Purchase Order → Buat Purchase Order**, pilih Supplier, lalu gunakan **Atur Barang**. Coba **Simpan → Ya, Simpan** untuk menerbitkan nomor dan membuka Detail Purchase Order. **Simpan Draf** menerbitkan nomor yang sama untuk alur bertahap. Di Detail, buka **Tindakan → Cetak Purchase Order → Ya, Lanjutkan** untuk mencetak A4. **Tindakan → Salin teks** menampilkan ringkasan dan tombol **Salin**.
3. Dari **Purchase Order** bernomor `PO-20261121-001`, buka **Tindakan → Buat Faktur Pembelian**. Simpan 3 kg Tepung dengan **Simpan → Ya, Simpan**, lalu buka kembali pesanan dan buat Faktur kedua. Tabel menunjukkan Dipesan 5, Sudah diterima 3, dan Sisa 2 sebelum diisi. Coba 5 kg untuk melihat galat, lalu simpan 2 kg dan cek pesanan berstatus Diterima. **Buat Faktur** di kepala daftar tetap menyediakan Belanja langsung dengan **Atur Barang**.
4. Buka **Daftar Stok** untuk memilih jenis, kategori, periode, dan kolom. Coba **Buat Opname** dan **Buat Stok Terbuang**. Cek saldo sesudah **Simpan → Ya, Simpan** dan sesudah Void. Nomor Void tetap tercatat dan dokumen pengganti mendapat nomor baru.
5. Buka **Rencana Produksi** → **Buat Rencana** → **Atur produk**. Simpan rencana aktif lalu buka **Catat Log**. Isi hasil real dan, untuk bahan **Ditimbang proses**, berat sebelum dan sesudah. Acuan memakai median lima pengukuran terakhir untuk saran susut yang perlu disetujui Owner.
6. Dari Log olah yang sudah disimpan, pilih **Catat packing**. Simpan Hasil packing dengan status **Packing**. Stok produk sudah tersedia untuk penjualan sebelum QC. Lihat **Hasil packing** dan **Waste packing** di Log Produksi dan Daftar Log. Coba **Ubah packing** untuk simulasi QC Tidak Lolos. Simpan QC Tidak Lolos dengan catatan untuk membuat Stok Terbuang otomatis beralasan Gagal QC.
7. Buka **Buat Penjualan**. Pilih produk yang telah dipacking, isi jumlah dan harga per baris, pilih **Simpan → Ya, Simpan** untuk langsung menyelesaikan dokumen atau gunakan **Simpan Draf** untuk melanjutkan nanti. **PDF / Cetak Surat Jalan** membuka pratinjau di detail final. Gunakan dialog browser untuk memilih PDF atau printer.
8. Panel **Keadaan** menyediakan simulasi Kosong, Memuat, Galat, Berhasil, dan Dibatasi. **Uji masuk** membuka gerbang bersama. Kode fiktif **CONTOH** membawa pengguna ke beranda Produksi CK dengan nama dari peran demo. Tombol **Kembali ke …** ada di kiri sebelum judul pada setiap layar yang punya induk.
9. Buka **Supplier** → **Tambah Supplier**. Coba **Simpan** sebelum mengisi nama dan telepon atau isi nama yang sudah dipakai dengan casing berbeda. Nama Supplier wajib unik. Telepon bisa sama. Cari data lewat nama atau telepon. Di kolom **Aksi**, pakai ikon mata untuk melihat detail atau ikon pensil untuk mengubah kontak atau status.
10. Di **Bahan Baku**, buka jadwal bulanan tanggal 31 untuk melihat contoh bulan yang dilewati. Coba isi SKU bahan dengan SKU satuan yang sudah ada. Buka kembali bahan yang sudah disimpan untuk melihat satuan dasar terkunci. Gulir form Bahan Baku atau Purchase Order untuk mencoba bilah aksi di bawah layar.
11. Buka **Ubah Tepung Contoh** untuk melihat Min **1.200 g** walau tersedia satuan tambahan kg dan sak. Minyak Contoh menunjukkan Min **250 ml**. Pada bahan baru, isi nama satuan pertama untuk melihat satuan Min berubah.
12. Hapus **Garam Contoh**, lalu Void Stok Terbuang **ST-20261121-002**. Buka entri **Koreksi bahan terhapus** yang baru di Stok Terbuang. Periksa bahwa rujukan dokumen tampil dan Garam Contoh tetap tersembunyi dari daftar serta transaksi baru.
13. Pada detail Faktur **FP-20261120-002**, pilih **Riwayat stok Garam Contoh → Koreksi pemakaian**. Isi selisih untuk Log **LP-20261120-002**. Setelah tersimpan, periksa entri otomatis di Stok Terbuang.

14. Di **Bahan Baku**, ketik **Contoh** dalam pencarian. Saat hasil daftar utama kurang dari 25, pilih **Tampilkan 50**. Informasi Satuan di form dan detail Bahan Baku cukup digulir. Nomor 1, **Ke Halaman 1** dan jumlah hasil tetap terlihat. **Sebelumnya** serta **Selanjutnya** nonaktif. Cari kata yang tidak ada untuk melihat kepala tabel dan **Atur ulang filter** tanpa paging.
15. Di **Atur Barang**, gunakan kotak centang pada kepala tabel untuk memilih semua hasil filter. Gulir ke baris terakhir, lalu kosongkan satu centang untuk melihat keadaan campuran. Ubah pencarian atau kategori untuk mencoba bahwa pilihan di luar filter tetap tersimpan. Coba juga gulir tabel di **Catat Log** dan **Salin teks**. Ikon tambah terdapat pada aksi seperti **Tambah Bahan Baku**, **Tambah Satuan**, dan **Buat Purchase Order**.
16. Di **Tambah Bahan Baku**, tambahkan satuan dan ketik `1000` di Konversi serta `16000` di Harga Beli. Kotak menampilkan **1.000** dengan satuan dasar serta **Rp16.000**. Sisipkan satu digit di tengah untuk memeriksa posisi kursor. Harga pada baris Purchase Order dan Faktur memakai format yang sama.
17. Di **Daftar Stok**, cari **Bumbu Contoh**, buka ikon mata, lalu gulir ke **Riwayat Harga Beli**. Bandingkan dua Faktur di kolom **Lama**, **Baru**, dan **Harga modal rata-rata**. Di **Bahan Baku**, buka **Bumbu Contoh** untuk melihat harga modal hanya-baca. Buka **Minyak Contoh** untuk melihat tanda garis dan keterangan belum ada Faktur. Ubah peran ke PPIC untuk memeriksa pembatasan harga.
18. Buka detail Faktur final, pilih **Void**, lalu coba **Void dokumen** tanpa alasan dan isi alasan. Periksa saldo, harga modal, dan status Purchase Order. Untuk mencoba tanggal mundur, buat Faktur belanja langsung untuk Bumbu pada 20 November 2026. Sebelum menyimpan, form memberi peringatan saat ada mutasi Bumbu setelah tanggal pilihan.
19. Buka ikon mata pada Stok Opname, Stok Terbuang, Faktur Pembelian, dan Penjualan CK. Bandingkan susunan Informasi, Detail, Riwayat status, dan bar bawah. Pada Penjualan final, pilih **Tindakan → PDF / Cetak Surat Jalan**. Untuk menguji pemulihan daftar, pilih filter atau halaman terlebih dahulu, buka detail, lalu pilih **Tutup**.

**Komponen Revisi 5.** Paket A memuat A-08 sampai A-22. Spesifikasi ukuran, keadaan, perilaku HP, dan aksesibilitas tersedia di [DESIGN.md](DESIGN.md#komponen-bersama-revisi-5).

## Contoh Selisih Opname dan Telat Input (revisi 12)

1. Buka **Stok → Daftar Stok** dan cari **Bahan Contoh Opname**. Dengan periode bawaan 20–22 Nov 2026, baris menampilkan **Awal 100**, **Masuk 20**, **Keluar 0**, **Selisih Opname −30**, dan **Akhir 90**. Buka **Kolom → Rincian Selisih Opname**, nyalakan **Selisih Hitung** dan **Telat Input**, lalu **Terapkan**. Geser tabel untuk melihat **−10** dan **−20** di bawah grup **SELISIH OPNAME**.
2. Dengan rincian yang sama, ganti pencarian ke **Bahan Contoh Dua Opname**. Dua opname final, **SO-20261121-098** dan **SO-20261122-098**, mencatat **+5 g** dan **−3 g**. Daftar Stok menampilkan **Selisih Hitung +2**, **Selisih Opname 2**, **Telat Input 0**, dan **Akhir 102**. Masuk dan Keluar masing-masing **0**.
3. Buka **Stok → Stok Opname**, cari **SO-20261121-099**, lalu buka ikon mata. Di **Detail** terlihat stok fisik **90 g** dan ringkasan **Selisih saat hitung −10 g · Telat input −20 g (1 dokumen) · Total −30 g**. Ikon mata pada tabel **Telat Input** membuka Faktur **FP-20261120-003**. Pada **Detail Stok → Pergerakan Stok**, baris **Penyesuaian telat input** bertanggal 21 Nov 2026 menampilkan tanggal dokumen 20 Nov dan tanggal input 22 Nov, dengan **Stok Setelah 90 g**.
4. Untuk melihat popup, buat Faktur pembelian langsung untuk **Bahan Contoh Opname**, pilih tanggal **20 atau 21 Nov 2026**, isi jumlah dan harga, lalu pilih **Simpan**. Pesan **Telat Input** menjelaskan saldo sesudah opname tetap sama. Stok Terbuang, Penjualan, dan Log Produksi memakai patokan yang sama saat dokumennya berdampak pada stok. Stok Terbuang **121 g** pada 21 Nov ditolak ketika tersedia **120 g** sebelum penyesuaian opname.
5. Mulai ulang demo sebelum menguji Void. Void **FP-20261120-003** membuat **Telat Input 0** dengan saldo tetap **90 g**. Pada percobaan terpisah, Void **SO-20261121-099** membuat saldo **120 g**. Bila ada opname final berikutnya, penyesuaian aktif dibalik dari opname lama dan diteruskan ke opname berikutnya lewat mutasi baru.

## Dampak pembelian ke saldo dan harga modal

| Peristiwa | Efek ke stok | Efek ke harga modal bahan | Efek ke status Purchase Order | Efek ke HPP |
|---|---|---|---|---|
| Simpan Purchase Order | Tetap | Tetap | Menunggu | Snapshot tetap |
| Simpan Draf Faktur | Tetap | Tetap | Tetap | Snapshot tetap |
| Simpan Faktur final | Tambah jumlah diterima × konversi. Baris nol dilewati. | Rata-rata tertimbang dalam satuan dasar | Diproses jika ada sisa. Diterima saat semua sisa nol. Belanja langsung tidak terkait. | Snapshot tetap |
| Void Faktur | Mutasi pembalik mengurangi stok sejumlah penerimaan semula. Jika sudah ada opname patokan untuk tanggal itu, penyesuaian menjaga saldo fisik pada tanggal opname. | Putar ulang riwayat seolah Faktur Void tidak pernah ada. | Turunkan lagi dari seluruh Faktur final yang masih aktif. | Snapshot tetap |
| Simpan Faktur bertanggal mundur | Catat kenaikan pada tanggal Faktur. Opname final pertama pada atau setelah tanggal Faktur menyerap selisih lewat Telat Input. | Putar ulang secara kronologis. Form dan hasil simpan memberi petunjuk jika relevan. | Turunkan dari semua Faktur final aktif, termasuk yang bertanggal mundur. | Snapshot tetap |
| Opname, Stok Terbuang, produksi, Penjualan | Mutasi jumlah sesuai kejadian | Harga modal saat itu tetap. Jumlah memengaruhi basis Faktur berikutnya. | Tetap | Standar dibekukan ketika Acuan aktif. Snapshot aktual saat Simpan Log adalah temuan untuk PM. |

| Contoh per satuan dasar | Saldo sebelum | Harga sebelum | Pembelian | Harga modal sesudah |
|---|---:|---:|---:|---:|
| Bumbu Contoh · Faktur pertama | 210 g | Rp43/g | 500 g × Rp43/g | Rp43/g |
| Bumbu Contoh · Faktur kedua | 710 g | Rp43/g | 500 g × Rp60/g | (710 × 43 + 500 × 60) ÷ 1.210 = Rp50,024793…/g. Layar menampilkan Rp50/g. |
| Tepung · Faktur parsial | 1.850 g | Rp16/g | 3 kg × Rp20.000/kg = 3.000 g × Rp20/g | (1.850 × 16 + 3.000 × 20) ÷ 4.850 = Rp18,474227…/g |
| Saldo nol | 0 g | Rp10/g | 4 g × Rp20/g | Rp20/g |
| Saldo minus | −2 g | Rp10/g | 4 g × Rp20/g | Rp20/g |
| Void Faktur pertama dari dua penerimaan | 100 g di awal | Rp10/g | 100 g × Rp20/g tercatat Void, lalu 100 g × Rp30/g tetap final | (100 × 10 + 100 × 30) ÷ 200 = Rp20/g |
| Bumbu · Faktur bertanggal mundur | 210 g sebelum pembelian | Rp43/g | 100 g × Rp100/g sebelum dua Faktur demo | (210 × 43 + 100 × 100 + 500 × 43 + 500 × 60) ÷ 1.310 = Rp53,839695…/g |

Simpan presisi hitung sampai penyajian. Bila saldo positif tanpa harga awal, gunakan harga satuan dasar dari Faktur pertama. Untuk tanggal yang sama, opname awal menjadi saldo pembuka. Faktur dan mutasi barang berlangsung sebelum selisih opname reguler dan penyesuaiannya. Jika beberapa opname final ada di tanggal yang sama, urutkan berdasarkan nomor dokumen. Purchase Order dan Faktur memakai satuan asli baris. Daftar Stok memakai satuan dasar. Kartu stok menjelaskan konversi seperti **2 kg → 2.000 g**.

## Asumsi demo revisi 4

- Nama Supplier dibandingkan dengan mengabaikan spasi di ujung dan besar-kecil huruf. Galat di bawah isian Nama menyebut Supplier yang memakai nama itu. Nomor telepon disimpan sebagai teks agar pemisah dan angka nol di depan tetap tercatat.
- Dropdown pembelian memakai nama Supplier. Supplier Nonaktif masih tampil pada dokumen yang sudah merujuknya.
- Tombol Medium tetap aktif saat panel review hanya menyempitkan lebar di komputer. Tombol Large aktif pada lebar di bawah breakpoint laptop saat browser mendeteksi penunjuk utama sentuh.

## Asumsi demo revisi 3

- Panel review memakai satu identitas fiktif per peran dan satu kode demo. Penambahan kategori langsung berlaku selama sesi demo. Pencocokan kategori dan SKU mengabaikan spasi di ujung dan besar-kecil huruf.
- SKU bahan dan semua SKU satuan memakai satu daftar unik. Galat pada isian menyebut bahan atau satuan yang sudah memakai SKU tersebut.
- Frekuensi boleh dikosongkan. Jadwal baru mulai dari pilihan satu minggu pada Senin. Bulanan mendukung tanggal 1–31, hari pertama hingga kelima, serta hari terakhir dalam bulan. Bulan tanpa tanggal atau urutan yang dipilih dilewati. Pratinjau menghitung contoh tanggal dari tanggal demo. Eksekusi jadwal dan pengiriman email perlu implementasi aplikasi.
- Harga modal per satuan = harga modal rata-rata tertimbang per satuan dasar × faktor konversi. Satuan dasar dikunci setelah bahan pertama kali disimpan. Satuan yang sudah terpakai tetap tercatat pada dokumen lama. Form demo mengizinkan perubahan dan penghapusan satuan tambahan.
- Pembatasan unduhan mengikuti keputusan 87. Cetak Purchase Order dan Salin teks tetap mengikuti keputusan 85. Surat Jalan memakai penyimpanan PDF dari dialog cetak browser.

## Acuan

[Kontrak UI menu Majoo](../../UI-menu-majoo.md), [PRD keputusan 78–103](../../PRD.md#23-nov-2026--cakupan-menu-mengikuti-majoo-sumber-34-screenshot-di-referensi-majoo), dan [DESIGN](DESIGN.md) melengkapi prototipe. Untuk layar di bawah 768 px, gunakan ketentuan revisi owner terbaru pada README dan DESIGN untuk tabel, detail, dan tata letak foto. Peringatan stok di Produksi CK membuka Detail Stok barang terkait. Tautan lama `#kartu` mengarah ke Detail Stok. Tautan lama `#terima` dan `#kirim` mengarah ke Faktur dan Penjualan. Nomor dokumen, saldo, dan Sheet disimulasikan di browser.
