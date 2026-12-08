# QA P21f — Revisi uji HRD 2

Mockup gabungan, detail, resign, dan lonceng dibuka di Chromium sebelum perubahan. Pengujian memakai data fiktif dan Supabase lokal jalur 3.

| Layar yang diperiksa | Hasil pemeriksaan |
| --- | --- |
| Data Karyawan, detail, dan Riwayat | Daftar dan Riwayat memakai TabelCK. Riwayat menampilkan Waktu, Aksi, Perubahan, Catatan dan mengelompokkan akses rahasia. Pagination muncul mulai baris keenam. |
| Resign, Aktifkan kembali, Cabut akses, Simpan data, Ganti peran | Status yang diperbarui menggantikan pesan hijau untuk tiga aksi akses. Pesan Simpan data dan Ganti peran tetap tersedia. |
| Lonceng di Head Office, Central Kitchen, Team Outlet | Semua peran aktif dapat membuka panel. Akun terhubung mendapat pesan sasaran. Akun baca-saja dapat membuka terbitan dan lampiran tanpa menulis atau menghitung konfirmasi. |
| Team Outlet › Pengumuman, Panduan, Data diri | Pengumuman dan Panduan memakai tabel bersama dan kartu HP DaftarHRD. Batas wajib baca, penanda belum dibaca, serta status konfirmasi terlihat langsung di kartu penerima. Konfirmasi hanya tampil sekali di detail Pengumuman. Data diri tetap berupa kartu baca/form. |
| Broadcast, Dokumen | Daftar sudah memakai tabel bersama. Broadcast memulihkan pesan “Broadcast terkirim.” dan tetap menampilkan jumlah penerima pengingat. Pesan sinkron Dokumen tetap memberi hasil aksi. |
| Supplier, Bahan Baku, Pembeli, Stok Opname, Stok Terbuang, Acuan Produksi, Acuan Packing, Rencana Produksi, Log Produksi, Harga Produk, Penjualan | Tabel bersama dan pagination bersyarat. Pemeriksaan keseragaman mencakup posisi daftar, filter, dan hasil kosong. |
| Purchase Order, Faktur Pembelian | Pengecualian PM. Tata letak mengikuti main, dengan urut lewat kepala Nomor dan pagination bersyarat. Gagal muat memakai pesan galat yang sudah ada. |
| Inventori Stok, Pembayaran Supplier | Pengecualian PM untuk tabel bertingkat dan pilihan pembayaran per supplier. Pagination bersyarat tetap berlaku. Pembayaran Supplier menampilkan satu peringatan Wallet terputus. |
| Laporan Pembayaran, Pengaturan Wallet | Laporan memakai tabel bersama. Pengaturan Wallet berupa form. Pemeriksaan memakai Wallet tiruan. |
| Beranda CK, Dashboard Head Office, Beranda Team Outlet | Ringkasan dan pintu navigasi. Lonceng mengikuti sesi aktif. |
| Absensi HRD, Logistik & Maintenance, Request jemput barang | Tautan ke aplikasi lama. Pemeriksaan terbatas pada navigasi dan tampilan workspace lokal. |

## Bukti uji

- Typecheck, lint, unit, dan build lokal lulus. Reset dari database kosong memasang migrasi P21f setelah P22. Seluruh 1.874 tes SQL lulus, termasuk aturan akses per peran, lampiran, terbitan mendatang, dan penolakan konfirmasi akun baca-saja.
- Chromium 360 dan 1280 lulus untuk 114 kombinasi kasus dan profil pada putaran terarah. Cakupan meliputi keseragaman 14 daftar CK, batas 25/26 di Supplier dan Bahan Baku, batas 5/6 di Riwayat, Pembelian, Pembayaran, HRD, Produksi, dan Penjualan. Batas Riwayat dihitung setelah pengelompokan.
- Putaran awal menemukan asersi lama yang masih mencari status di dalam tautan Panduan dan pengirim di dalam tautan Pengumuman. Pemeriksaan yang sama kini memakai baris tabel. Judul di Panduan dan Pengumuman dipendekkan di sel supaya aksi tetap bisa dijangkau di HP. Putaran ulang Komunikasi dan lonceng lulus 20/20.
- Tangkapan terang tersedia untuk [Riwayat 360](qa-screenshot/p21f/riwayat-360.png), [Riwayat 1280](qa-screenshot/p21f/riwayat-1280.png), [lonceng 360](qa-screenshot/p21f/lonceng-360.png), [lonceng 1280](qa-screenshot/p21f/lonceng-1280.png), [Pengumuman 360](qa-screenshot/p21f/pengumuman-360.png), dan [Pengumuman 1280](qa-screenshot/p21f/pengumuman-1280.png).

CI, WebKit, Staging, login Google asli, dan aplikasi lama belum diuji pada putaran ini.

## Revisi tinjauan PM 8 Des

Bukti akun penerima di HP 360 tersedia pada [Pengumuman](qa-screenshot/p21f/pengumuman-penerima-360.png) dan [Panduan](qa-screenshot/p21f/panduan-penerima-360.png). Tes memeriksa lebar kontainer dan perpindahan status sebelum dan sesudah konfirmasi. Posisi pagination diuji dengan data contoh lebih dari 25 baris di semua rute yang diperiksa. Hasil kosong di keseragaman tetap memeriksa posisi tabel dan bahwa pager disembunyikan.

