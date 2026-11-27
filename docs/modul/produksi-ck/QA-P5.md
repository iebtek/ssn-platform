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
