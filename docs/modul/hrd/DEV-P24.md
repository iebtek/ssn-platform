# DEV P24 — Sumber Dokumen per kategori

## Kontrak dan penyimpanan

- Migrasi `20261209001600_hrd_sumber_dokumen.sql` memindahkan kategori teks ke FK. Enam kategori awal mempertahankan ID dokumen, setelan terbit, versi, dan konfirmasi. Nama lama hanya dipakai oleh sinkron kompatibilitas. Dokumen lama yang belum terbit tetap bisa diterbitkan lewat Atur.
- `hrd_sumber_dokumen({})` membaca daftar kategori berurutan. Edge memeriksa peran dan link sebelum memanggil `hrd_simpan_sumber_dokumen`; RPC tulis khusus server memeriksa pelaku sekali lagi. Simpan memeriksa bahwa daftar link yang divalidasi masih berlaku. Riwayat menyimpan perubahan kategori, pelaku, dan waktu. Nonaktif memutus link, menjaga versi dan riwayat, serta melepas dokumen dari Panduan dan hitungan onboarding.
- `dokumen-sinkron` menangani Uji link, simpan kategori, serta sinkron per kategori. Uji link membaca metadata dan daftar saja. Sinkron membaca sampai empat lapis, maksimal 200 Google Docs. Isi kategori disimpan dalam satu transaksi setelah daftar dan isi lengkap. Dokumen hilang ditandai setelah sinkron lengkap. Folder lama tetap dicari dengan nama awal pada kategori tanpa link, kecuali Template SPK. Pengaturan lama dapat dipensiunkan setelah semua link yang dipakai diisi dan diuji.
- Bawaan kategori langsung berlaku bagi dokumen baru. Pengecualian manual bertahan saat bawaan berubah. Perpindahan Drive memakai bawaan baru dan mempertahankan referensi konfirmasi. Menyalakan Wajib membuat konfirmasi saat ini menunggu apabila versi lama sudah pernah dikonfirmasi, sambil mempertahankan catatannya.
- `hrd_daftar_dokumen` hanya mengirim metadata. `hrd_lihat_dokumen({id})` mengirim isi yang tampil, tanggal, dan untuk dokumen wajib jumlah konfirmasi dari karyawan aktif yang cocok. Untuk Template, pratinjau admin membaca versi terbaru dengan data rekaan. Versi dengan kolom tak dikenal ditandai dan versi sah sebelumnya tetap tersedia.
- Izin Manager diterapkan pada grup Komunikasi, penjaga halaman Dokumen/Sumber dokumen, Edge, RPC daftar/atur/pratinjau, dan penyajian gambar privat. Peran lain tetap ditolak di batas server.
- Onboarding membaca kategori aktif sesuai kelompok dan nomor langkah. Langkah kosong tetap menunggu. Peringatan mencakup langkah 2 dan 3 serta memakai nama kategori.

## SPK

Pengisi template menerima sepuluh kolom. NIK dibaca di dalam jalur server yang sudah dibatasi. NIK, tempat dan tanggal lahir, serta alamat harus ada untuk menyusun SPK. Tanggal isi ditulis dalam bahasa Indonesia. Tanggal surat dihitung saat tanda tangan dalam WIB, sementara tanggal mulai pada tajuk tetap ISO. Tanda tangan membandingkan ID versi dan menyusun isi dari data server, sehingga isian klien diabaikan. Template dengan rangkaian 16 digit ditolak sebelum penyimpanan. Isi SPK yang sudah ditandatangani tetap memakai salinan beku.

Migrasi `20261209001610_hrd_audit_salinan_spk.sql` menerapkan keputusan Owner 9 Des. `hrd_spk_karyawan` mencatat satu baris pada `hrd.karyawan_riwayat` untuk setiap pembacaan yang berhasil oleh Owner, HRD, atau Manager. Catatan menyimpan pelaku, ID karyawan pemilik salinan, aksi, dan waktu, dengan kolom sebelum dan sesudah kosong. Pratinjau dan Cetak SPK memakai isi salinan yang sama, termasuk NIK penuh bila ada di SPK yang telah ditandatangani. Cetak memakai lembar yang sudah dimuat. Karyawan tetap membaca salinan sendiri melalui `hrd_spk_saya`. Hak Manager di Data Karyawan tetap terbatas, termasuk saat meminta NIK lewat `hrd_buka_rahasia`.

## Acuan tampilan

