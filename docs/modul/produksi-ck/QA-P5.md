# QA P5 · Stok CK

Data transaksi fiktif diuji di Supabase lokal jalur 3. Bukti otomatis ada di `tests/p5-stok.spec.ts`. Berkas PNG di `qa-screenshot/p5/` memakai nama browser, lebar, tema, dan layar.

| Kriteria fase 1 · Stok | Hasil dan bukti |
| --- | --- |
| Daftar per periode, rincian dua tingkat, Min sesudah Satuan, dan pembatalan Terbuang | Lolos. Oktober menunjukkan Awal 27.003, Masuk 20, Keluar 0, Selisih Opname −30 dan Akhir 26.993. Tes membuka panel Kolom. Void mengubah Keluar 120 menjadi 0 dan Masuk tetap 0. |
| Telat Input dan dua opname dalam periode | Lolos. Detail opname menampilkan −10 g saat hitung, −20 g Telat Input dan −30 g total. Dua opname selanjutnya memberi +5 dan −3 dengan total periode +2. |
| Saldo sesuai jumlah perubahan untuk 10 barang | Lolos di lokal. Tes membandingkan setiap saldo dengan jumlah kartu, termasuk hitungan nol dan satu baris belum dihitung. Rekonsiliasi setelah seluruh modul fase 1 digabung menunggu uji integrasi PM. |
| Detail Stok, harga semua satuan, Stok Setelah, dokumen rujukan | Lolos. Harga dan riwayat tampil bagi Manager. Tes memeriksa alamat Faktur dan Opname. Peran HRD menerima respons kosong dari daftar stok, baris faktur, dan riwayat harga. Membuka detail Faktur lintas cabang menunggu P4 sesuai Tambahan 1. |
| Opname awal, rincian satuan dan draf | Lolos. 1 sak, 2 kg, dan 3 g disimpan sebagai draf, dibuka ulang, difinalkan menjadi Awal 27.003 g. Baris semua kosong tidak menulis gerakan. Hitungan nol menulis gerakan. |
| Penolakan stok minus | Lolos. Final 30.000 g ditolak dan draf diterima. Uji terpisah menolak pengeluaran mundur yang membuat tanggal berikutnya minus dan menolak Void Opname yang membuat minus. Kasus Void Faktur diuji aturan domain dengan fixture “Void faktur akan minus pada tanggal berikut”. Layar Faktur merupakan bagian P4. |
| Terbuang mengurangi saldo dan bisa di-Void | Lolos. Saldo 26.995 → 26.875 → 26.995. Alasan Void wajib dan masuk riwayat. |
| Peringatan stok menipis dan email | Lolos untuk filter Menipis pada bahan yang dipantau. Email ditunda, keputusan 153. |
| Data Supplier dalam dokumen, log, atau Sheet | Pemeriksaan kode P5 lulus. Layar stok tidak meminta data Supplier. Sheet dan rute pengiriman Apps Script tidak berlaku di platform baru. Log layanan di luar P5 belum diperiksa. |

## Pemeriksaan teknis

Instalasi dengan lockfile tetap, pemeriksaan tipe, lint, tes unit, dan build lulus. Tes unit bawaan mencatat dua kasus dilewati. Playwright memakai Chromium 360 dan 1280 serta WebKit 360, tema terang dan gelap. Pemeriksaan axe dan lebar halaman dijalankan pada alur stok. Pengujian memakai sesi QA lokal. iPhone fisik, login Google sungguhan, dan data Staging belum diuji.

Hasil akhir jalur 3 adalah 12 dari 12 pengujian Playwright lulus dan 48 tangkapan layar tersimpan. Axe sempat menemukan kontras tulisan Void dan tabel gulir yang belum menerima fokus. Keduanya sudah diperbaiki dan diuji ulang pada versi akhir.

## Tambahan 2 · Bukti perbandingan tampilan

