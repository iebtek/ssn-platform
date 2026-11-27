# QA P3 · Data induk Central Kitchen

Pengujian memakai Supabase lokal jalur 1, fungsi database asli, dan data transaksi fiktif. Skenario browser ada di `tests/p3-data-induk.spec.ts`. Tangkapan Chromium ada di `qa-screenshot/p3/`.

| PRD bagian 7 / kriteria brief | Hasil dan bukti |
|---|---|
| Pembuatan file dan data awal · Sheet, 18 tab, Perbarui Sheet dua kali, durasi langkah dan kode akses | Tidak berlaku di platform baru. |
| Bahan dan produk dari sumber asli | Pemeriksaan parser dalam memori menghasilkan 122 bahan, 52 produk dan 28 supplier. Bukti pemilahan 74 SKU sumber, 48 SKU kosong, 119 harga, 17 baris produk dan 24 bahan lama ada di QA-P3i. |
| Impor dan impor ulang dalam browser | Data fiktif berukuran sama menghasilkan 202 dibuat pada putaran pertama dan 202 dilewati pada putaran kedua. Dialog menampilkan hitungan per jenis dan alasan baris dilewati sebelum konfirmasi. |
| Impor sumber asli ke database | Workbook bahan dan produk diuji pada Tambahan 4. Impor browser 202 master memakai data fiktif, termasuk 28 supplier. |
| Daftar produk dan saldo awal | P3 memeriksa jumlah produk melalui laporan dan hasil simpan. P3i menguji saldo awal di database. Tampilan Daftar Stok milik P5. |
| Data Stok · SKU bersama, nama supplier unik | SKU bahan yang disalin ke satuan ditolak dan pesan menyebut pemakai. Nama supplier dengan spasi tepi dan kapitalisasi berbeda ditolak. |
| Data Stok · satuan dasar dan Min | Dua satuan tersimpan, satuan pertama terkunci saat dibuka ulang, Min menampilkan satuan dasar. Harga beli, jadwal opname dan status bertahan setelah simpan. |
| Data Stok · hapus dibatasi peran dan pemakaian | Owner dapat menghapus kedua jenis data yang bebas. PO draf menahan penghapusan keduanya, dengan tautan ke halaman PO. Inventory tanpa tombol Hapus. Hak database Owner/Manager berasal dari P2b. |
| Daftar dan form | Pencarian, kategori baru, filter status dan kategori, ganti halaman, buat, ubah serta hapus diuji. Telepon kosong saat membuat atau mengubah supplier impor menampilkan galat di isian telepon. |
| Harga di respons jaringan | HRD ditolak sebelum permintaan data CK. Pada sesi CK dengan respons izin harga disimulasikan false, tes memeriksa daftar kolom permintaan dan isi respons view bahan/satuan serta absennya isian harga. |
| Navigasi | Pencarian Contoh tidak menemukan entri. Halaman contoh komponen dapat dibuka lewat alamat langsung oleh peran CK. |
| Pemeriksaan proyek | Instalasi dengan lockfile terkunci, typecheck, lint, tes unit, dan build produksi lokal lolos. Dua contoh unit fase berikutnya dilewati oleh suite yang sudah ada. |

Login Google sungguhan, perangkat iPhone fisik, kecepatan jaringan 4G dan uji Owner di pratinjau belum dijalankan.

Playwright lokal lulus 21/21 di Chromium 360 dan 1280 serta WebKit 360. Daftar, form dan dialog diuji pada tema terang dan gelap dengan axe dan pemeriksaan lebar halaman. Bukti visual berjumlah 20 PNG.

## Tambahan 2 · Pembanding prototipe gaya B

Tes `tests/p3-ui.spec.ts` membuka prototipe dan aplikasi dalam sesi dan tema yang sama. Tes membaca nilai CSS yang dihitung browser untuk judul, ukuran dan sudut isian, tombol, filter, toolbar, kepala dan baris tabel, badge Aktif/Nonaktif, select, kartu dan Ringkasan. Data dua status pada tes visual dibuat tetap supaya kedua warna selalu diperiksa. Tes fungsi di `p3-data-induk.spec.ts` tetap menggunakan database lokal.

