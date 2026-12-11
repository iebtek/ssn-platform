# QA P44 · Pemulihan kiriman Wallet

## Bukti sementara

- Wallet HTTP tiruan di loopback, 2/2 tes lulus. DELETE didahului pemeriksaan referensi, hanya ID yang diminta dihapus, dan ID hilang atau masih dirujuk menghasilkan galat. Saat kuota habis, pekerja menunggu.
- Kelima belas layar acuan P44 dibuka di Chromium lokal sebelum perubahan.
- Reset lokal jalur 1 menerapkan 126 migrasi. Seluruh 2.519 asersi SQL lulus dalam 68 berkas. Cek mencakup pemisahan akun supplier dari CK/HO, hak Owner, ID kategori, dan penyimpanan biaya admin satu kali pada pembayaran gabungan.
- Playwright pengaturan dan regresi Wallet lulus 19 kasus, 8 dilewati sesuai cakupan tes HTTP. Uji akhir pengaturan dan form Supplier lulus 6/6 di Chromium 360, Chromium 1280, dan WebKit 360. Typecheck, lint, dan build Webpack lokal lulus.
- Sepuluh [tangkapan pengaturan](qa-screenshot/p44/) memperlihatkan Sambungan, konfirmasi Putuskan, dan ketiga tab pada 360 dan 1280 px. Data dan akun di tangkapan sintetis.
- Uji pembatalan dari aplikasi, pemulihan kiriman, biaya admin di Wallet, serta tangkapan hasil aplikasi masih dalam pengerjaan.

## Uji Owner di Staging setelah P44 siap

1. Minta PM menyiapkan mode tes Staging untuk pembayaran sintetis dan pastikan hanya akun tes yang bisa dipilih. Siapkan satu Faktur tes berstatus **Siap dibayar**.
2. Bayar Faktur dengan nominal biaya admin positif dan bukti sintetis. Cocokkan nilai Faktur yang menjadi Lunas. Di Wallet, cari nomor pembayaran dan cek dua catatan pengeluaran dengan akun, kategori, dan label yang sama. Pastikan biaya admin mempunyai catatan sendiri.
3. Sebagai Owner, buka menu baris di Laporan Pembayaran, pilih **Batalkan pembayaran**, isi alasan tes, dan konfirmasi. Pastikan Faktur kembali **Siap dibayar**. Tunggu status penghapusan selesai dan cek kedua catatan tes hilang di Wallet.
4. Bayar kembali Faktur tersebut dengan bukti sintetis baru. Pastikan nomor pembayaran berbeda dan masing-masing catatan hanya muncul satu kali. Pembayaran lama tetap ada di laporan dengan jejak batal, dan biaya admin yang batal tidak masuk total bulan.

Prosedur Staging belum dijalankan. Tidak ada token asli yang dipakai selama pengembangan lokal.