`tests/p5-ui.spec.ts` membuka prototipe dan layar CK pada ukuran dan tema yang sama. Di daftar, tes membandingkan judul, jarak toolbar, tinggi dan sudut input, tombol, kepala tabel, baris isi serta pager. Warna Normal dibandingkan dengan badge normal. Menipis memakai warna peringatan kuning. Minus memakai varian merah destructive gaya B sesuai keputusan Owner pada 27 November. Pada form dan detail, tes membandingkan kartu dengan Faktur, serta input tanggal dan bilah Ringkasan pada form. Nilai yang dibandingkan harus sama persis.

Gambar di `qa-screenshot/p5/banding-*.png` menempatkan prototipe di kiri dan layar CK di kanan. Delapan layar yang diperiksa adalah Daftar Stok, Detail Stok, serta daftar, form dan detail untuk Stok Opname dan Stok Terbuang. Nama berkas menyebut browser, lebar, dan tema. Data contoh visual dibuat tetap agar ketiga status stok dapat diperiksa setiap kali. Kesamaan seluruh piksel dan penerimaan tampilan pada perangkat fisik memerlukan penilaian Owner.

Hasil revisi jalur 3 adalah 18 kasus lulus di seluruh matriks (12 fungsi dan 6 perbandingan CSS). Tersimpan 48 gambar berdampingan untuk delapan layar dan enam kombinasi browser, lebar dan tema. Pada WebKit, tes visual memakai konteks browser tersendiri untuk tab acuan. Uji Void menunggu riwayat selesai dimuat setelah dokumen disimpan. Pemeriksaan tipe, lint, unit dan build lulus.

## Perapian setelah tinjauan PM

Enam uji perbandingan lulus pada Chromium 360/1280 dan WebKit 360 dalam tema terang dan gelap. Pada lebar 360, tes mengukur titik tengah vertikal pilihan jumlah baris, keterangan halaman, dan kedua panah. Selisihnya maksimal 1 px pada daftar maupun detail. Tes juga memeriksa label Bahan/Produk di kolom Jenis, label Bahan pada Informasi stok, tombol Kembali outline ukuran standar, dan tanggal pendek pada Pergerakan Stok, Riwayat Harga Beli, serta daftar Opname dan Terbuang. Seluruh 48 gambar banding diperbarui. Pemeriksaan tipe, lint, unit dan build lulus.

## Pemeriksaan warna stok Minus

Enam uji visual lulus pada Chromium 360/1280 dan WebKit 360, masing-masing dalam tema terang dan gelap. Tes membandingkan warna teks dan latar Minus pada daftar, detail, opsi filter, dan filter terpilih. Acuan merah diukur di halaman prototipe dengan kelas dari `badgeVariants({ variant: "destructive" })` milik gaya B. Normal dan Menipis dibandingkan langsung dengan badge hijau dan kuning di tabel prototipe. Dua belas gambar berdampingan Daftar Stok dan Detail Stok diperbarui. Pada lebar 360, tangkapan daftar memperlihatkan kolom Status.

## Tinjauan owner 27 November

Bukti otomatis ada di `tests/p5-ui.spec.ts` (data tampilan tetap) dan `tests/p5-stok.spec.ts` (transaksi Supabase lokal). Berkas `qa-screenshot/p5/banding-*` memasangkan acuan gaya B di kiri dan P5 di kanan.