Bukti `qa-screenshot/p3/banding-*.png` menempatkan prototipe di kiri dan layar CK di kanan. Setiap ukuran dan tema mencakup daftar, buat dan ubah untuk kedua master, dialog impor, dialog frekuensi, daftar dokumen contoh dan form dokumen contoh. Dialog impor dibandingkan dengan konteks dialog stok, frekuensi dengan konteks form Faktur. Pergantian filter Status pada P3a tetap memeriksa hasil pilihan Void. Pemilih tetap diuji lewat tombol, dialog pencarian, dan pilihan; JumlahSatuan tetap diuji melalui hasil dalam satuan dasar.

Pemeriksaan CSS mencakup elemen yang disebut di atas. Persetujuan visual akhir diberikan Owner di pratinjau. Cetak A4 modul transaksi dan integrasi lintas cabang P4/P5 belum diuji di cabang ini.

Tersimpan 40 pasangan gambar (10 tampilan × 2 ukuran × 2 tema). Pada uji WebKit, axe menemukan dua tombol penjaga fokus dialog tanpa nama. Keduanya kini memiliki nama sesuai arah perpindahan fokus. Skenario impor yang menemukan masalah itu berhasil dijalankan kembali di WebKit terang. Hasil regresi seluruh browser untuk commit yang dikirim tersedia di [CI cabang P3](https://github.com/iebtek/ssn-platform/actions/workflows/ci.yml?query=branch%3Acodex%2Fp3).

Seluruh 51 skenario P3 dan P3a lolos dalam pengujian lokal lintas tiga konfigurasi browser, termasuk uji ulang setelah temuan WebKit. Untuk menghindari navigasi yang terpotong oleh pemeriksaan sesi ketika beberapa tab berpindah, tes CSS membuka tiap layar pada tab tersendiri. Verifikasi CSS WebKit terang/gelap dengan pola tersebut lolos dua putaran berturut-turut.

## Tiga catatan tinjauan PM

Tes impor memeriksa dua teks “Belum ada berkas”, membuka masing-masing pemilih lewat tombol dengan Enter, memilih XLSX dan CSV fiktif, lalu memeriksa nama keduanya sebelum mengirim. Tes kartu satuan membandingkan padding, sudut, latar, jarak, judul dan tombol Hapus dengan kartu barang Faktur, kemudian menghapus satuan tambahan. Tes dokumen memeriksa tanggal tabel persis 27/11/2026. Empat gambar baru dengan akhiran `-kartu-satuan.png` memperlihatkan judul dan posisi tombol di kedua tema dan ukuran layar.
Revisi ini lulus 51/51 tes lokal pada Chromium 360/1280 dan WebKit 360. Seluruh 44 tangkapan berdampingan dibuat kembali pada layar terang dan gelap.

## Tinjauan owner 27 November

| Butir | Bukti di jalur lokal 1 |
| --- | --- |
| 1a–1b / U1 | Ketik 111213 pada Harga beli menjadi Rp111.213 dan nilainya sama setelah dibuka ulang. Konversi 1250,5 menjadi 1.250,5 dan Min tersimpan sebagai 10.000. Lihat tangkapan `banding-*-kartu-satuan.png` dan tes P3 Data Induk. |
| 1c | Monitor dapat dinyalakan. Status aktif dapat dimatikan, disimpan dan ditemukan melalui filter Nonaktif. Kedua kontrol memiliki role switch. |
| 1d | SKU bahan kosong menghasilkan pesan, SKU ganda ditolak, bahan dengan SKU satuan kosong dapat disimpan dan dibuka ulang. Dalam 21 pemeriksaan SQL berbasis transaksi, impor memberikan SKU bahan dari kode sistem, membiarkan SKU satuan kosong dan melewati data identik saat diulang. |
| U2–U4 | Tautan kembali diuji di kedua form. Tes supplier membuka form lalu kembali dan memastikan pesan lama hilang. Tes memeriksa pesan galat validasi dan simpan. Keterangan supplier empat baris di bawah alamat terlihat di tangkapan form. |
| U6–U7 | Tes CSS memeriksa badge aktif/nonaktif dan posisi kolom pertama. Pada tabel yang lebih lebar dari pembungkus, tes mengukur posisi sel dan bayangannya sebelum, selama, dan setelah gulir. |
| U5, U8, U9 | P3 tidak memiliki Atur Barang, daftar bertanggal, atau Daftar Stok. |

Chromium 360/1280 dan WebKit 360 diuji dalam tema terang dan gelap. Uji axe mendeteksi kontras pesan galat dan akses ke latar dialog impor. Teks galat diperjelas dan daftar dijadikan inert saat dialog terbuka. Tangkapan berdampingan diperbarui di `qa-screenshot/p3/banding-*`. Pemeriksaan perangkat fisik, login Google sungguhan, dan penerapan migrasi di Staging berada di luar pengujian lokal ini.

Tes Ubah Bahan Baku memastikan modal 263,158 tampil sebagai Rp263,16 dan harga beli bulat tampil sebagai Rp111.213. Lulus di Chromium 360/1280 dan WebKit 360. Tangkapan khusus form ada di `qa-screenshot/p3/*-ubah-bahan-format-uang.png`.

## Tambahan 4 · Putaran kedua 27 November

| Butir | Hasil di jalur lokal 1 |
| --- | --- |
| U1–U9 yang menyentuh P3 | Regresi cek format uang dan jumlah, sakelar, SKU satuan kosong, pesan sukses/galat, navigasi kembali, badge, dan kolom kiri beku. Harga modal tersimpan tetap tampil dengan format yang sama. |
| U10–U11 | Aksi dokumen mengikuti lingkup P4/P5. Satuan dasar bahan tersimpan nonaktif. Tes komponen juga memastikan Catatan baca saja nonaktif. |
| U12 | Keterangan Supplier di kartu tersendiri dengan satu textarea empat baris. Isian mengikuti warna tema dan berbeda dari latar kartu. Cek `*-supplier-keterangan.png` dan `banding-*-supplier-form.png`. |
| U13 | Kalender diuji di halaman khusus komponen. Dua bulan dan pilihan cepat vertikal di laptop, satu bulan dan pilihan cepat bergulir di HP. Tes memeriksa WIB, tanggal awal/akhir, rentang terbalik, navigasi bulan, Terapkan, Batal, dan Hapus filter. Cek `*-rentang-*.png`. |
| U14 | Pilihan kategori, satuan contoh, frekuensi, dan jumlah baris memakai Pilihan prototipe. Tes membuka pilihan jumlah baris dengan keyboard serta memeriksa nilai yang dipilih. |
| U15–U16 | Breadcrumb Pembelian membuka Purchase Order, Central Kitchen membuka beranda, dan judul halaman terakhir berupa teks. Menu laptop bertahan saat pindah, membuka form, dan muat ulang. Di HP, memilih menu menutup laci. |
| U17 | Owner/Manager melihat ikon Ubah dan Hapus. Inventory melihat ikon Ubah. Tes memeriksa tooltip dan perilaku menu ⋯ pada tabel dengan tiga aksi. |
| U18 | SQL dan browser memeriksa penolakan 31 karakter serta simpan ulang nama lama 36 karakter. Tes SQL memeriksa batas 30, kondisi tabel kosong per jenis, impor ulang identik, dan penolakan server saat dipanggil langsung. Dialog impor lanjutan menunjukkan alasan dan nomor baris di workbook. Cek `*-impor-nama-ditolak.png`. |
| Workbook asli | Fungsi database membuat 122 bahan dan 52 produk dalam transaksi lokal yang dibatalkan setelah pemeriksaan. Impor ulang melewati 174 baris dan membuat 0. Impor berukuran sama dari browser memakai 28 supplier fiktif. |

Bukti visual hanya diperbarui untuk layar yang berubah. Pengujian browser mencakup Chromium 360/1280 serta WebKit 360, tema terang/gelap, dan pemeriksaan aksesibilitas otomatis dengan axe. Google sungguhan, iPhone fisik, dan Staging masih menunggu pengujian di lingkungannya.

Typecheck, lint, tes unit, dan build lokal lolos. Seluruh 243 pemeriksaan SQL lolos. Total 96 skenario browser berbeda lolos setelah uji ulang, termasuk 72 skenario P3/P3a/komponen dan 24 skenario regresi akses serta navigasi lintas ruang kerja. Pemisahan kerangka aplikasi dan prototipe diperiksa ulang dalam 15 skenario.

### Perbaikan paging dari tinjauan PM

Bahan Baku dan Supplier memakai 25 baris secara bawaan, dengan pilihan 25/50/75/100. Playwright memeriksa perubahan lewat keyboard dan label satu baris pada Chromium 360/1280 dan WebKit 360 di kedua tema. Enam skenario lolos. Tangkapan pembanding diperbarui untuk dua daftar tersebut. Typecheck, lint, tes unit, dan build lokal lolos.

### Peraga U13 dan U14

Halaman Contoh Komponen menampilkan rentang bawaan 1–30 November 2026, versi Semua tanggal dengan Hapus filter setelah memilih rentang, dan Select untuk kategori serta paging. Tiga skenario Playwright lolos di Chromium 360/1280 dan WebKit 360. Tes memeriksa jumlah kalender, pilihan cepat bergulir di HP, warna dan bentuk rentang, Batal/Terapkan, Hapus filter, serta paging 25/50/75/100 lewat keyboard. Axe pada kalender lolos. Tangkapan halaman ini tersimpan sebagai `*-peraga-*.png`. Typecheck, lint, tes unit, dan build lokal lolos.

## Putaran B · U13/U14 dan CI

| Kriteria | Bukti lokal |
| --- | --- |
| Komponen CK bersama | Pencarian kode tidak menemukan tag Select bawaan atau isian tanggal bawaan. Kedua modul kalender lokal P4/P5 sudah dihapus. |
| Kalender daftar | PO, Faktur, Opname, Terbuang, dan Contoh Komponen membuka RentangTanggal dari bar filter. Tes memeriksa perilaku Batal, Terapkan dan Hapus filter. Daftar Stok tetap Bulan Ini dan tes memastikan Hapus filter tidak tersedia. |
| Kalender form dan Select | Playwright mengubah tanggal lewat kalender dan memeriksa tanggal tersimpan serta isian detail nonaktif. Kontrol paging memakai pilihan 25/50/75/100. Bukti visual `*-putaran-b-*.png` dan `*-peraga-*-kalender.png` mencakup 360 dan 1280 px. Tema gelap diuji di Chromium 1280. |
| Pemetaan CI dan fixture | Uji Python mencakup pemilihan tes area, perubahan bersama, dan push dokumen saja. Fixture browser dibundel sebelum navigasi dan tes menunggu render sebelum mengecek Catatan. |

Waktu cache di GitHub Actions, Staging, dan iPhone fisik belum diuji di putaran ini.

Typecheck, lint, tes unit, tiga tes Python CI dan build lokal lolos. Playwright lulus 150 skenario utama dan 3 skenario alamat aplikasi lama kosong. Tes fixture di WebKit 360 lulus lima kali berturut-turut. Empat skenario visual P5 lulus ulang pada build final sesudah reset paging disambungkan juga ke daftar Opname dan Terbuang.

### Revisi Owner setelah pratinjau Putaran B

| Butir | Bukti lokal |
| --- | --- |
| Filter tanggal HP | Rentang satu baris, termasuk contoh lintas bulan. Cari dan Kolom sejajar, filter tanggal dan Reset berada di baris kedua dengan tinggi tombol sama. Playwright memeriksa format lengkap di 1280 px dan format ringkas di 360 px. |
| Lebar Daftar Stok | Kolom teks pendek mengikuti isi, Min berukuran 96 px pada data uji, dan Nama Barang mengambil ruang sisa. Tangkapan memperlihatkan tabel di 360 dan 1280 px. |
| Barang Dipesan PO | Tabel mengikuti mockup yang disetujui. Tes memeriksa kolom Bahan beku di HP, konversi hanya untuk satuan berbeda, kolom harga mengikuti izin, serta ikon merah yang menghapus satu baris. Ikon Faktur, Opname, dan Terbuang juga diperiksa. |

Bukti visual hanya untuk layar yang berubah di tema terang. Gunakan berkas `*-putaran-b-revisi-*-terang.png` dan `*-peraga-daftar-revisi-b.png`. Staging dan iPhone fisik belum diuji.

Typecheck, lint, tes unit, build, dan 40 skenario Playwright terdampak lolos di jalur 1. Browser yang dipakai Chromium 360/1280 dan WebKit 360.

### Revisi Owner ke-2 · U19 dan U20

| Kriteria | Bukti lokal |
| --- | --- |
| Jarak tabel CK | Playwright mengukur padding kiri dan kanan 16 px serta gabungan padding antarsel 12 px. Bahan Baku, Supplier, Contoh Komponen, PO, Faktur, Daftar Stok, Opname, dan Terbuang diperiksa di 360 dan 1280 px. Form dan detail diperiksa dengan konfigurasi kolom yang berbeda. |
| Satuan dan konversi | Faktur tersimpan menampilkan satuan Pack utuh. Tes memeriksa awalan `=` untuk konversi 11 Pack ke satuan dasar dan memastikan teks konversi hilang saat satuannya sama. |
| Tanggal tersimpan | Warna latar tombol tanggal nonaktif sama dengan latar isian dokumen lain yang baca saja. |

Tangkapan `*-u19-*.png` hanya memuat tabel yang berubah, dalam tema terang di Chromium 360 dan 1280 px. Staging dan iPhone fisik belum diuji.

Typecheck, lint, 88 tes unit, dan build lokal lolos. Regresi Playwright mencakup 153 skenario utama dan 3 skenario alamat kosong. Dua skenario pembelian yang sempat gagal karena kontras teks satuan lolos setelah perbaikan, bersama 17 skenario P4/P5 lain yang diuji ulang.

## Perbaikan pemuat CK (28 Nov)

| Kriteria | Bukti lokal |
| --- | --- |
| Kunci sesi | Dua tes unit memeriksa urutan, pelepasan saat galat, dan pembatasan waktu tunggu. Playwright memasang Web Locks yang tidak pernah selesai sebelum klien dibuat. Data Stok Opname tetap tampil dalam 6 detik. |
| Tab kembali aktif | Playwright mensimulasikan 61 detik di latar dan memeriksa urutan permintaan refresh sesi lalu daftar Stok Opname. |
| Waktu habis dan coba lagi | Playwright menahan kedua permintaan Stok Opname sampai melewati batas 15 detik masing-masing. Kotak galat muncul dan tombol Coba lagi memuat kembali data. Respons database `AKSES_DITOLAK` tetap tampil dan hanya satu permintaan dikirim. |
| Animasi pilihan C | Playwright memeriksa lima baris kerangka, kepala tabel asli, tepi 16 px, dan animasi yang berhenti dalam mode kurangi gerakan. Tangkapan `*-memuat-*-kerangka.png` dan `*-memuat-*-galat.png` mencakup terang 360/1280 dan gelap 1280. |

Kasus asli di Staging, login Google sungguhan, dan iPhone fisik belum diuji.

Typecheck, lint, 90 tes unit, dan build lokal lolos. Regresi Playwright penuh lulus 167 skenario. Dua salinan uji batas waktu dilewati karena durasi nyata diperiksa di Chromium 1280. Uji ulang perubahan terakhir lulus 31 skenario, termasuk enam pemeriksaan baru atas kerangka daftar dan detail PO di tiga proyek browser. Tiga skenario konfigurasi alamat kosong juga lulus.

## Putaran C · C#1

- Playwright membuka mockup yang disetujui di 360 dan 1280 px. Pengukuran menunjukkan isian mockup 36 px. Tes CK memakai acuan ini untuk membandingkan Select, jumlah, dan Satuan baca saja. Data uji mencakup satuan `Dus (1.000pcs)` dan nama lama yang dipotong dengan judul lengkap.
- Tes paging memakai 11 barang untuk menguji ukuran awal 10, lalu menghapus satu barang dan memeriksa bahwa bilah paging hilang. Riwayat status Opname menguji ikon Draf dan Tersimpan serta konversi jam ke WIB.
- Menu Data Utama, breadcrumb grup, dan tabel penyuntingan Satuan Bahan berada di bagian C#2/C#3. Pengecekan gabungan di Staging dan pada iPhone lama fisik masih menunggu.

Typecheck, lint, 90 tes unit, dan build lokal lulus. Regresi penuh awal menjalankan 182 skenario. Sebanyak 163 lulus dan dua salinan uji timeout dilewati sesuai konfigurasi. Kegagalan awal diulang setelah perbaikan selector tes, lebar kolom, dan elipsis. Putaran uji terakhir lulus 15 skenario visual P3/P4/P5 di Chromium dan WebKit. Uji ulang nama lama dan alur stok lulus pada putaran sebelumnya. Tiga skenario konfigurasi alamat kosong lulus.

Bukti PO disimpan sebagai `chromium-360-putaran-c-terang-po.png`, `chromium-1280-putaran-c-terang-po.png`, dan `chromium-1280-putaran-c-gelap-po.png`. Bukti 360 px memperlihatkan teks nama berelipsis dan satuan panjang utuh setelah tabel digeser.

### Integrasi Putaran C

- Breadcrumb Supplier membuka Data Utama dan menunjukkan Supplier sebagai menu aktif. Tes sidebar memakai area navigasi yang tepat saat breadcrumb juga memiliki tombol Stok.
- Visual P3 memeriksa Harga Modal (Rp) dan format Rupiah di baris satuan dasar. Tes Satuan Bahan memeriksa isian 36 px, lencana status berikon, teks satu baris, serta kolom nama yang tetap terlihat saat tabel digeser.
- Daftar Stok diperiksa di 360 dan 1280 px. Tes mengukur tinggi satu baris, elipsis, dan judul lengkap. Pada 360 px tes juga memastikan teks contoh benar-benar melebihi lebar yang tersedia.
- Bukti tabel ada di `qa-screenshot/p3/*-integrasi-c-*.png`. Staging, login Google sungguhan, dan iPhone fisik belum diuji.

Typecheck, lint, 90 tes unit, dan build lulus. Regresi lengkap terakhir memakai dua pekerja dan meluluskan 190 skenario tanpa percobaan ulang. Dua salinan skenario batas waktu dilewati karena durasi nyata diperiksa satu kali di Chromium 1280. Tiga skenario alamat aplikasi lama kosong juga lulus. Putaran awal menemukan pemeriksaan yang masih merujuk kartu satuan lama, nama tombol sidebar yang sama dengan breadcrumb, serta tes yang mengasumsikan Supplier tersedia di halaman pertama dan daftar selesai dalam lima detik. Tes sekarang menunggu keadaan layar yang relevan dan menemukan Supplier uji berdasarkan nama.

## Langkah 15 · C#1 dan integrasi

| Butir | Bukti |
| --- | --- |
| 1–2 · Akses dan harga | `akses-peran-ck.spec.ts` memeriksa kelima peran, menu CK dan breadcrumb, hak hapus data induk, serta hak Inventory untuk Hapus Draf dan Void. Respons server HRD dan Logistik tidak memuat harga beli, harga modal, total PO, atau total Faktur. Semua peran CK saat ini memiliki akses harga. |
| 3 · Aturan Data Utama | Playwright memeriksa pesan konflik SKU yang menyebut pemakai, duplikat Supplier, satuan dasar terkunci, dan larangan hapus ketika data dipakai PO draf. Sembilan pemeriksaan pgTAP baru mencakup aturan SKU, Supplier, satuan dasar, dan pemakaian. |
| 4 · Ukuran layar | Playwright memeriksa daftar, detail, dan formulir di 360, 768 dan 1280 px. Di 360 px, tombol utama daftar dan formulir diukur minimal 44 px. Tabel masih dapat digeser di pembungkusnya. |
| 5 · Koneksi | Playwright memutus lalu menyambungkan kembali pembacaan daftar dan detail di Data Utama, Pembelian, serta Stok. Tes memeriksa isian Supplier dan Catatan yang belum disimpan tetap ada setelah penyegaran yang gagal. |
| 6 dan butir awal · U24, U25, U28 | `p3-kepala-detail.spec.ts` memeriksa posisi Kembali, judul, status berikon, dan nomor. `p3-ui.spec.ts` memeriksa kolom Harga Modal beserta kepala kolom rata kanan dan label Aktif tepat di kanan toggle. Bukti PO dan Opname ada di `qa-screenshot/p3/*-u24-*.png`. |

Pengujian menggunakan akun dan data fiktif lokal. Login Google sungguhan, perangkat iPhone fisik, serta Staging belum diuji.

Typecheck, lint, unit test, dan build lokal lulus. pgTAP meluluskan 327 pemeriksaan di sembilan berkas. Perbandingan hitungan database meluluskan 80 kasus dengan dua kasus yang dilewati sesuai fixture. Uji dua Faktur bersamaan juga lulus dan saldo berubah dari 70 ke 75.

Uji terfokus meluluskan 13 skenario Chromium dan WebKit. Enam salinan uji lebar dilewati karena skenario itu mengatur ukuran sendiri di Chromium. Tangkapan `qa-screenshot/p3/chromium-360-l15-*.png` memperlihatkan tombol utama yang diperbaiki di 360 px dengan tinggi 44 px.

Regresi penuh menjalankan 238 skenario. Sebanyak 206 lulus pada percobaan pertama, 2 lulus saat diulang, 4 gagal, dan 26 dilewati sesuai cakupan perangkat. Kegagalan terjadi pada tes yang memeriksa form, hasil pencarian, atau pesan sukses saat pembacaan katalog masih berjalan. Uji kerangka detail PO juga bergantung pada katalog di luar skenarionya. Ketiga skenario build alamat aplikasi lama kosong lulus.

Setelah perbaikan kesiapan layar dan fixture, 22 skenario terdampak lulus tanpa percobaan ulang di Chromium 360/1280 dan WebKit 360. Uji ulang mencakup semua kegagalan dan tes yang sempat perlu diulang pada regresi penuh, serta kesamaan visual dan tinggi tombol utama.
