# QA P44 · Pemulihan kiriman Wallet

| Kriteria | Bukti lokal |
| --- | --- |
| Pengaturan Owner, akun 00–05 dan HO, kategori ID | SQL `p44_pengaturan_wallet`, Playwright `p44-pengaturan-wallet`. |
| Biaya admin terpisah dari pembayaran | SQL supplier gabungan dan Kompensasi. Uji Wallet tiruan mencakup temuan ulang catatan admin setelah POST putus. |
| Antrean dan pencocokan | SQL klaim tunggal, pemulihan hanya catatan yang gagal, dan tenggat penghapusan. Tiruan HTTP mencocokkan nomor tepat dan melewati catatan bernomor mirip. |
| Pembatalan dan laporan | SQL menguji alasan, hak akses, klik ganda, respons POST setelah batal, relasi pembayaran lama, bayar ulang, serta pemulihan Faktur dan Kompensasi. |
| Acuan visual | 15 layar mockup diperiksa sebelum perubahan. Ada 32 [tangkapan aplikasi](qa-screenshot/p44/) pada 360 dan 1280 px, termasuk kartu Sambungan dan tab kategori supplier yang dipotret terpisah. Data sintetis. Bingkai halaman, dialog, dan pemilih berkas Kompensasi memakai komponen aplikasi yang sudah ada. |

## Hasil cek teknis

- Reset lokal jalur 1 dan SQL **2.550 asersi lulus** dalam 69 berkas.
- Adaptor Wallet dan tiruan HTTP **3/3 lulus**. GET referensi mendahului DELETE, hanya ID yang tepat dihapus, dan hasil yang belum pasti tetap memerlukan pemeriksaan.
- Playwright **105 skenario lulus** pada Chromium 360/1280 dan WebKit 360, termasuk dua skenario Kompensasi P40 yang diuji ulang di Chromium 360. Dua belas skenario adaptor Wallet hanya dijalankan pada profil yang ditentukan tes.
- Typecheck, unit, lint, dan build statis Webpack lulus. Lint melaporkan dua peringatan lama pada arsip mockup HRD.

## Uji ulang setelah tinjauan

- Reset jalur 1 menerapkan migrasi 00600–00900. **2.569 asersi SQL lulus** dalam 69 berkas. Regresi mencakup transfer lama tanpa klaim, alasan kategori ganda dan tiga alasan penolakan lain, batas hitungan/pemicu sesi tes dan penghapusan yang diizinkan, serta kirim ulang dengan akun dan kategori yang sama.
- Typecheck, lint, unit, build statis, dan 3 tes adaptor Wallet tiruan lulus. Lint masih melaporkan dua peringatan lama pada arsip mockup HRD.

- Playwright **71 skenario lulus** di Chromium 360, Chromium 1280, dan WebKit 360. Empat varian tes pekerja P40 dilewati sesuai cakupan tes yang hanya memakai Chromium 360. Satu uji filter WebKit sempat gagal membuka pilihan setelah menu aksi ditutup. Setelah tes menunggu menu tertutup dan fokus kembali, kasus itu serta regresi aksi P28 lulus ulang di ketiga profil.
- Tangkapan Laporan Pembayaran dan Kompensasi diperbarui pada 360 dan 1280 px.

## Uji gabungan P45

- Galat CI impor `walletTiruan` bisa diulang lokal saat Playwright memuat tes `node:test` P44 bersama spec P40. Setelah tiga cek adaptor dipindah ke spec Playwright, `--list` dengan profil CI mendaftarkan 1.022 skenario Chromium dan 503 skenario WebKit tanpa galat. Tiga cek adaptor tetap terdaftar.
- Reset dan seluruh SQL lulus, **2.569 asersi** dalam 69 berkas. Uji bersamaan juga lulus untuk stok Faktur dan klaim Wallet tiruan. Typecheck, lint, unit, dan build statis Webpack lulus.
- **74 skenario browser** lulus di tiga profil, ditambah **15 skenario adaptor Wallet tiruan** di Chromium 360. Empat skenario Chromium 360 sempat melampaui batas waktu pada putaran gabungan dan lulus saat diulang tanpa mengubah tes. Empat varian tes P40 dilewati sesuai pembatasan profil yang sudah ada.
- Verifikasi pengajuan mempertahankan pola P45: baris dengan satu aksi tetap memakai menu saat tabel masih memuat baris dengan tiga aksi. Setelah maksimum turun ke dua atau kurang, ikon langsung kembali tampil. Laporan untuk Purchasing dan tabel Kompensasi dengan satu atau dua aksi juga memakai ikon langsung.

## Uji Owner di Staging setelah P44 siap

Sesi ini memerlukan izin Owner karena mengaktifkan Wallet asli di Staging. Gunakan fixture sintetis dan akun tes Kasir. PM menjalankan workflow resmi [Wallet ssn-staging](../../../.github/workflows/wallet-staging.yml) pada main sesuai [prosedur P14c-3](DEV-P14c-3.md).

1. Pastikan pekerja P44 terpasang dan aktif. Siapkan Faktur **Siap dibayar** senilai Rp1.000 untuk supplier sintetis dengan kata **TES** di namanya. PM mulai sesi kosong lewat **matikan**, **status**, **tahan**, lalu **nyalakan** sesuai prosedur. Pada layar Bayar, pastikan hanya Kasir tes yang bisa dipilih.
2. Sebagai Owner, bayar Faktur dengan biaya admin positif dan bukti sintetis. Cek Faktur Lunas. Di Wallet, cari nomor pembayaran dan cocokkan dua catatan pengeluaran dengan akun, kategori, dan label yang sama.
3. Di Laporan Pembayaran, pilih **Batalkan pembayaran**, isi alasan tes, dan konfirmasi. Cek Faktur kembali **Siap dibayar**. Tunggu hasil penghapusan, lalu pastikan kedua catatan tes hilang dari Wallet.
4. Bayar ulang memerlukan sesi tes baru. Setelah penghapusan selesai, PM jalankan **matikan** dan cek **status** sampai pekerja berhenti, lalu **pulihkan**, **tahan**, dan **nyalakan**. Bayar kembali dengan bukti sintetis baru. Pastikan nomor baru berbeda, masing-masing catatan muncul satu kali, dan pembayaran lama tetap tercatat sebagai batal. Biaya admin yang batal tidak masuk total bulan.
5. Akhiri sesi dengan **matikan**, **status** sampai pekerja berhenti, lalu **pulihkan**. Bila hasil kirim atau hapus belum pasti, periksa bersama PM sebelum mengulang.

Uji Wallet asli dan Staging belum dijalankan. Mode tes Staging hanya mengizinkan pembayaran supplier yang dipilih, sehingga alur Kompensasi hanya terbukti dengan Wallet tiruan lokal.