| Butir | Pemeriksaan dan bukti |
| --- | --- |
| 4a | Di 360 px posisi sel pertama tetap setelah digulir dan bayangan muncul. Latar hover memakai token baris yang sama. Lihat banding daftar-stok. |
| 4b | Panel Kolom membuka rincian periode. Skenario transaksi memeriksa saldo 26.993, awal 27.003 dan selisih −30. Grup memakai judul kapital, Total di depan dan garis di kedua tepi. |
| 4c | Detail menampilkan nama, SKU dan jenis di kartu Informasi stok. Lihat banding detail-stok. |
| 4d, 4e, 5a | Kalender menampilkan satu bulan di HP dan dua di laptop. Tes memilih 5–17 November lalu membatalkan, serta menerapkan Bulan Lalu pada rekap. Ikon mata membuka barang. Tautan Faktur dan Opname membawa ID dokumen dan barang. Tes mengikuti tautan Opname dan kembali ke Detail Stok. |
| 5b, 5c | Tabel opname menghitung 1 sak + 2 kg + 3 g menjadi 27.003 g. Draf yang dimuat ulang mempertahankan satuan dan Catatan. Tes UI menghapus baris dengan tombol berlabel nama barang. |
| 5d | Draf kosong dapat dibuka kembali. Final tanpa hitungan menampilkan alasan dan pengguna tetap di form. Setelah jumlah diisi dan Final dikonfirmasi, detail menampilkan Tersimpan. Pesan sukses hilang saat berpindah. Sesi owner sebelumnya tidak direkam, jadi penyebab spesifik sesi itu belum dapat dipastikan. |
| 6 | Tabel Terbuang memformat jumlah saat diketik. Percobaan mengeluarkan 30.000 melampaui saldo dan mendapat pesan per barang. Draf, Final dan Void diuji terhadap saldo. Tangkapan daftar, form dan detail tersedia untuk kedua dokumen. |

Cakupan perangkat meliputi Chromium 360/1280 dan WebKit 360 dalam tema terang dan gelap. Pemeriksaan axe dijalankan pada alur transaksi. iPhone fisik, login Google sungguhan dan penerimaan visual owner pada pratinjau perlu pemeriksaan terpisah. Untuk Faktur, pengujian P5 memeriksa alamat yang dibuat dari Detail Stok.

Hasil jalur 3 untuk revisi ini: typecheck, lint, tes unit dan build lulus. Semua 18 tes P5 lulus pada putaran akhir, termasuk kontras Void setelah penyesuaian tinta tema. Sebanyak 48 pasang tangkapan banding diperbarui.

## Tambahan 4 · Tinjauan owner kedua

| Butir | Hasil dan bukti |
| --- | --- |
| U10 · Aksi per status | Lolos. Kedua draf menampilkan Hapus, Ubah, dan Simpan Final. Tes browser membuka aksi dari daftar, membatalkan Hapus lewat popup, lalu menghapus draf dan mengecek dokumennya hilang dari API. Simpan Final dari detail memakai isian tersimpan. Dokumen Tersimpan bisa di-Void dan dokumen Void bisa dibuka lewat nomor di daftar. |
| Keputusan 154 · Database | Lolos. `supabase/tests/p5_hapus_draf.test.sql` memeriksa penolakan Void pada draf, akses Inventory, penolakan bagi peran di luar CK, pembersihan baris dan riwayat, serta nomor yang tidak dipakai ulang. Hapus ditolak untuk dokumen final atau Void. |
| U11 dan U12 · Detail dan Catatan | Lolos. Tes memeriksa isian tersimpan nonaktif, termasuk jumlah fisik, alasan, tanggal, nomor, dan Catatan. Warna latar Catatan form sama dengan token halaman dan berbeda dari kartu di kedua tema. |
| P5 3b dan 3c · Daftar Stok | Lolos. Tes memeriksa urutan subkolom, lebar kolom angka dengan toleransi 1 px, dan nol untuk Hasil Produksi, Terjual, serta Pakai Produksi. Tes transaksi tetap membuktikan total periode, Selisih Hitung, Telat Input, dan saldo akhir dari data. |
| U17 dan U18 · Tabel P5 | Lolos untuk menu titik tiga dan ikon mata Daftar Stok. Nama lama yang panjang turun baris dan kolom Nama di Atur Barang tetap beku saat digulir di HP. Penegakan nama baru atau yang diubah adalah bagian C#1. |
| U13–U16 | U13 dan U14 dijadwalkan di putaran komponen bersama. U15 dan U16 adalah bagian kerangka aplikasi C#1. |

