# DEV P13g — Kesiapan daftar Log Produksi

CI main `47062751864` mencatat kasus WebKit yang tidak menemukan baris atau tindakan uji di Log. Pemeriksaan aplikasi menemukan bahwa daftar dan kartu sama-sama meminta `ck_data_produksi` ketika halaman dibuka. Daftar juga dapat menampilkan hasil sebagian saat data Rencana belum tiba. Kedua alur kini berbagi permintaan katalog yang sedang berjalan melalui cache sesi. Daftar menampilkan kerangka hingga bacaan Log, Rencana, dan katalog tersedia. Pembaruan setelah data tersedia tetap memakai indikator segar yang sudah ada.

Kerangka P13f menjaga posisi tabel untuk data berisi yang diuji. Saat ringkasan kosong, kartu boleh menyusut, dan keterangan tambahan dapat mengubah tinggi kartu. Salinan data terakhir hanya dipakai komponen kartu. Tabel tetap membaca Log, Rencana, dan katalog dari sumbernya sendiri. Tes interaksi daftar menggunakan helper kesiapan bersama. Helper mengikuti pola P8b dengan menunggu kartu selesai dan tabel tidak sibuk sebelum mengetik atau menekan aksi. Tes yang mengukur keadaan memuat, menguji aksi di kartu, atau langsung membuka detail mempertahankan kondisi kesiapan masing-masing.

Kegagalan pertama skenario Manager terjadi di Acuan Produksi sebelum membuka Log. Tes sekarang menunggu tabel Acuan selesai membaca daftar awal dan memeriksa nilai pencarian. Galat `browserContext.close: Test ended` muncul setelah batas waktu tes pada retry CI. Log yang tersedia belum memastikan penyebab retry tersebut.

Pada ulangan lokal, snapshot salah satu kegagalan Manager menunjukkan alasan Void Nota kosong dan tombol konfirmasi nonaktif. Tes kini memfokuskan kolom dengan klik, mengetik alasan melalui keyboard, dan memeriksa nilainya sebelum konfirmasi. Hak akses dan asersi Void tetap sama.

## Sisa untuk PM

Acuan Produksi masih membaca rincian resep dalam kelompok per produk saat mencari bahan. Optimasi alur itu berada di luar perbaikan ini. Belum ada bukti bahwa perubahan pada kartu Log menyebabkan kegagalan Manager di Acuan.
