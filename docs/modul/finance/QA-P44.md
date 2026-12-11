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

## Uji Owner di Staging setelah P44 siap

1. Minta PM menyiapkan mode tes Staging untuk pembayaran sintetis dan pastikan hanya akun tes yang bisa dipilih. Siapkan satu Faktur tes berstatus **Siap dibayar**.
2. Bayar Faktur dengan nominal biaya admin positif dan bukti sintetis. Cocokkan nilai Faktur yang menjadi Lunas. Di Wallet, cari nomor pembayaran dan cek dua catatan pengeluaran dengan akun, kategori, dan label yang sama. Pastikan biaya admin mempunyai catatan sendiri.
3. Sebagai Owner, buka menu baris di Laporan Pembayaran, pilih **Batalkan pembayaran**, isi alasan tes, dan konfirmasi. Pastikan Faktur kembali **Siap dibayar**. Tunggu status penghapusan selesai dan cek kedua catatan tes hilang di Wallet.
4. Bayar kembali Faktur tersebut dengan bukti sintetis baru. Minta PM memperbarui penunjuk pembayaran tes sebelum pekerja mengirim catatan baru. Pastikan nomor pembayaran berbeda dan masing-masing catatan hanya muncul satu kali. Pembayaran lama tetap ada di laporan dengan jejak batal, dan biaya admin yang batal tidak masuk total bulan.

Prosedur Staging belum dijalankan. Tidak ada token asli yang dipakai selama pengembangan lokal.