Jalur 3 lulus pemeriksaan tipe, lint, unit, dan build. Seluruh 258 cek pgTAP lulus, termasuk 22 cek migrasi P5. Pembanding aturan database lulus 80 kasus dengan 2 kasus fase 2 dilewati. Playwright mencakup 18 kasus P5 pada Chromium 360/1280 px dan WebKit 360 px. Alur dan visual diuji dalam tema terang dan gelap. Alur transaksi menjalankan axe untuk memeriksa aksesibilitas dan mengecek lebar halaman.

Sebanyak 42 tangkapan alur dan 54 tangkapan berdampingan di `qa-screenshot/p5/` diperbarui untuk Daftar Stok, serta daftar, form, detail, dan dialog Atur Barang di Opname dan Terbuang. Tangkapan Detail Stok memakai bukti putaran sebelumnya.

Belum diuji di iPhone fisik dan dengan login Google sungguhan. Penerapan migrasi di Staging dan CI menunggu tindak lanjut PM.

## Tinjauan PM · Label menu Aksi

Kedua daftar menampilkan **Lihat detail** dengan label aksesibilitas yang sama. Enam tes Playwright jalur 3 lulus di Chromium 360/1280 dan WebKit 360, masing-masing dalam tema terang dan gelap. Tes memeriksa teks, label aksesibilitas, dan tujuan tautan. Dua belas tangkapan menu terbuka memakai nama `*-aksi-stok-*.png`. Pemeriksaan tipe, lint, unit, dan build juga lulus. Staging dan CI belum diperiksa pada putaran ini.

## Tambahan 5 · Tinjauan owner ketiga

| Butir | Hasil dan bukti |
| --- | --- |
| 1 · Tabel rapat | Lolos. Tes visual mengukur baris 38–43 px di lebar 1280 pada Daftar Stok, daftar Opname, dan daftar Terbuang. |
| 2 · Kolom per grup | Lolos. Tujuh centang kolom biasa, tiga sakelar, buka/tutup dari judul tabel, dan pilihan semua rincian diuji terhadap status yang sama. Ketiga Total tetap ada. Tangkapan menu memakai nama `banding-*-menu-kolom-daftar-stok.png`. |
| 3 dan 4 · Label dan jumlah | Lolos. Satuan dan Alasan terbaca di kepala tabel dan tersedia bagi pembaca layar di isian. Jumlah satuan dasar tampil sekali. Konversi terlihat pada Opname dan Terbuang saat memakai satuan lain. |
| 5 · Foto wajib | Lolos. Playwright menguji penolakan tanpa foto, unggah JPEG fiktif 1600 px yang tersimpan pada 1280 px, tetap terlihat setelah gagal final karena minus, penggantian foto, pembesaran, pembersihan saat hapus draf, dan penyimpanan foto setelah Void. pgTAP menguji bucket privat, pembatasan akses, jalur foto berdasarkan baris, dan penyesuaian otomatis tanpa foto. |

Pemeriksaan tipe, lint, unit, dan build lulus. Seluruh `supabase test db` jalur 3 lulus, 314 cek dari enam berkas. Pembanding database lulus 80 kasus dengan dua kasus fase 2 dilewati. Uji dua transaksi bersamaan juga lulus dari skema hasil migrasi. Playwright P5 mencakup Chromium 360/1280 dan WebKit 360, tema terang dan gelap, serta axe pada alur transaksi. Tangkapan disimpan untuk Daftar Stok serta daftar, form, dan detail Opname dan Terbuang.

Data uji `undangan.test.sql`, `p5_hapus_draf.test.sql`, dan Playwright P4/P5 disesuaikan agar skenario lama memakai foto. Regresi tambahan P4 di Chromium 1280 melewati pembuangan stok dan penolakan Void Faktur karena saldo minus, lalu dua skenario berhenti pada pemeriksaan lama yang masih mengharapkan Void PO Draf berhasil. Fungsi P4 di main sekarang menolak Void pada Draf.

