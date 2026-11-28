---
version: alpha
name: SSN Produksi dan Stok CK
description: Sistem desain untuk tabel, form, dan aksi di prototipe dua fase Produksi dan Stok CK.
colors:
  bg: "#F2F3F5"
  surface: "#FFFFFF"
  head: "#F7F8F9"
  ink: "#14161A"
  muted: "#5D626B"
  line: "#DFE1E5"
  accent: "#B8191E"
  primary: "{colors.accent}"
  info: "#1E4FA0"
  ok: "#1E6B3A"
typography:
  table:
    fontFamily: IBM Plex Sans
    fontSize: 13px
    lineHeight: 1.45
  field:
    fontFamily: IBM Plex Sans
    fontSize: 14px
rounded:
  base: 10px
spacing:
  table-row-padat: 41px
  table-row-nyaman: 57px
  table-inset-padat: 4px
  table-inset-nyaman: 6px
  table-inset-inline: 8px
  button-medium: 32px
  button-large: 40px
  hit: 44px
  switch-width: 54px
  switch-height: 24px
  switch-touch-height: 28px
  field-number: 88px
  field-short: 144px
  field-code: 192px
  field-name: 320px
  field-date: 144px
  field-date-range: 220px
  field-amount: 112px
  field-conversion: 192px
  field-padding: 10px
  field-row-gap: 12px
  dialog-width: 480px
  date-dialog-width: 744px
  item-dialog-width: 700px
  form-width: 44rem
  focused-width: 48rem
omitted:
  - section: components
    reason: Panduan komponen ditulis sebagai aturan penggunaan.
---

## Overview

Produksi dan Stok CK adalah ruang kerja dapur untuk merencanakan produksi, mencatat hasil, dan memantau stok. Tata letaknya mengutamakan data yang mudah dipindai dan aksi yang mudah dijangkau.

## Colors

Gunakan latar kepala tabel yang sama di semua tabel, aksen merah untuk aksi utama, dan biru untuk aksi teks di baris tabel.

**Perubahan PROD Fase 1.** Setel latar kolom halaman di luar kartu ke `--bg` (`#F2F3F5`) pada semua lebar. Sidebar, header, dan kartu tetap memakai `--surface`. CSS PROD saat ini menetapkan `body` putih dan belum memberi `.main` latar sendiri. Terapkan pada elemen utama kerangka agar kartu dan panel tetap putih. [Acuan CSS PROD](../../../../../src/ui/css.html)

## Typography

Gunakan IBM Plex Sans untuk label dan isi tabel. Pertahankan angka tabular agar saldo, jumlah, dan biaya mudah dibandingkan.

## Layout

- Gunakan area kerja terfokus untuk form dan daftar kerja seperti Rencana dan Log. Beri ruang penuh untuk tabel yang perlu memperlihatkan banyak kolom.
- Gunakan kelas lebar isian sesuai isi. Pakai lebar angka untuk nilai pendek, pendek untuk satuan atau status, kode untuk SKU dan telepon, serta nama untuk nama atau pencarian. Pakai lebar penuh kartu untuk alamat dan keterangan. Batasi lebar dialog dengan token dialog dan sisakan jarak dari tepi layar.
- Letakkan label form di atas isian. Gunakan kolom label tetap dalam dialog Frekuensi opname agar frasa jadwal tetap mudah dibaca.
- Gunakan jarak baris dan bantalan isian dari token bersama. Teks bantu cukup satu atau dua kalimat pendek.
- **Kartu pertama di setiap halaman.** Satukan **Kembali**, judul, subjudul atau nomor, aksi utama bila ada, pesan sistem bila ada, dan isi pertama dalam satu kartu putih. Letakkan Kembali sebelum judul di kiri atas. Daftar umum menggabungkan filter dan tabel utama. Detail Dokumen memuat Informasi di kartu pertama. Gunakan pola yang sama untuk form, detail data master di HP, Kartu Stok, serta halaman Acuan, Rencana, Log, Absensi, dan Logistik.
- Tempatkan kelompok berikutnya dalam kartu putih tersendiri dengan jarak antar kartu. Gunakan judul sesuai tugas, seperti Persediaan, Detail, Riwayat status, atau Rincian Barang. Pada daftar yang terdiri dari beberapa bagian, pertahankan setiap tabel dalam kartunya.
- **Kembali ke halaman asal.** Simpan konteks halaman sumber ketika membuka halaman lain. Sebut namanya pada tombol, misalnya **Kembali ke Daftar Stok**. Pulihkan filter, paging, posisi gulir, serta fokus pemicu bila tersedia. Untuk tautan langsung, pakai induk yang sesuai. Kembali browser mengikuti riwayat yang sama.
- **Masa tampil pesan sistem.** Tampilkan sukses, info, peringatan, atau galat di halaman tempat aksi selesai. Bersihkan saat membuka detail, menutup detail, mengganti menu, atau memakai Kembali browser. Pembaruan filter dan paging tetap berada di halaman yang sama. Validasi di bawah isian tetap tampil sesuai nilai isian.
- Garis bawah Kembali muncul saat hover atau fokus bila diperlukan. Tautan **Lewati ke isi** memakai merah SSN saat fokus keyboard. Aksi utama dapat berada di kanan judul pada laptop dan turun di bawah judul pada layar sempit.
- Untuk Purchase Order, Faktur Pembelian, Stok Opname, Stok Terbuang, dan Penjualan CK, ikon mata membuka halaman Detail Dokumen pada semua lebar. Untuk data master, gunakan panel kanan mulai 768 px serta halaman detail di bawahnya. Ikon mata di Daftar Stok dan Log Produksi membuka halaman detail di semua lebar. Rujukan Pergerakan Stok dan Riwayat Harga Beli langsung membuka halaman Detail Dokumen atau Detail Log Produksi. Kembalikan fokus ke ikon asal dan pulihkan halaman, filter, serta posisi gulir daftar. Buka pengeditan melalui Ubah, pensil, atau Lanjutkan Draf.

### Isian berkaitan satu baris