- Daftar memakai pola Supplier melalui `TabelCK`, `BilahFilter`, filter kolom, dan pagination bersama. Pada HP mengikuti kartu `DaftarHRD` yang sudah dipakai Dokumen.
- Filter sasaran dialog meniru Dokumen. Pratinjau memakai `IsiDokumen` dari Panduan. Sorotan kolom contoh hanya dipakai di pratinjau Template admin dan dicatat di design system.
- Tes lama diselaraskan pada perubahan yang diminta brief. Manager bisa membuka Dokumen, dokumen langsung terbit dari bawaan, tautan folder hilang, hasil sinkron muncul per kategori, dan server menyusun SPK dari versi template. Fixture SPK melengkapi data diri sebelum tanda tangan. Cek penerbitan, konfirmasi ulang, tanda tangan, salinan, cetak, dan akses tetap diuji.

## Sisa untuk PM

- Uji akun robot dengan sumber Drive nyata, terutama berbagi subfolder dan file Template tunggal. Lokal memakai respons tiruan dan contoh.

## Cara menyiapkan Template SPK

1. Di **Sumber dokumen**, buka kategori bertanda Sumber Template SPK. Tempel link satu Google Docs yang sudah dibagikan ke akun robot sebagai Pelihat, lalu pilih **Uji link** dan **Simpan**.
2. Pakai tabel dua kolom untuk label dan isian. Letakkan `{{no_ktp}}` pada sel nomor KTP. Teks, judul, daftar, tabel dan gambar ikut terbawa. Tebal, miring, perataan, header/footer, tab dan jarak tidak ikut terbawa.
3. Pilih **Sinkron sekarang**, lalu buka ikon mata di **Dokumen**. Periksa sorotan data contoh dan perbaiki kolom tak dikenal di Google Docs sebelum uji tanda tangan.

## Revisi peninjau kedua

| Butir | Hasil verifikasi dan perubahan |
|---|---|
| 1, 7 | Migrasi lama menyamakan status tampil dengan pengecualian. Sekarang target, Wajib, dan keikutsertaan dibandingkan dengan bawaan. Putaran 3 menggantikan keputusan penerbitan otomatis untuk dokumen lama. Dokumen lama yang belum diatur tetap menunggu penerbitan. Konfirmasi yang sudah ada dipertahankan. Atur memakai pembanding yang sama. |
| 2 | Jadwal lama mengirim satu permintaan kosong. Migrasi `20261209001620_hrd_antrean_sinkron_dokumen.sql` mempertahankan pemicu Senin 06.00 WIB dan menambahkan pekerja ringan per menit. Antrean menunggu satu respons sebelum mengirim kategori berikutnya. Galat kategori dicatat oleh Edge. Jika permintaan otomatis gagal atau tidak memberi respons, pekerja mencatat kegagalan kategori dan melanjutkan antrean. |
| 3, 9 | Pembacaan kategori pembanding yang rusak sebelumnya menghentikan Uji/Simpan. Kini sumber tersebut menghasilkan peringatan, sementara link identik dan folder bersarang yang ditemukan tetap ditolak. Pemeriksaan serentak di database mencocokkan ID, link, keaktifan dan jenis Template. Waktu serta hasil sinkron bisa berubah tanpa membatalkan Simpan. Link Docs berprofil diterima dan galat kuota 403 diberi pesan terpisah dari galat berbagi. Jalur lama `DOKUMEN_FOLDER_ID` juga membaca subfolder hingga empat lapis setelah folder kategori ditemukan. |
| 4, 5 | Fixture Template memang menyalin langkah 3. Baris dan tangkapannya sekarang menunjukkan tanda pisah. Edge mengirim hasil kategori tanpa jumlah jika sumber belum diisi, termasuk Template, dan klien menampilkan pesan yang sesuai. Folder yang sudah terhubung dan benar-benar kosong tetap menghasilkan jumlah nol. |
| 6, 11 | Panduan dan pengingat memakai syarat yang sama dengan langkah onboarding. Bacaan Wajib tetap meminta konfirmasi. Ringkasan yang mendeteksi langkah tanpa kategori bertanda mengarah ke Sumber dokumen. |
| 8, 12 | Tes tambahan mencakup RLS, urutan Panduan, payload SPK di luar catatan akses, kategori nonaktif, galat per kategori, dan validasi link. Template menolak rangkaian 16 digit dengan pemisah spasi atau strip. |
| 10 | Dialog di main menggulir pratinjau bersama tombol. Di 360 px, kop pratinjau kini bertumpuk, metadata memakai satu kolom, dan tombol Cetak berada di kaki dialog di luar area gulir. Lembar cetak memakai gaya cetak yang sama. Potongan di ujung chip Dokumen berasal dari wadah gulir horizontal `BilahFilter` yang juga dipakai daftar lain di main. Perilaku bersama ini dipertahankan. |

