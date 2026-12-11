# QA P52 · Pengaturan gaji

## Kriteria brief

| Kriteria | Bukti |
|---|---|
| Standar SPV dan Wakil SPV, tarif CK dan label khusus | 8 tes domain P52 lulus. Label ikut pada tunjangan standar SPV dan Wakil SPV, serta override Rp0. Standar jabatan dipilih untuk Outlet, tunjangan khusus menggantikan standar, dan CK hanya memperoleh tunjangan jabatan khusus. |
| Lembur Outlet/CK, komponen yang dikecualikan, Rp0 dan kosong | Tes domain memeriksa nominal harian, menit CK dan pembulatan seperti kolom Z, ketiadaan uang makan/denda atribut CK, override Rp0, dan pengembalian tarif umum setelah nilai dikosongkan. |
| Tarif berubah dan tetap setelah muat ulang | 39 tes SQL lulus, termasuk batas tanggal keluar untuk daftar, riwayat tarif eksplisit, dan penyimpanan. Tes browser dengan contoh fiktif memeriksa tab Tarif umum setelah simpan, serta pengiriman semua karyawan yang diubah dalam satu kali simpan. Tes browser ke RPC lokal membuktikan label CK dan Rp0 bertahan setelah muat ulang, lalu isian dapat dikosongkan. |
| Versi tarif, kompatibilitas Data Karyawan, simpan utuh, dan audit | Tes SQL memeriksa pemilihan versi bulan lalu, batas bulan WIB, perubahan dari jalur lama, pembaca M1, pelaku audit, revisi usang dan pembatalan satu tab saat salah satu baris ditolak. |
| Hak server dan layar | Tes SQL membuktikan Owner/HRD dapat menyimpan, Manager hanya membaca, anon dan peran lain ditolak. Tes browser membuka kedua tab sebagai Manager dan memeriksa isian edit/tombol Simpan tidak muncul. |
| Kedua layar memakai tabel bersama, satu pesan, dan pagination bersyarat | Tes browser memeriksa satu tabel, filter hanya di Per karyawan, filter di atas tab, label, satu pesan per simpan, dialog Batal, pagination saat lebih dari 25 baris dan hilang saat disaring. Tes pada 360 px menggeser tabel dan mengukur kolom Nama tetap di posisinya. |

Tes revisi P52 juga memeriksa bahwa Batal memuat revisi dan bulan terbaru setelah Simpan ditolak. Penjaga P14z tetap mengukur jarak bilah ke dasar area gulir, serta tes akses memeriksa menu Gaji untuk peran yang tepat.

## Tangkapan layar tema terang

| Layar | 360 px | 1280 px |
|---|---|---|
| Tarif umum | [HP](qa-screenshot/p52/gaji-atur-360.png) | [Laptop](qa-screenshot/p52/gaji-atur-1280.png) |
| Per karyawan | [HP](qa-screenshot/p52/gaji-atur-orang-360.png) | [Laptop](qa-screenshot/p52/gaji-atur-orang-1280.png) |

## Pemeriksaan lokal

`pnpm typecheck`, `pnpm lint`, `pnpm test`, dan build lewat `pnpm jalur build` lulus. Lint mencatat dua peringatan yang sudah ada di skrip mockup HRD. Migrasi P52 diuji langsung di Supabase jalur 2 karena cadangan jalur lokal memuat tiga versi lama yang sudah tidak ada di cabang. Riwayat migrasi lokal lama tidak diubah.

Playwright P52 lulus 15 uji di Chromium 360, Chromium 1280, dan WebKit 360. Perintah cepat P52 dan area lulus 13 uji di Chromium 360, dengan satu kasus konfigurasi alamat kosong yang diuji dalam build terpisah.

Tes keseragaman daftar CK lulus di Chromium 360 dan 1280 px. Konfigurasi tes melewati WebKit untuk tes tersebut. Percobaan pertama gagal karena penyimpanan foto lokal mati. Setelah penyimpanan dinyalakan pada jalur 2, tes yang sama lulus.

