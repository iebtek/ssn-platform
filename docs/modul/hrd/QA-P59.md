# QA P59 · Kelola akses

| Kriteria | Hasil dan bukti |
| --- | --- |
| Riwayat perubahan akses | Lulus. SQL menguji hak baca per peran serta penolakan tulis lewat API. Regresi P15a, P21b, BUG-12, dan Undangan menguji penautan, perubahan peran, resign, pemulihan dan aturan Owner terakhir. Alur Playwright Akses mengundang, mengganti peran, mencabut, memeriksa tiga baris audit, lalu mengaktifkan akun kembali. |
| Terakhir masuk | Lulus. SQL memakai waktu uji di Auth untuk Owner dan HRD, serta memastikan HRD tidak menerima akun pengelola. Playwright memeriksa format WIB dan menyembunyikan kolom lewat Kolom. |
| Dialog akses | Lulus. Playwright memeriksa Owner dan HRD, urutan terbaru, workspace yang mengikuti peran, alamat tersamar, lebar dialog HP, dan konfirmasi cabut. |
| Filter Peran | Lulus. Playwright memeriksa filter Team Outlet dan memastikan kotak cari tetap bertuliskan Cari nama atau ID. |
| Keseragaman daftar | Lulus di Chromium 360 dan 1280. Tes memakai Supplier sebagai acuan posisi pencarian, tabel, dan pagination di daftar CK. Data Karyawan memakai komponen tabel dan filter yang sama. |

- Playwright Chromium 360 lulus 20 tes. Chromium 1280 dan WebKit 360 lulus 23 tes, dengan 1 tes keseragaman dilewati di WebKit sesuai konfigurasi tes.
- SQL lokal jalur 3 menjalankan 923 pemeriksaan di 6 berkas, semuanya lulus.
- Pemeriksaan tipe, lint, tes unit, dan build lulus. Lint menampilkan 2 peringatan lama di berkas mockup HRD.
- Tangkapan tema terang 360 dan 1280 tersedia di [folder P59](qa-screenshot/p59/). Data tampilan di tes P59 fiktif dan alamat sudah tersamar.

## Uji Owner di HP

1. Buka Data Karyawan, undang akun uji sebagai Inventory, lalu buka **⋯ → Akses akun**.
2. Ganti peran ke Purchasing dan simpan. Buka dialog lagi, pilih **Cabut akses**, lalu setujui konfirmasi.
3. Buka dialog lagi dan cek tiga peristiwa terbaru dengan label Owner dan jam dalam WIB.
4. Masuk dengan akun Google Crew uji, lalu cek kolom **Terakhir masuk** dan dialog akun Crew. Coba menu **Kolom** serta filter **Peran**. Ulangi sebagai HRD untuk memastikan riwayat pengelola tidak tampil.

## Belum diuji

Login Google sungguhan, Staging, dan perangkat HP asli. Playwright memakai sesi lokal. Perubahan akses sebelum migrasi tidak memiliki riwayat P59.

## Perbaikan setelah CI 48738263723

- P14a mencari undangan baru lewat kotak cari sebelum memastikan Purchasing tampil dengan alamat tersamar.
- P15b dan P21b membuka detail akun dari menu ⋯. P21b juga memeriksa konfirmasi saat membuang perubahan peran.
- P15a menyiapkan satu karyawan keluar fiktif dan memilih Bukan pengganti saat menyetujui pendaftar. Kasus ini bisa diuji walaupun daftar pengganti berisi data dari tes lain. Data sementara dibersihkan di akhir tes.
- P15a menunggu respons pengiriman formulir setelah unggahan foto. P15b menunggu semua kategori selesai disinkronkan sebelum memeriksa pesan sukses.
- Uji lokal jalur 3 mencakup 51 skenario di Chromium 360, Chromium 1280, dan WebKit 360. Setelah perbaikan waktu tunggu unggahan dan sinkron, kedua alur lulus ulang di ketiga profil. Typecheck, lint, tes unit, dan build lulus.
- Alur dokumen P15b juga lulus di Chromium 1280 dengan layanan Edge lokal dalam mode contoh sesuai CI.

## Tinjauan kedua

- Playwright P59 dan P28 lulus 21 tes pada tiga profil. Cek mencakup menu seragam, tinggi tombol 32 px, peran akun tertaut, hak baca HRD, dan pesan galat ganti peran. Empat tangkapan daftar diperbarui.
- Saat tinjauan kedua, daftar dan dialog pengelola mengikuti samaran pada mockup. Keputusan 131 di bawah mengganti perilaku itu.
- Pemeriksaan tipe, lint, unit, dan build lulus. Lint masih melaporkan dua peringatan lama di mockup HRD.
- Pada database lokal bersih, 929 pemeriksaan SQL lulus. Volume uji lama disalin sebelum rangkaian penuh dimulai.
- Rangkaian e2e penuh dengan alamat aplikasi lama terisi menjalankan 1.537 skenario. Hasil awal 1.397 lulus langsung, 5 lulus setelah percobaan ulang, 124 dilewati, dan 11 gagal. Sembilan kegagalan berasal dari pemilih tes yang perlu membedakan baris pengajuan dan karyawan bernama sama. Dua kegagalan lainnya ada di tes stok WebKit.
- Build tanpa alamat aplikasi lama lulus di tiga profil untuk skenario tombol Absen.
- Uji ulang setelah memperjelas pemilih baris lulus 15 skenario HRD pada tiga profil, termasuk sembilan kegagalan awal. Kedua tes stok yang gagal juga lulus saat dijalankan terpisah di WebKit. Rangkaian penuh dijalankan sebelum perubahan pemilih tes ini. Versi akhir pemilih diuji melalui uji ulang terarah.

## Keputusan Owner 131

- Daftar dan dialog akun pengelola mandiri menampilkan alamat lengkap hanya untuk Owner. Tes memakai dua alamat fiktif yang memiliki samaran sama, lalu membuka dialog yang sesuai lewat label tombol ⋯. Dialog karyawan tetap menampilkan samaran.
- SQL P21b lulus 100 pemeriksaan, termasuk hak baca Owner dan penolakan baca alamat pengelola melalui RPC daftar dan RLS undangan untuk HRD serta Manager.
- Playwright lulus 85 tes Chromium 360 untuk P59 dan alur Data Karyawan. Chromium 1280 dan WebKit 360 lulus 18 tes tambahan. Pemeriksaan tipe, lint, unit, dan build lulus. Tangkapan daftar Owner dan dialog pengelola diperbarui dengan data fiktif.

## Perbaikan setelah CI 48775559830

- P15a sempat memilih tombol Periksa pengajuan sebelum data akun selesai. Tombol terganti dengan menu ⋯ sebelum sempat diklik. Data Karyawan kini menandai tabel sedang memuat dan menampilkan aksi setelah bentuk tombol bisa dipastikan. Tes P59 menahan respons akun untuk memeriksa kondisi ini.
- P5 Stok Opname habis waktu pada dua titik pemuatan detail di Chromium 1280. Tes sekarang menunggu respons baris dokumen yang tepat dan tampilnya barang sebelum memeriksa input nonaktif dan angka selisih yang sama.
- Uji lokal lulus 121 cek SQL dan 43 skenario Playwright terkait di Chromium 360/1280 serta WebKit 360. Setelah pemilih P5 dibatasi ke baris yang terlihat, uji P5 lulus di ketiga profil, termasuk dua ulangan tambahan di Chromium 1280. WebKit lulus setelah satu percobaan ulang karena pemilih Filter Status sempat tidak terbuka. Typecheck, lint, tes unit, dan build lulus.