Sisa uji eksternal tetap mencakup Drive dengan akun robot, jadwal cron di Staging, serta printer fisik.

## Perbaikan CI 48154612085

`uji-bersamaan.mjs` membuat klon database untuk skenario transaksi CK dan antrean Wallet. Klon memuat skema Auth dan Storage. Pengecualian migrasi jadwal HRD yang lama membuat klon berjalan tanpa `pg_net` dan `pg_cron`. Saat migrasi antrean P24 diterapkan di klon, tipe `net._http_response` gagal ditemukan. Perbaikan awal mengecualikan kedua migrasi penjadwalan HRD di klon. Putaran 3 memasukkan migrasi antrean kembali dengan penjaga pendaftaran jadwal. Kedua migrasi dan tes antrean HRD tetap tercakup oleh `supabase test db` pada database lokal utama.

## Perbaikan CI 48155564057

- WebKit menemukan status Panduan di luar viewport pada kedua percobaan. P24 membuat lebih banyak dokumen langsung tampil, sehingga pilihan fixture bergantung pada isi dan urutan daftar. Dengan 30 dokumen fiktif yang mendahului fixture, tes lokal juga gagal menemukan tautan di halaman awal. Tes kini mencari judul pada tiap kunjungan ke daftar. Cek status di viewport, lebar tabel, dan alur konfirmasi tetap dipertahankan.
- Chromium 1280 melaporkan Jumlah PO tetap bernilai awal `1` setelah rangkaian tombol pintasan dan ketik. Tes transaksi kini memakai `fill` dan tetap memeriksa nilai Jumlah dan Harga satuan sebelum menyimpan. Log belum membuktikan masalah di komponen angka, sehingga perubahan hanya pada tes alur.
- Baris `memuat-ck` dan `p4-pembelian` dalam daftar diagnostik tercatat lulus pada run yang sama.

## Revisi peninjau putaran 3

- Migrasi lama terbukti mengisi penanda tampil dan menyalin bawaan ke dokumen belum diatur. Koreksi ini menjaga semua kolom pengaturan dan referensi lama. Penanda internal baru menjaga dokumen tersebut menunggu Atur saat sumber disinkronkan ulang. Daftar menyebut **Belum tampil** dan dialog menyiapkan bawaan kategori sebelum **Terbitkan**. Dokumen baru hasil sinkron tetap langsung mengikuti bawaan.
- Fixture `supabase/tests/fixtures/p24-migrasi` disisipkan sebelum migrasi 01600 dan diverifikasi setelah 01620 pada database uji kosong. Perbandingan menyertakan seluruh nilai lama selain nama kategori yang memang menjadi FK, data versi, sidik, dan baris konfirmasi. Fixture dibersihkan sebelum suite SQL.
- Jalur keyboard P11l dipulihkan, termasuk cek Jumlah dan Harga setelah kedua isian diketik. Reproduksi Chromium 1280 dari PO baru dengan **Atur Barang → Terapkan → ControlOrMeta+a → ketik 100** menampilkan nilai 1. Jejak kejadian menunjukkan digit pertama masuk ke input Jumlah, tetapi dialog yang sedang menutup mengambil fokus sebelum dua nol. Tes kini menunggu elemen dialog lepas dari halaman. InputAngka menerima input yang memang sampai ke kolom, sehingga koreksi dilakukan pada kesiapan langkah tes. Tes P15b menggunakan daftar Panduan penuh, berpindah halaman bila perlu, lalu menggulir ke lencana status. Cek viewport dan lebar wadah tetap berjalan pada daftar penuh.
- Vault kosong sekarang membuat pemicu berhenti tanpa menimpa hasil sinkron. Galat saat mengantrekan HTTP dicatat hanya pada kategori yang gagal dan barisnya dihapus. Cron hanya didaftarkan di database `postgres` yang memiliki skema `cron`. Klon konkurensi dapat memasang definisi antrean tanpa menjalankan jadwal.
- Pengaman Template SPK menerima deteksi rangkaian digit dengan pemisah titik dan garis miring, selain spasi dan strip.

### Catatan rilis

- Siapkan pembersihan berkala `cron.job_run_details`. Pekerja per menit dapat menambah sekitar 1.440 catatan per hari. Putaran ini belum mengatur masa simpan.
- Jalur kompatibilitas `DOKUMEN_FOLDER_ID` menelusuri subfolder hingga empat lapis setelah menemukan folder kategori.