Per karyawan dibandingkan dengan Supplier pada 360 dan 1280 px. Posisi judul, lebar kotak cari, dan tepi kiri tabel mengikuti acuan. Pagination berada di kaki tabel pada kedua layar. Tab Pengaturan gaji memberi jarak tambahan sebelum tabel, dan bilah Simpan/Batal berada di bawah pagination. Tarif umum sengaja tidak memiliki pencarian dan pagination karena hanya tujuh komponen.

## Pengujian revisi sebelum push

- Seluruh migrasi dipasang dari awal pada Supabase jalur 2. Semua 39 pemeriksaan SQL P52 lulus pada skema bersih. Cadangan lama jalur 2 disimpan terpisah.
- Penjaga P14z awalnya mengikuti pembuka dokumen yang tidak ada pada halaman ini. Setelah tes membuka langsung Simpan, pengukurannya menemukan celah 16 px di build lama. Situs memakai pola bilah CheckPoint dan pemeriksaan 1 px yang sama lulus di dua ukuran Chromium. Kedua tab difoto ulang.
- Seluruh Playwright dijalankan tanpa membatasi berkas, dengan tiga proyek, tiga worker, dan satu pengulangan otomatis. Hasil 1.412 lulus, 128 dilewati oleh konfigurasi, 3 lulus pada pengulangan otomatis, dan 3 gagal setelah pengulangan. Ketiganya berada di luar P52 pada WebKit. Dua skenario P11o mencapai batas 120 detik, dan P5 tidak menemukan baris contoh stok. Ketiga kasus lulus dalam uji terpisah dengan satu worker, masing-masing dalam 30,2 detik, 20,8 detik, dan 5,6 detik. Batas diagnosis 240 detik hanya dipakai di perintah ulang. Tes repo tetap memakai batas semula.
- Daftar tepat Gaji untuk Owner, Manager, dan HRD lulus di matriks akses. Lima kasus P52 lulus pada masing-masing proyek. Penjaga bilah P52 lulus pada kedua proyek Chromium. Build tanpa alamat lama menjalankan ketiga kasus alamat kosong dan semuanya lulus.

## Verifikasi keputusan Owner 130

Bilah Tarif umum menampilkan “Berlaku mulai bulan Desember” pada tangkapan 360 dan 1280 px. Tes P52 memeriksa Desember dan perubahan ke Januari setelah data bulan baru dimuat. Kedua spec P52 dan P14z lulus dengan 83 kasus di tiga proyek. Sebanyak 31 kasus dilewati sesuai aturan penjaga di WebKit.

## Cara uji di HP

1. Pakai akun HRD atau Owner, buka Head Office › Gaji › Pengaturan gaji pada pratinjau dengan data fiktif.
2. Tab Tarif umum. Ubah satu tarif, tekan Simpan, dan muat ulang. Jika belum ada baseline fiktif, isi semua nominal yang berlaku pada simpan pertama.
3. Tab Per karyawan. Cari contoh Staf CK, geser tabel sampai Label tunjangan dan Tarif khusus. Isi tunjangan, label bebas, dan Tarif khusus Rp0 lalu Simpan. Muat ulang dan buka tab lagi. Angka Rp0 dan label harus tetap tampil.
4. Kosongkan Tarif khusus dan Simpan. Muat ulang. Sel kembali menampilkan petunjuk tarif umum. Ubah satu nilai lagi, tekan Batal lalu Buang. Isian tersimpan kembali tampil.
5. Buka dengan Manager. Kedua tab dapat dibaca, dan tombol Simpan tidak tampil.

## Belum terbukti

HP fisik, login Google sungguhan, baseline dari Sheet asli, uji mundur P53, dan pemakaian tarif asal pada hasil beku P54/P57 masih perlu verifikasi. CI menjalankan migrasi dari awal dan tes cabang.