Temuan peninjau kedua ditindaklanjuti dengan membatasi tangkapan penerima ke Chromium 360, memeriksa status setelah konfirmasi, dan menyelaraskan DEV/QA dengan pengecualian PO/Faktur serta pesan Broadcast.

Revisi lulus typecheck, lint, unit, build, dan 1.876 asersi SQL. Pada putaran browser, locator nama pengirim diperbarui mengikuti kartu HP dan data tambahan Harga Produk ditempatkan setelah barang utama. Uji ulang Broadcast dan P8f lulus di kedua ukuran. Simulasi respons 503 membuktikan PO dan Faktur menampilkan satu galat tanpa pesan “Dokumen tidak ditemukan.”.

Ke-58 kombinasi skenario dan profil Chromium 360/1280 lulus setelah uji ulang terarah. CI 47943799823 atas commit 5491e56 masih berjalan saat pemeriksaan terakhir.

## Revisi Owner 2 A

Reset lokal dari database kosong dan 1.883 tes SQL lulus. Untuk setiap peran baca-saja, server tetap mengirim tanggal batas dan menolak konfirmasi. Tes juga menjaga penolakan akses untuk karyawan yang sudah keluar. Temuan peninjau kedua ditindaklanjuti dengan memeriksa label persis “Belum konfirmasi” dan menguji tampilan Finance baca-saja menggunakan respons database lokal. Pratinjau dengan data Staging masih bergantung pada pemasangan migrasi P21f.

Typecheck, lint, unit, build, dan 16 pemeriksaan Chromium 360/1280 lulus setelah uji ulang terarah. Tes Finance awal pada database kosong ditolak oleh aturan Owner terakhir. Fixture sekarang menyiapkan Owner aktif tersendiri sebelum kedua akun skenario diubah menjadi Finance. Tangkapan daftar baca-saja 360/1280 di atas sudah diperbarui.

## Diagnosis WebKit CI 47947198301

Run pada `aa1283b` memakai dua pekerja dengan load awal 34,90 pada 8 CPU. Sembilan kasus gagal setelah retry dan tiga lulus setelah retry. Suite mencapai batas 45 menit dengan 201 kasus belum berjalan. Kasus P11c dan P11g gagal di Acuan Packing. Kasus pembelian gagal saat menunggu detail, formulir penerimaan, informasi pembayaran, atau dialog WA. Log menunjukkan titik asersi yang gagal dan belum mengidentifikasi permintaan yang terlambat atau gagal.

Daftar PO/Faktur pada `aa1283b` sama dengan main selain jumlah baris yang diteruskan ke Pagination. Nilai tersebut menentukan apakah navigasi pagination dirender. Ia tidak dipakai ketika memilih aksi, mengambil data detail, atau memuat PO di form Faktur. Fixture 26 baris dicegat di halaman dan konteks tes pagination, tanpa menambah data di database bersama. P21g sudah mencatat P14b, P14c-1, dan P13e sebagai kasus pemuatan yang juga muncul di run sebelum P21f. Perbaikan P21g tetap di cabangnya agar pekerjaan tes itu dapat ditinjau tersendiri.

WebKit 360 lokal dengan satu pekerja lulus **78 tes tanpa retry** dalam dua putaran. Kesembilan kasus gagal CI dan ketiga kasus flaky lulus, termasuk P14x yang membuka detail dengan endpoint kategori sengaja gagal. Kontrol pagination mencakup batas 25/26, daftar PO/Faktur, dan tiga layar P8f. Kontrol lonceng mencakup akun penerima dan baca-saja. Satu varian P14b dilewati sesuai kondisi tes karena memerlukan mode Nota berbeda.

Kegagalan CI tidak terulang dan belum ada bukti bahwa perubahan pagination, fixture P21f, atau lonceng menyebabkan kegagalan. Bukti paling kuat mengarah ke pemuatan yang melambat pada runner bersama, dengan beberapa kasus yang sudah dikenal P21g. Pengujian lokal tidak mengulang beban maupun susunan penuh run CI. Tidak ada perubahan aplikasi, fixture, timeout, atau retry dalam diagnosis ini.

## Integrasi P21g

Merge `b39182b` memasukkan `origin/main` (`da9f9d1`, mencakup P21g `530e309` dan P22b). Git menggabungkan `keseragaman-daftar` dan `p8b-produksi` tanpa konflik. Keseragaman tetap mengukur posisi dalam satu snapshot, memakai fixture lebih dari 25 baris, mengukur posisi pager, dan mengecek pager hilang ketika pencarian kosong. Tes PO/Faktur tetap menunggu respons dokumen dan memeriksa aksi sesuai peran.

WebKit 360 lulus 52 tes tanpa retry di dua putaran, termasuk seluruh kasus gagal konsisten dari CI sebelumnya, pagination, serta kartu Faktur P22b. Satu varian P14b dilewati sesuai syarat mode Nota. Spes keseragaman khusus Chromium lulus di 360 dan 1280. Putaran pertama Chromium 360 berhenti saat navigasi awal sebelum asersi dan lulus saat dijalankan ulang. Typecheck, lint, unit, dan build lulus. CI gabungan belum diverifikasi.