- Pada lebar mulai 1024 px, susun identitas Bahan Baku dalam urutan **Nama bahan → SKU bahan → Kategori → Status**. Susun identitas Supplier dalam urutan **Nama supplier → Telepon → Kota → Status**. Nama memiliki kolom paling lebar, dua atribut berikutnya berukuran sedang, dan Status paling sempit. Label dan kontrol sejajar. Tablet dapat memakai dua kolom, dan HP memakai satu kolom untuk kelompok identitas ini.
- Jaga satu baris untuk isian lain yang berkaitan selama lebar mencukupi. Kelompokkan tanggal, sumber, dan rujukan di Faktur, tanggal, produk, dan batch di Log luar rencana, serta tanggal dan hasil di packing. Nama produk, satuan hasil, dan hasil standar masuk satu kelompok pada Acuan Baru. Gunakan isian selebar kartu untuk alamat dan keterangan.
- Sejajarkan tepi bawah kontrol dalam satu baris dan pertahankan tinggi isian baku. Izinkan pembungkusan pada ruang sempit. Gunakan `min-width:0` atau `minmax(0,1fr)` agar label panjang, tanggal, dan dropdown tidak mendorong lebar halaman.
- **Nomor dokumen pada form.** Letakkan label **Nomor** dan kotak baca saja di ujung kanan baris pertama, sejajar dengan Tanggal Dokumen serta Supplier, rujukan, atau Outlet bila ada. Pakai latar `--head`, tinggi isian baku, dan teks yang tersedia bagi pembaca layar tanpa menjadi tempat Tab berhenti. Tampilkan **Otomatis saat disimpan** sampai nomor terbit. Pertahankan nomor saat membuka Draf atau mengubah Log tersimpan. Pada layar sempit, letakkan Nomor setelah isian terkait. Terapkan pada lima form dokumen dan Log Produksi. Rencana menyimpan nomor per baris produk. Lihat A-24.

## Components

- **Tabel.** Jadikan daftar Acuan Produksi sebagai patokan untuk tinggi baris, bantalan sel, garis pemisah, dan perataan vertikal. Gunakan struktur tabel dengan kepala kolom di semua lebar. Bungkus tabel lebar dalam area yang bisa digulir mendatar. Tampilkan bayangan tepi kanan selama masih ada kolom di kanan. Saat panel detail terbuka di tablet atau laptop, rapatkan kolom dan pertahankan kepala kolom. Letakkan **Aksi** paling kanan.
- **Kolom kiri beku.** Pada setiap tabel yang bergulir mendatar, pertahankan kolom paling kiri beserta kepala kolom. Bila kolom pertama berisi checkbox, bekukan checkbox dan kolom acuan di sebelahnya. Gunakan latar solid sesuai kepala atau baris, termasuk saat baris disorot atau dipilih. Tambahkan garis token `--line` di tepi kanan kolom beku terakhir setelah tabel mulai digeser. Jika kepala tabel juga lengket secara vertikal, letakkan sel sudut di atas sel yang bergeser pada kedua arah. Pada ruang sempit, batasi lebar kolom acuan dan bungkus teks panjang agar kolom lain tetap terlihat. Sediakan fokus keyboard pada area gulir berlabel dan sisakan jarak gulir bagi isian di sebelah kolom beku. Tabel yang muat tampil tanpa efek beku. Lihat A-24.
- **Perataan kolom.** Sejajarkan tepi kepala kolom dan sel lewat bantalan horizontal yang sama. Judul dan angka baca saja rata kanan. Pada kolom isian, kotak mengisi lebar sel dengan tinggi Medium/Large dan judul mengikuti tepi yang sama. Untuk jumlah, harga, dan konversi, judul serta angka di dalam kotak rata kanan. Teks bebas dan dropdown sejajar ke kiri. Checkbox di tengah, tindakan sejajar ke kanan. Pakai label aksesibel untuk isian, termasuk pada tabel tanpa label visual per baris. Saat sempit, gunakan gulir tabel atau pola label di atas isian untuk Informasi Satuan di HP. Pertahankan kepala tabel pada keadaan kosong dan ringkas galat di bawah isian terkait. Lihat A-24.
- **Paging.** Gunakan nilai awal 25 dan pilihan 25, 50, 75, 100 di daftar utama, tabel Detail barang, Kartu Stok, dan riwayat harga beli. Kontrol tetap terlihat untuk 1–24 baris. Tabel dalam dialog pilihan barang/bahan/produk, Catat Log, dan Salin teks menampilkan semua hasil dalam area gulir internal. Informasi Satuan dan Riwayat status memakai tabel sederhana tanpa paging. Lihat A-08.
- **Isian.** Gunakan tinggi Medium bersama tombol secara default, lalu Large pada layar sentuh HP atau tablet. Gunakan garis yang sama untuk isian form dan dialog, termasuk Nama kategori.
- **Isian teks panjang.** Pakai textarea selebar kelompok isian, tinggi minimum **120 px** atau sekitar empat baris, dengan resize vertikal. Terapkan pada Catatan, Alasan Void, dan keterangan bebas di halaman maupun dialog. Gunakan `note()` untuk kontrol standar. Tampilan Salin teks yang hanya-baca mengikuti pola salin.
- **Isian angka dan harga.** Gunakan `numericText()` untuk angka dengan label khusus, `fieldNumber()` untuk field angka berlabel, dan `priceField()` untuk harga berlabel. Saat mengetik dan membuka kembali nilai tersimpan, tampilkan titik ribuan dan koma desimal, misalnya **22.222** dan **1.250,5**. Harga memakai awalan **Rp** tanpa spasi, misalnya **Rp177.776**. Pertahankan posisi kursor serta keyboard numerik atau desimal. Baca nilai murni melalui `read()` atau `value()`, lalu jalankan validasi bisnis seperti wajib, nilai minimum, dan bilangan bulat. Angka tampilan memakai `n()`, harga `rp()`, dan persentase `percent()`, termasuk di Salin dan Cetak. Jumlah kerja dapat menampilkan sampai sembilan desimal. Rupiah dan persentase pada ringkasan memakai sampai dua desimal. **Ke Halaman** tetap memakai kontrol bilangan bulat untuk navigasi. Tanggal, jam, telepon, nomor dokumen, dan SKU mengikuti format identitasnya.
- **Nol dan tempel angka.** Tampilkan nol sebagai **0**, termasuk angka negatif yang dibulatkan menjadi nol. Isian dan tempelan mengikuti pemisah Indonesia. Sesuaikan angka berformat Inggris di sumber sebelum menempel.
- **Huruf kapital label.** Kapital di awal setiap kata pada menu, breadcrumb, judul halaman, judul bagian, judul dialog, dan label tombol. Kata penghubung seperti dan, di, ke, dari, per, atau tetap kecil di tengah. Pertahankan singkatan CK, SKU, HPP, dan QC. Teks penjelasan, nilai tabel, isi pesan, dan label isian memakai kapitalisasi kalimat.
- **Isian hanya-baca.** Gunakan latar abu muda dan kursor biasa. Untuk nilai terkunci seperti konversi satuan dasar dan harga modal, gunakan `readonly`, `disabled`, dan `tabindex="-1"` pada input. Gunakan `disabled` pada dropdown yang terkunci. Pertahankan tampilan yang sama saat diklik. Elemen ini dilewati saat menekan Tab dan tidak menampilkan garis fokus atau kursor teks. Ambil nilai tetap dari data saat menyimpan form.
- **Dropdown.** Sisakan ruang antara label pilihan, ikon panah, dan tepi kanan. Gunakan kontrol pilihan bawaan browser untuk keyboard dan perangkat sentuh.
- **Acuan Baru.** Tempatkan aksi di kanan judul Acuan Produksi di laptop. Pada layar sempit, izinkan aksi membungkus di area judul. Tampilkan hanya bagi Owner dan Manager.
- **Informasi Satuan.** Letakkan **Tambah Satuan** di sisi kanan judul bagian sebagai tombol merah Medium. Tampilkan angka konversi dan akhiran satuan dasar abu-abu di dalam satu kotak. Pada HP, tampilkan label di atas isian tiap baris. Pakai merah untuk bintang wajib, garis isian galat, dan pesan galat. Pakai latar abu muda untuk harga modal hanya baca.
- **Log Produksi.** Dekatkan status dan tindakan ke informasi produk di daftar. Buka rincian Log dari pengalih dalam halaman detail agar Kembali dapat memulihkan tabel sumber. Gunakan form satu produk untuk mencatat atau mengubah hasil.
- **Kerangka PROD.** Gunakan struktur, logo, token, ikon, dan CSS header, workspace, serta sidebar dari `src/ui`. Gunakan pola akordeon PROD untuk grup **Produksi CK**, dengan **Data Stok**, **Pembelian**, **Stok**, **Produksi**, dan **Penjualan** di dalamnya. Tampilkan versi di bagian bawah sidebar. Label fase berada di panel review.