Belum diuji dengan kamera HP fisik, login Google sungguhan, Staging, atau CI.

## Putaran C · Butir 4

- Lolos. Mockup dibuka di Chromium Playwright pada 360 dan 1280 px dalam tema terang dan gelap. Tabel aplikasi memuat urutan kolom sesuai acuan, penanda satuan dasar, dan tombol hapus merah untuk satuan tambahan. Bukti ada pada tiga berkas `qa-screenshot/p5/*-putaran-c-satuan-*.png`.
- Lolos. `tests/satuan-bahan.spec.ts` menguji posisi kolom Nama Satuan saat tabel digeser, lebar halaman 360 px, tinggi isian 36 px, format angka, serta simpan, buka ulang, dan hapus satuan tambahan. Empat tes tabel dan empat tes regresi buat/ubah/hapus di `tests/p3-data-induk.spec.ts` lulus. Tema gelap di 360 px diperiksa dengan mengubah ukuran Chromium saat tes.
- Lolos. Typecheck, lint, unit, dan build.
- Untuk C#1. `tests/p3-ui.spec.ts` masih mencari kartu satuan sebagai grup dan harga modal sebagai teks gabungan. Sesudah butir 4, locator perlu memeriksa baris Satuan dasar dan sel Harga Modal. Di Chromium 1280, tes harga gagal mencari `Harga modal · Rp263,16` padahal layar menampilkan sel `Rp263,16`. Tes tersebut berada di wilayah C#1.
- Belum diverifikasi di Staging atau pada HP fisik.

## Langkah 15 · Stok fase 1

| Butir | Hasil dan bukti |
| --- | --- |
| Temuan awal | Lolos. Isian Opname kosong tanpa tulisan tambahan di form dan tampil “—” di detail. SKU hilang dari tabel rincian dan tetap ada di Atur Barang. Kepala dan isi kedua kolom uang di Riwayat Harga Beli rata kanan. |
| 1 · Rekap periode | Lolos. Awal 27.003 g + Masuk 20 g − Keluar 120 g − Selisih Opname 28 g = Akhir 26.875 g. Rincian di tabel cocok dengan hasil database. |
| 2 · Telat Input | Lolos. Faktur mundur +20 g meninggalkan saldo fisik 26.993 g. Detail Opname menampilkan −10 g, −20 g, dan total −30 g. Dua hitungan berikutnya menghasilkan selisih +2 g untuk periodenya. |
| 3 · Opname per satuan | Lolos. 1 sak, 2 kg, dan 3 g tersimpan dan terbaca lagi sebagai 27.003 g. Baris kosong menyimpan nilai fisik kosong dan tampil “—”. |
| 4 · Terbuang dan Void | Lolos. Draf tersimpan tanpa foto. Layar dan database menolak final tanpa foto. Database menolak per baris ketika saldo minus pada tanggal dokumen atau sesudahnya. Void menurunkan Terbuang dan Keluar ke 0 dengan Masuk tetap 20 g. |
| 5 · Detail Stok | Lolos. Stok Sekarang, tiga harga modal satuan, dan Stok Setelah tampil. Ikon mata membuka Faktur, Opname, dan Terbuang rujukan. |
| 6 · Buku stok | Lolos. pgTAP setelah alur browser membandingkan saldo seluruh barang di jalur 3 dengan jumlah perubahan buku stok. |
| 7 · Peringatan | Lolos. Menipis berasal dari saldo uji di bawah Min. Minus dan jumlah barang minus diuji melalui simulasi respons rekap. Email ditunda sesuai keputusan 153. |

Typecheck, lint, unit, dan build lulus. Tiga tes alur dan 18 tes regresi P5 lulus pada Chromium 360/1280 dan WebKit 360. Seluruh 315 cek SQL lulus. Perbandingan layar diperbarui untuk Daftar Stok, Detail Stok, serta form dan detail Opname dan Terbuang. Staging, login Google sungguhan, HP fisik, dan CI cabang belum diverifikasi.
