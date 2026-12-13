# QA P58 · Payslip dan Kirim ke WA

| Kriteria | Hasil dan bukti |
|---|---|
| Terbit saat TF 2 dibayar, termasuk tanpa TF 1 | Lulus. Tes database menyimpan pembayaran, catatan pokok dan admin Wallet, tanggal TF 2 dan slip dalam transaksi yang sama. Tanggal TF 1 kosong. |
| Slip lama tetap beku | Lulus. Pembayaran ulang identik menghasilkan satu slip. Pembatalan mempertahankan kedua versi. Sumber lama ditolak saat mencoba revisi dan angka yang sama tidak menghasilkan versi ganda. |
| Perubahan P55 dan lonceng | Lulus untuk alur database. Penyesuaian P55 masuk sumber hitung, perubahan angka menghasilkan versi baru, dan lonceng sampai ke akun tertaut satu kali per versi. |
| Akses per akun | Lulus. Crew tidak membaca draf atau versi lama. SPV dan Wakil SPV satu Outlet tidak membaca slip Crew. HRD, Manager dan Owner membaca versi lama. Finance mendapat versi terbaru. |
| Rincian dan PDF | Lulus pada Chromium 360/1280 dan WebKit 360. Outlet terbit menampilkan kop, Revisi 1, jam terbit, dan PDF. CK belum terbit menampilkan draf dan menonaktifkan Unduh PDF. Uji PDF memeriksa berkas serta teks dan angka yang dicetak dari format yang sama. |
| Payslip saya | Lulus. Mode CK dan keadaan kosong diperiksa. Pada 360/1280 px, posisi kiri judul dan tabel dibandingkan dengan Supplier. Pagination tampil pada 26 periode dan tersembunyi pada daftar pendek. Posisi vertikal bilah mengikuti isi layar Payslip saya, yang memiliki slip di bawah tabel dan tidak memiliki isian cari. |
| Kirim ke WA dan templat | Lulus. Aksi ada pada menu TF 2 yang dibayar dan server memeriksa penerima. Popup di HP muncul dari bawah, pesan bisa disunting, dan URL WhatsApp memakai isian serta tautan Payslip saya. Dialog lama PO, Nota dan Surat Jalan tetap lolos termasuk unduh PDF. |
| Hub dan layar | Lulus. Hub mendokumentasikan pilihan tanpa lampiran. Dua ukuran terang direkam untuk Rincian Outlet, Rincian CK, Payslip saya, keadaan kosong, menu TF 2 dan popup WA. |

## Hasil uji

- Typecheck lulus untuk 4 paket. Lint lulus dengan tiga peringatan lama pada berkas referensi. Tes unit dan cakupan lulus. Build pratinjau jalur 1 lulus.
- PostgreSQL lokal dengan migrasi P58 dan pendahulu terkait. P58 32/32, regresi P57 110/110. Handler Edge P54 3/3.
- Playwright lulus 54 tes. Chromium 360 menghasilkan 37 lulus, termasuk keseragaman daftar CK setelah Storage jalur 1 dinyalakan. Chromium 1280/WebKit 360 menghasilkan 16 lulus. Satu tes baca Edge P54 yang dilewati dalam suite awal dijalankan terpisah dengan Edge lokal aktif dan lulus.
- [Tangkapan QA terang](qa-screenshot/p58/).

## Belum diuji

Staging, login Google sungguhan, perangkat dan WhatsApp asli, Wallet nyata, eksekusi penjadwal revisi dengan konfigurasi Staging, serta pengiriman TF 2 dari layar sampai Edge Wallet langsung dalam satu skenario lokal. Jalur TF 2 diperiksa dengan tes HTTP terisolasi dan transaksi database lokal.

Cara uji Owner di HP tersedia di [DEV P58](DEV-P58.md#cara-uji-owner-di-hp).