### Kondisi data kosong

- Bedakan daftar kosong sejak awal dan hasil filter kosong. Untuk keadaan awal, gunakan judul spesifik seperti **Belum ada bahan baku**, satu kalimat penjelas, dan satu aksi kontekstual seperti **Tambah Bahan Baku** atau **Atur Barang**. Tampilkan aksi tambah bila peran dan konteks mengizinkan. Tabel ringkasan hanya-baca dapat menjelaskan cara data akan muncul.
- Untuk hasil filter kosong, pakai judul **Tidak ada … yang cocok dengan filter** dan aksi **Atur ulang filter**. Bar filter serta kepala kolom tetap tampil. Reset mengembalikan nilai awal dan halaman pertama. Pada dialog pilihan, centang barang tetap tercatat saat filter direset.
- Gunakan ilustrasi SVG garis tipis buatan SSN, berwarna merah primer untuk keadaan awal dan abu netral untuk hasil filter kosong. Beri `aria-hidden="true"`. Perlihatkan simulasi dari panel review di luar aplikasi.
- **Kepala tabel tetap tampil** pada kedua keadaan. Susun ilustrasi, judul tebal, keterangan, lalu aksi. Pada tabel di dalam dialog dan form, rapatkan jarak dan kecilkan ilustrasi dengan susunan yang sama. [Supabase Empty States](https://supabase.com/design-system/docs/ui-patterns/empty-states) · [Shopify Polaris Empty Search](https://shopify.dev/docs/apps/build/app-home/migrate-from-polaris-react/empty-search-result)

### Pengalih tabel

Gunakan `.seg` dari `src/ui/css.html` untuk beberapa tampilan alternatif di satu halaman. Letakkan setelah bar filter, sebelum tabel tunggal. Kelompok tombol mempunyai nama aksesibel dan satu tombol `aria-pressed="true"`. Gunakan `--head` untuk trek, `--surface` untuk segmen aktif, `--line` untuk garis, serta tinggi ketuk minimal 44 px. Enter dan Spasi mengaktifkan pilihan dan fokus tetap pada tombol yang dipilih. Di Log Produksi pakai **Hari Ini (n)**, **Lanjutan (n)**, dan **Rekap Packing (n)**. Awali dari Hari Ini atau segmen pertama yang berisi. Segmen kosong tetap bisa dipilih dan menampilkan kepala tabel serta keadaan kosong baku. Di HP, bentangkan trek selebar isi kartu dan izinkan label membungkus utuh. Saat Kembali dari detail, pulihkan tanggal, segmen, paging, fokus, dan posisi gulir pada tabel sumber. Lihat A-23.

### Toggle ON/OFF

- Pakai saklar untuk pengaturan biner seperti **Status Aktif** pada Bahan Baku dan Supplier, serta **Aktifkan monitor persediaan**. Label di samping saklar tetap sama ketika nilai berubah. Saklar Status tetap menyimpan nilai **Aktif/Nonaktif**. Pada Bahan Baku, Min muncul saat monitor ON. Dropdown status transaksi tetap memungkinkan beberapa status. Lingkaran hari opname memakai pilihan ganda dan jadwal dikelola lewat **Atur jadwal** serta **Hapus jadwal**.
- Gunakan trek ramping dengan label **ON/OFF** 10 px bobot medium di dalam trek. Pakai token sukses untuk ON, abu netral untuk OFF, serta bulatan putih dengan bayangan lembut. Geser bulatan dalam 170 ms. Hormati `prefers-reduced-motion` dan gunakan cincin fokus yang jelas. Luas klik tetap mencakup baris kontrol. Pakai tinggi trek yang lebih besar pada layar sentuh.
- Gunakan tombol dengan `role="switch"`, nama aksesibel yang tetap, dan `aria-checked` yang sinkron dengan nilai form. Enter, Spasi, dan klik mengubah nilai. [Apple HIG Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles) · [Carbon Toggle Accessibility](https://www.carbondesignsystem.com/building-blocks/core/components/toggle/accessibility) · [WAI-ARIA Switch](https://www.w3.org/WAI/ARIA/apg/patterns/switch/)

### Frekuensi opname

- Gunakan dialog ukuran baku dengan kolom label tetap. Letakkan **Ulangi setiap**, angka, dan satuan sebaris. Pada mode Bulanan, letakkan **Ulangi pada** di baris berikutnya. Tampilkan **Tanggal** atau pasangan **Hari** dan **Urutan** yang sejajar dan sama tinggi. Mode Mingguan memakai tujuh lingkaran dalam urutan Senin sampai Minggu.
- Satukan keterangan tentang bulan yang dilewati dan tanggal contoh dalam satu blok kecil abu-abu. Tampilkan ringkasan aktif dalam kotak lembut di atas aksi. Letakkan **Hapus jadwal** di kiri jika berlaku dan **Batal → Terapkan** di kanan.

### Bar filter

- Satukan filter daftar atau dialog dalam satu baris di dalam kartu. Urutkan pencarian, pemilih tanggal, lalu dropdown sesuai kebutuhan. Pada lebar yang tersedia, pencarian boleh tumbuh sampai lebar nama dan tetap lebih lebar dari dropdown. Bungkus kontrol ke baris berikutnya saat ruang habis, termasuk saat panel detail terbuka. Di HP, filter boleh bertumpuk.
- Tempatkan kaca pembesar dan placeholder **Cari …** di dalam kotak pencarian. Tampilkan nilai aktif di dalam dropdown, misalnya **Semua status**, **Semua kategori**, atau **Semua jenis**. Beri nama aksesibel melalui `aria-label`. Untuk tabel yang kolomnya bisa dipilih, tempatkan **Kolom** sebagai tombol sekunder berikon pengaturan di bar filter. Untuk Daftar Stok, satukan Cari, Tanggal, Jenis, Kategori, Status, dan Kolom dalam satu baris di laptop.
- Elemen filter mengikuti tinggi isian Medium dan Large untuk penunjuk sentuh. Terapkan pola ini pada semua daftar dan dialog CK serta menu berikutnya.
- Daftar Stok memakai dropdown **Semua jenis** dengan pilihan Semua jenis, Produk, dan Bahan. Keputusan owner bagian 5 ini mengganti bentuk tab pada keputusan 72 PRD.

### Panel Kolom

Buka panel dari tombol **Kolom**. Tampilkan satu baris selebar panel untuk tiap kolom pilihan, dengan nama di kiri, sakelar di kanan, dan garis pemisah `--line` selebar baris. Pakai trek sakelar bersama, 54 × 24 px pada laptop dan 54 × 28 px pada sentuh. Ikuti bentuk, token, dan fokus Toggle. Simpan lewat **Terapkan** dan pulihkan fokus ke tombol Kolom setelah panel ditutup. Batasi tinggi daftar agar dapat digulir dengan kaki aksi tetap terlihat. Identitas utama dan Aksi selalu tersedia di tabel. Panel mengikuti lebar layar yang tersedia. Lihat A-21.

### Daftar Stok dan Telat Input

- Urutan bawaan **Nama Barang → Jenis → Kategori → Satuan → Min → Awal → Masuk → Keluar → Selisih Opname → Akhir → Status → Aksi**. Gunakan `Akhir = Awal + Masuk − Keluar + Selisih Opname`. Catat opname awal impor di **Awal**.
- Kelompokkan panel **Kolom** menjadi **Kolom Utama**, **Rincian Masuk**, **Rincian Keluar**, dan **Rincian Selisih Opname**. Rincian mati saat pertama dibuka. Memilih rincian juga menampilkan total grupnya.
- **Masuk** merangkum **Faktur** dan **Hasil Produksi**. **Keluar** merangkum **Terjual**, **Terbuang**, dan **Pakai Produksi**. **Selisih Opname** menjumlahkan **Selisih Hitung** dan **Telat Input** sesuai tandanya. Tampilkan total positif sebagai angka biasa, rincian positif dengan `+`, dan nilai negatif dengan `−`. Void dan koreksi mengurangi kolom asalnya.
- Di **Detail Dokumen Stok Opname**, tampilkan **Selisih saat hitung**, **Telat input** beserta jumlah dokumen, dan **Total**. Sertakan tanggal dokumen, tanggal input, nilai penyesuaian bertanda, dan ikon mata ke dokumen pemicu.
- Di **Detail Stok → Pergerakan Stok**, gunakan label **Penyesuaian telat input** pada tanggal opname patokan. Di sel Rujukan, tampilkan nomor, tanggal dokumen, dan tanggal input. Perlihatkan perubahan bertanda dan **Stok Setelah**. Gunakan kategori **Telat Input** pada pesan konfirmasi Simpan final yang terdampak, termasuk Penjualan dan Log Produksi.

### Kepala tabel dua tingkat

- Untuk tabel dengan total dan rincian opsional, aktifkan dua tingkat saat setidaknya satu rincian dipilih. Di Daftar Stok gunakan **MASUK**, **KELUAR**, dan **SELISIH OPNAME** pada baris atas. Masing-masing judul menaungi total dan rincian yang sedang tampil. Gunakan `scope="colgroup"` untuk judul grup, `scope="col"` untuk kolom, dan `rowspan="2"` untuk kolom di luar grup.
- Letakkan total paling kiri di dalam grup dan gunakan bobot huruf sedikit lebih tegas. Pakai garis `--line` tipis di kedua tepi grup pada kepala dan isi. Saat semua rincian disembunyikan, tampilkan satu tingkat kepala tabel.
- Saat tabel digeser mendatar, kepala Nama Barang yang mencakup dua tingkat tetap beku bersama sel nama di bawahnya. Pertahankan latar solid dan garis tepi saat tabel bergeser sesuai pola kolom kiri beku.

### Pemilih tanggal

- Gunakan tombol berikon kalender dan format **23 Nov 2026 - 23 Nov 2026**. Pakai satu pemilih untuk kedua ujung rentang. Pada Rencana Produksi dan Log Produksi, gunakan mode harian dari kalender yang sama agar tindakan tetap terkait satu hari produksi. Isian tanggal tunggal pada form, seperti tanggal dokumen, boleh memakai input tanggal bawaan.
- Pada lebar mulai 768 px, tampilkan dua bulan berdampingan dan pilihan cepat di kiri. Urutannya **Hari Ini**, **Kemarin**, **7 Hari Terakhir**, **Minggu Ini**, **Minggu Lalu**, **30 Hari Terakhir**, **Bulan Ini**, dan **Bulan Lalu**. Di bawah 768 px, tampilkan dialog selebar layar, satu bulan, dan chip pilihan cepat yang dapat digulir mendatar di atas kalender.
- Gunakan nama hari dan bulan dalam bahasa Indonesia. Sediakan panah bulan sebelum dan sesudah. Minggu dimulai Senin. Pilihan Minggu/Bulan Ini memuat satu minggu/bulan kalender penuh. Pilihan 7/30 hari terakhir menghitung mundur dengan menyertakan hari ini. Awal dan akhir periode memakai merah SSN, dengan merah muda untuk tanggal di antaranya.
- Tampilkan ringkasan panjang seperti **23 November 2026 - 23 November 2026** di bawah kalender. Tempatkan **Batal → Terapkan** di kanan. Pilihan cepat dan klik tanggal mengubah pratinjau. Terapkan menyimpan filter dan kembali ke halaman pertama. Batal atau Escape mempertahankan filter awal. Gunakan dua klik untuk memilih rentang, termasuk dua klik pada tanggal yang sama untuk rentang satu hari.
- Tempatkan **Hapus filter** di kiri kaki popup rentang. Gunakan tombol sekunder putih bergaris tipis, setinggi Batal dan Terapkan, serta ikuti aturan hover dan fokus dialog. Tampilkan selama ada rentang aktif atau tanggal sementara yang dipilih. Klik mengembalikan pilihan ke **Semua tanggal** dan langsung menutup popup tanpa konfirmasi. Di HP, ringkasan rentang berada di atas baris tombol. Pada Daftar Stok, **Semua tanggal** menghitung saldo dari seluruh mutasi yang tercatat. Kalender harian Rencana dan Log selalu memakai satu tanggal produksi.
- Agar kalender dapat dipakai dengan keyboard, sediakan fokus pada tanggal dan navigasi dengan tombol panah. Setelah dialog ditutup, kembalikan fokus ke pemicu.

#### Pustaka yang dibandingkan

| Kandidat | Kesesuaian |
|---|---|
| Litepicker 2.0.12 + Ranges | Lisensi MIT, tanpa jQuery, mendukung rentang dan kalender ganda, `lang` untuk locale, serta pilihan cepat melalui plugin. Paket distribusi utama sekitar 63 KB dan bundle sekitar 103 KB sebelum kompresi. Mode chip mendatar, posisi tombol, dan ringkasan SSN tetap memerlukan penyesuaian. Repositorinya diarsipkan. [Repo dan lisensi](https://github.com/wakirin/litepicker), [dokumen locale](https://hamedhaouari.github.io/Litepicker/docs/), [aset versi 2.0.12](https://cdn.jsdelivr.net/npm/litepicker@2.0.12/dist/) |
| easepick 1.2.1 + Range/Preset | Tanpa jQuery. Opsi `lang`, kalender ganda, preset kiri, dan label terjemahan tersedia. Shadow DOM memerlukan gaya komponen sendiri untuk mode chip SSN. Repositori diarsipkan. Metadata paket npm versi ini mencantumkan GPL-2.0-or-later, sedangkan repo menampilkan MIT. Lisensi perlu dikonfirmasi jika paket distribusi akan diadopsi. [Repo](https://github.com/easepick/easepick), [Core](https://www.npmjs.com/package/@easepick/core), [Preset](https://www.npmjs.com/package/@easepick/preset-plugin), [bundle versi 1.2.1](https://www.npmjs.com/package/@easepick/bundle/v/1.2.1) |
| Kalender SSN, revisi 4 bagian 4 | Komponen internal inline, tanpa pustaka, versi paket, atau lisensi pihak ketiga. Dipilih agar satu HTML bisa dibuka luring dan langsung memakai tata letak responsif serta token SSN. CSS dan JavaScript kalender sekitar 12 KB sebelum kompresi. |

Untuk Apps Script, gunakan CSS dan JavaScript kalender dari prototipe dalam hasil HTML aplikasi. Simpan nilai filter sebagai string `YYYY-MM-DD` dan tentukan **Hari Ini** dari zona waktu operasional Asia/Jakarta saat aplikasi dipakai. Implementasi dan uji kalender menjadi tanggung jawab SSN, termasuk batas bulan, tanggal kabisat, fokus, dan WebKit iOS. HtmlService mengizinkan JS/CSS eksternal lewat HTTPS. Jika kelak memilih pustaka, gunakan versi tetap dan salinan lokal berlisensi untuk menjaga akses saat CDN tidak dapat dijangkau. CDN yang dipatok tetap menambah permintaan jaringan dan ketergantungan pihak ketiga. [Panduan HtmlService](https://developers.google.com/apps-script/guides/html/best-practices)

### Dialog pilihan barang, bahan, dan produk

- Gunakan bar filter berisi pencarian dan **Semua kategori** pada satu baris. Tambahkan jenis bila pilihannya bercampur. Gunakan tabel dengan **Pilih**, **Nama**, **SKU** bila tersedia, **Kategori**, dan **Satuan**. Tambahkan hasil per batch saat memilih produk Rencana.
- Batasi tinggi area tabel agar lebih dari 10 baris bisa digulir dengan kepala tabel tetap terlihat. Izinkan gulir mendatar bila kolom tidak muat di HP. Untuk Catat Log, pakai tabel produk, PIC, batch, status, dan satu aksi per baris.
- Tampilkan jumlah barang terpilih. Checkbox kepala tabel memilih semua hasil filter yang dapat dipilih, termasuk yang perlu digulir. Pilihan yang tersaring keluar atau terkunci tetap tercatat. Hitung keadaan campuran dari baris hasil filter yang bisa dipilih. Tempatkan **Batal → Terapkan** di kanan. Terapkan mempertahankan isian pada baris yang tetap dipilih.

### Buang baris draf

- Tempatkan ikon tong sampah bergaris merah di kolom **Aksi** paling kanan tabulasi draf, setelah **Nilai**, **Total**, atau kolom data terakhir. Label aksesibel menyebut nama barang. Klik langsung membuang baris draf dan menghitung ulang total, kebutuhan bahan, atau ringkasan yang terdampak. Simpan isian lain yang sedang diedit selama form diperbarui.
- Tampilkan pada rincian draf Purchase Order, Faktur belanja langsung, Stok Opname, Stok Terbuang, Penjualan dan bahan Acuan. Gunakan juga pada produk yang baru ditambahkan ke Rencana. Rencana bernomor tetap memakai alur Void. Dokumen final hanya menampilkan rincian dan aksi dokumen yang berlaku.

### Aset komponen Tombol

- Gunakan komponen Tombol bersama untuk aksi halaman, navigasi, tabel, dialog, dan bilah simpan. Implementasi berbagi token ukuran pada elemen tombol di [prototipe](index.html).
- Gunakan **Medium** sebagai ukuran awal di semua lebar. Besarkan otomatis ke **Large** pada lebar HP atau tablet ketika penunjuk utama terdeteksi sebagai sentuhan.
- Gunakan tinggi yang sama pada varian utama, sekunder, berbahaya, teks, dan ikon. Tombol ikon berbentuk persegi dan memiliki label aksesibel. Pertahankan penanda fokus keyboard dan keadaan nonaktif pada setiap varian.

### Bar aksi form dan tombol dialog

- **Peringatan ringkas di dialog.** Judul alert tebal pada 14 px, isi 13 px, ikon 16 px, dan padding 6 × 8 px. Pertahankan semantik serta token status. Alert di halaman mengikuti hierarki teks isi halaman.

- **Konfirmasi Simpan final.** Validasi isian lebih dulu. Untuk Purchase Order, Faktur Pembelian, Stok Opname, Stok Terbuang, dan Penjualan CK, buka **Simpan [nama dokumen]**. Isi dialog **[Nama dokumen] akan disimpan dan tidak bisa diubah lagi. Lanjutkan?**. Fokus awal pada **Batal**, dengan **Ya, Simpan** di kanan. Simpan Draf langsung tersimpan. Rencana, Log, dan Acuan Produksi mengikuti alurnya masing-masing.
- Gunakan aturan yang sama di semua layar prototipe. Taruh satu tombol utama merah di paling kanan setiap area aksi. Kelompokkan **Batal → Simpan Draf → Simpan** di kanan sesuai aksi yang tersedia. Gunakan kata kerja yang menjelaskan hasil, seperti **Terapkan**, **Simpan**, atau **Kirim**.
- Letakkan aksi berbahaya bergaris merah di ujung kiri. Gunakan ikon tong sampah saja di bilah form dan ikon beserta teks di dialog. Pada Frekuensi opname, letakkan **Hapus jadwal** di kiri serta **Batal → Terapkan** di kanan. Pada konfirmasi penghapusan, taruh **Hapus** di kiri dan **Batal** di kanan.
- Tempelkan bar aksi semua form halaman penuh pada dasar area pandang, termasuk form pendek, Masuk Produksi CK, dan Kirim pada form foto. Sejajarkan bar dengan kolom kartu pada tablet dan laptop serta sesuaikan lebarnya saat sidebar berubah. Gunakan latar putih, garis atas tipis, dan bayangan halus ke atas. Pisahkan bar dari kartu.
- Di bawah 768 px, gunakan bar selebar area aplikasi dan tombol Large. Tambahkan ruang bawah sesuai tinggi bar dan zona aman iPhone. Ikuti batas bawah area yang terlihat saat keyboard mengecilkan viewport. Sisakan ruang gulir untuk isian terakhir serta fokus keyboard.
- Pada dialog, letakkan aksi di dalam dialog, langsung setelah isi. Gunakan area polos tanpa bingkai, garis, atau bayangan. Pertahankan tanda fokus keyboard dan keadaan ditekan. Hilangkan efek hover dan animasi untuk aksi dialog.
- Dialog informasi memiliki tombol **Tutup** di kanan. Ringkasan yang dapat disalin memiliki **Tutup → Salin**. Gunakan **Batal** saat menutup dialog atau form membuang perubahan.

### Hapus data

- Gunakan ikon tong sampah bergaris merah dengan ukuran komponen tombol. Tampilkan di kiri bilah hanya dalam mode Ubah dan untuk peran yang boleh menghapus. Bahan Baku dan Supplier memberi hak ini kepada Owner dan Manager.
- Hapus menyembunyikan data dari daftar dan pilihan transaksi baru. Pertahankan identitas, data, dan riwayat transaksi. Periksa pemakaian sebelum membuka konfirmasi dan saat menyimpan penghapusan.
- Supplier masih dipakai ketika dirujuk Purchase Order draf atau Faktur belum final. Gunakan pilihan Supplier pada dokumen pembelian.
- Jika data bebas dipakai, tampilkan **Hapus [nama]?** dengan akibat singkat, **Hapus** bergaris merah di kiri, dan **Batal** di kanan. Setelah konfirmasi, tampilkan pesan sukses dan kembali ke daftar.
- Jika data masih dipakai, tampilkan **[Nama] masih dipakai**. Tampilkan jenis dan nama tiap pemakaian beserta **Buka** ke sumbernya. Letakkan **Tutup** di bilah. Ikon Hapus tetap dapat ditekan agar alasan terlihat.

### Foto Absensi dan checkpoint Logistik

- Mulai 768 px, gunakan foto persegi di kiri dan informasi serta isian terkait di kanan. Tempatkan **Ambil selfie** atau **Ambil foto** di bawah foto dan aksi kirim di ujung kanan.
- Di bawah 768 px, gunakan foto persegi selebar kartu di atas, informasi dan isian di bawah foto, lalu tombol ambil atau ulang foto. Tempatkan Kirim di bar aksi form. Terapkan pada Absen MASUK/PULANG Outlet, Central Kitchen, freelance, serta checkpoint Berangkat/Tiba.


### Komponen bersama Revisi 5

Gunakan A-08 sampai A-22 di Paket A pada fitur yang memakai pola berikut. Semua kontrol interaktif memakai hover halus di luar dialog, cincin fokus `--accent`, label yang menyebut tindakan atau isian, dan keadaan nonaktif yang dapat dibedakan. Area klik **Medium 32 px** untuk penunjuk biasa dan **Large 40 px** untuk layar sentuh yang sempit. Checkbox memakai target 44 px. Gunakan `--surface`, `--bg`, `--line`, `--ink`, `--muted`, dan `--accent` sesuai tema SSN. Jelaskan galat lewat teks dekat sumber dan gunakan keadaan kosong baku ketika isi tabel habis.

| Frame | Tujuan, susunan, ukuran dan token | Keadaan, HP dan aksesibilitas | Pemakaian |
|---|---|---|---|
| **A-08 · Paging daftar** `WGFqZ` | Di bawah tabel, kelompok **Tampilkan** 25/50/75/100 dan **Ditampilkan 1 - 3 dari 3 data**, lalu Sebelumnya, nomor, Selanjutnya, dan Ke Halaman. Default 25. Merah untuk halaman aktif, abu untuk tombol batas. | Saat 1–24 hasil, tetap tampilkan halaman 1, Ke Halaman bernilai dan maksimum 1, dan kedua arah nonaktif. Untuk banyak halaman, tampilkan elipsis dan halaman terakhir. Filter atau ukuran baru kembali ke halaman 1, arah di luar batas dijepit. Ringkasan diumumkan lewat `aria-live`, halaman aktif lewat `aria-current="page"`. Di HP kontrol boleh membungkus. | Daftar utama, Detail barang, Kartu Stok, dan riwayat harga beli. Tabel dialog, Informasi Satuan, dan Riwayat status cukup digulir. Jumlah 0 memakai keadaan kosong. |
| **A-09 · Tombol tambah berikon** `FaXZD` | Ikon + garis 1,75 px dalam ruang 16 px, jarak 8 px sebelum teks. Bentuk Medium 32 px, Large sentuh 40 px, dan pilihan ringkas di bagian yang padat. Pakai varian utama merah sesuai aturan tombol. | Ikon dekoratif disembunyikan dari pembaca layar. Fokus tetap pada tombol. Gunakan nonaktif dan jelaskan batasnya, seperti maksimal tiga satuan. Di HP izinkan aksi berpindah baris dari judul. | Tambah Bahan Baku/Supplier/Satuan, Buat Purchase Order/Faktur/Rencana, Acuan Baru, dan aksi pembuatan sejenis. Simpan, Batal, Terapkan dan Buka tetap memakai teks biasa. |
| **A-10 · Isian angka dan Rupiah** `L8N5IM` | Input teks dengan `inputmode="decimal"`, pemisah ribuan titik dan desimal koma. Contoh 1.000, 1.000,5 dan Rp16.000. Akhiran satuan dasar tetap dalam kotak konversi. Nilai persisten berupa angka murni. | Hitung posisi kursor dari digit dan tanda desimal saat mengetik. Isian kosong tetap kosong. Saat galat, garis dan pesan merah dengan `aria-invalid` dan rujukan pesan. Nilai hanya-baca memakai latar abu, seperti harga modal; akses sesuai peran. Pada HP kolom satuan bertumpuk bersama label. | Semua isian angka dan harga di form dan dialog. Gunakan formatter yang sama per jenis angka pada tabel, ringkasan, Salin, dan Cetak. |
| **A-11 · Dialog baku** `W8LFl` | Kepala judul dan X, garis tipis, isi, dan kaki polos. Maksimum 480, 700 atau 744 px sesuai isi. Varian konfirmasi, informasi/pratinjau terstruktur, peringatan dengan alasan, dan pilih barang. | Aksi normal merata kanan. Konfirmasi **Batal → Ya, Simpan/Ya, Lanjutkan**. Informasi **Tutup**, dengan **Salin** bila tersedia. Void merah di kiri, Batal di kanan. Alasan wajib, pesan dan fokus pada isian galat. Untuk HP beri jarak 8 px dari tepi, gulir isi jika perlu, tombol Large. Judul menamai dialog, X berlabel Tutup dialog, Escape menutup dan fokus kembali ke pemicu. | Simpan final kelima dokumen stok, Cetak Purchase Order, Salin teks, Hapus, Void, dan Atur Barang. |
| **A-12 · Checkbox** `fS5lt` | Kotak 16 px untuk desktop dan 18 px untuk sentuh, sudut 4 px, garis tipis. Centang putih tipis di atas `--accent`. Campuran memakai garis horizontal dalam kotak. Baris tabel memakai tinggi dasar 41 px atau 57 px untuk layar sentuh. | Kosong, hover, dicentang, campuran, nonaktif kosong, nonaktif dicentang, fokus, dan galat. Target ketuk bersama label atau padding 44 px, cincin untuk fokus dan teks pada galat. Gunakan checkbox native dengan `indeterminate` saat pilihan campuran. | Pilih barang, Ditimbang proses, jadwal, dan pilihan kolom. Saklar ON/OFF tetap mengikuti ketentuan Toggle. |
| **A-13 · Menu Tindakan** `n706Ht` | Pemicu sekunder dengan chevron. Menu putih, garis tipis, bayangan ringan, ditambatkan ke atas dari bar bawah. | Enter/Spasi membuka dari pemicu, Tab menuju pilihan, Escape menutup dan kembali ke pemicu. Fokus terlihat, klik luar menutup. Pada HP, batasi menu ke ruang di atas bilah dan lebar layar. Sembunyikan menu bila tidak ada pilihan. | Purchase Order final menyediakan **Cetak Purchase Order**, **Salin teks**, dan **Buat Faktur Pembelian** saat bisa menerima. Penjualan final menyediakan **PDF / Cetak Surat Jalan**. |
| **A-14 · Halaman Detail Dokumen** `LB7nG` | Kartu pertama memuat **Kembali**, judul, nomor, pesan sistem bila ada, serta **Informasi** berupa pasangan label–nilai dan badge. Kartu **Detail** berisi cari, tabel, paging, dan **Total Harga** saat harga berlaku. Setelahnya tabel riwayat status tanpa paging dan bar aksi. Latar kolom `--bg` dengan kartu putih. | **Kembali** di kiri atas dan **Tutup** di bar. Pulihkan filter, paging, gulir, dan fokus saat kembali. Tabel HP boleh digulir mendatar. Hasil pencarian kosong mempertahankan kepala tabel dan menyediakan Atur ulang filter. | Purchase Order, Faktur Pembelian, Stok Opname, Stok Terbuang dan Penjualan CK pada semua lebar. Hanya tampilkan informasi dan tindakan yang relevan. |
| **A-15 · Bar aksi bawah** `H3vnC` | Bilah putih dengan garis atas dan bayangan ringan mengikuti kolom konten dan sidebar. Form **Batal → Simpan Draf → Simpan** di kanan, Hapus di kiri bila berlaku. Detail **Void** di kiri dan **Tindakan → Tutup** di kanan. | Sisakan ruang gulir di bawah isi. Pada HP, pakai zona aman, mengikuti viewport visual saat keyboard terbuka dan izinkan tombol membungkus. Faktur dari Purchase Order menonaktifkan Simpan dan menampilkan **Isi jumlah diterima** atau **Jumlah melebihi sisa Purchase Order**. Petunjuk dirujuk tombol dan diumumkan saat isi berubah. | Semua form halaman penuh dan Detail Dokumen. Dialog memakai kaki tersendiri. Dalam Faktur dari Purchase Order, Simpan Draf dan Batal tetap aktif. |
| **A-16 · Cetak dokumen A4** `Qmq3P` | A4 portrait, margin 13 mm, putih. Judul di dalam kotak dan logo PNG Seblak Ngambek di kanan. Metadata, dua kolom pihak, tabel No., SKU, Produk, QTY, Satuan, Harga, Subtotal, lalu **Subtotal n Barang** dan **Total**. Angka rata kanan. | Saat cetak, sembunyikan perangkat UI, ulangi kepala tabel dan jaga baris tetap utuh. Pada HP pratinjau bisa digulir. Alt logo dan kepala kolom semantik. Sembunyikan rincian pihak yang kosong. Konfirmasi cetak bisa dibatalkan tanpa efek dokumen. | Purchase Order final dan kerangka Surat Jalan. Purchase Order mengabaikan email Supplier dan kolom diskon, pajak, serta sisa tagihan. |
| **A-17 · Badge status dokumen** `cG2HD` | Pil teks 12 px menggunakan token status SSN. Menunggu, Diproses, Diterima, Draf, dan Void. | Status selalu dibaca lewat teks. Badge tidak interaktif. Pertahankan kontras dan panjang kata pada HP. Menunggu bila belum ada Faktur final, Diproses bila ada penerimaan dan sisa, Diterima saat semua sisa 0, Draf sebelum final, Void setelah pembatalan. | Daftar, kartu Informasi, dan riwayat dokumen. Jangan gunakan badge sebagai tombol untuk memaksa status. |
| **A-18 · Tabel pilihan barang** `mEmaL` | Cari barang dan kategori sebaris tanpa judul, tabel dengan kepala melekat, checkbox, kolom data, jumlah terpilih dan kaki Batal/Terapkan. Dialog dapat menggulir tabel saat lebih dari 10 baris. | Kepala checkbox memilih semua hasil filter yang dapat dipilih, mendukung campuran, dan mempertahankan pilihan di luar filter. Tabel mengizinkan gulir mendatar di HP. Beri label per barang dan umumkan jumlah terpilih. Kaki dialog tetap terlihat saat tabel digulir. Keadaan kosong tetap memakai kepala tabel. | Atur Barang, pilih bahan atau produk. Faktur dari Purchase Order memakai baris yang diambil dari pesanan, dengan baris Lengkap terkunci. |
| **A-19 · Dialog baku di HP** `gI9R1` | Lanjutan A-11 untuk dialog informasi, alasan Void, dan pilih barang. Area isi dapat bergulir dengan kaki aksi tetap terlihat. Pakai token dialog yang sama dan tinggi tombol 40 px pada layar sentuh. | Tabel pilihan dapat digulir mendatar. Pertahankan nama aksesibel, fokus, pesan galat dan keadaan kosong A-11/A-18. | Gunakan bila area dialog sempit. |
| **A-20 · Isian teks panjang** `GCNiE` | Textarea berlabel, selebar kelompok isian, minimum 120 px atau sekitar empat baris. Ikuti token isian SSN. | Dapat diperbesar vertikal. Pertahankan fokus yang terlihat. Letakkan pesan galat dekat isian. Di HP, ikuti lebar kolom. | Catatan, Alasan Void, dan keterangan bebas. |
| **A-21 · Panel Kolom** `WnUp0` | Tombol sekunder dengan ikon pengaturan, panel kecil, sakelar berlabel dan kaki Batal/Terapkan. | Gulir daftar sakelar bila panjang. Pertahankan fokus, nama aksesibel, dan state sakelar. | Tabel dengan kolom yang bisa dipilih. |
| **A-22 · Detail Stok dan Opname per Satuan** `VIMFG` | Informasi Stok memuat identitas, satuan dan konversi, Stok Sekarang, Min, status, dan harga sesuai akses. Tampilkan harga modal × faktor tiap satuan sebagai satu rangkaian, misalnya **Rp16/g · Rp16.000/kg · Rp400.000/sak**. Opname menampilkan satuan dasar dalam kotak Stok sistem, total Stok fisik, dan Selisih. | Hitungan fisik diurutkan dari satuan terbesar, sebaris saat muat dan bertumpuk di HP. Jika rangkaian harga terlalu panjang, izinkan gulir dalam nilai harga. Detail stok kembali ke sumber dan memberi tautan langsung ke dokumen. | Daftar Stok dan Stok Opname. |
| **A-23 · Pengalih Tabel** `wQe5p` | Trek dan segmen dari `.seg` PROD. Label singkat dan jumlah per pilihan. | Satu pilihan aktif, label utuh, segmen kosong dapat dipilih. Kembali dari detail memulihkan konteks tabel. | Hari Ini, Lanjutan, dan Rekap Packing di Log Produksi. |
| **A-24 · Kolom Sejajar dan Nomor Dokumen** `gq6UC` | Isian selebar kolom, angka rata kanan, tulisan rata kiri. Nomor di kotak baca saja pada ujung kanan baris metadata form. | Kepala tabel dan sel sebaris, gulir bila sempit. Nomor mengikuti isian terkait saat baris membungkus. | Tabel CK dan form dengan nomor yang diterbitkan ketika disimpan. |

Faktur dari Purchase Order menampilkan **Dipesan**, **Sudah diterima** dari Faktur final sebelumnya, **Diterima** dalam form ini, dan **Sisa** yang dibatasi minimal nol. Nilai Diterima yang melampaui sisa menampilkan galat di bawah isian. Gunakan satuan Purchase Order di kedua dokumen. Daftar Stok menampilkan satuan dasar, dan Kartu Stok menunjukkan konversinya.
