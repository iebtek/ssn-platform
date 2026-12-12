# DEV P56 · Seblak Berkah

## Alur

- Buka Head Office › Finance › Seblak Berkah. Bulan berjalan tampil saat dibuka. Daftar bisa disaring menurut nama, Outlet, kelayakan, dan voucher. HRD, Owner, Manager, dan Finance bisa membuka Pengaturan dan mencatat review. Aksi koreksi alpa khusus HRD.
- Pengelola bisa memilih bulan berikutnya untuk membuat salinan sekali. Nominal, Jumat, aplikasi, dan saklar Outlet bisa disunting. Pilihan aplikasi menentukan e-wallet. Bonus checkpoint membutuhkan Dapat Seblak Berkah.
- Pemilih bulan lalu membuka tab Penerima dan Status outlet. Penerima memuat hasil per voucher, status pembayaran, dan catatan tindakan HRD. Status outlet menampilkan pengaturan terakhir untuk bulan tersebut.

## Aturan dan data

- `packages/domain/src/hrd/seblak-berkah.ts` memuat rumus tanggal, jendela, masa kerja, review, dan kelayakan. Migrasi `20261215005600` menerapkan aturan pada server. Keduanya mempunyai tes.
- Alpa memakai jadwal terbit P49 sesuai Outlet dan tanggal, kejadian P46, serta pengecualian izin M2 dan banding efektif P47. Keluar dinilai pada tanggal voucher. Kejadian di tanggal keluar masih termasuk saat membaca jadwal. CK memakai jadwal terbit. Pengganti Outlet menghitung karyawan yang hadir di luar jadwal dan shift freelance P51 yang sudah disetujui.
- Server mengunci nominal, tanggal dan hasil saat voucher jatuh tempo. Jadwal basis data mencoba setiap jam mulai pukul 00.00 WIB. Perubahan pengaturan menggunakan nomor revisi untuk mencegah tab lain menimpa edit. Koreksi HRD membukukan alasan, tanggal, pelaku dan waktu. Hasil belum dibayar dihitung dari kejadian tersimpan dan syarat kelayakan yang sudah dinilai. Riwayat dan absen sumber hanya baca melalui Seblak Berkah.
- P55 membaca `hrd.berkah_bonus_checkpoint(outlet, bulan)`. P57 membaca `hrd.berkah_siap_bayar` di server. ID hasil tetap sama untuk voucher tersebut. P57 perlu mengunci baris `hrd.berkah_hasil`, memeriksa ulang syarat bayar, lalu mencatat `dibayar_pada` dalam transaksi pembayaran. Tujuan dipilih dari kolom e-wallet terkait di data privat. Layar hanya menerima nama e-wallet dan kelengkapan tujuan. Pelaksanaan transfer dan Wallet ada di P57.

## Keputusan Owner 12 Des

2. HRD, Owner, Manager, dan Finance dapat mencatat review Sudah atau Belum pada voucher bulan berjalan yang sudah dibayar. Catatan server menyimpan perubahan, waktu, dan akun pencatat. Review Belum memblokir voucher berikutnya.
3. Kandidat dengan alpa berstatus Perlu dicek ditahan sampai HRD mengonfirmasi atau membatalkan kejadian dengan alasan. Hanya shift freelance yang sudah disetujui dihitung sebagai pengganti.
4. Keempat peran dapat menyiapkan salinan dan mengubah pengaturan. Migrasi `20261215005601` membuka akses lewat fungsi server. Tabel pengaturan dan audit memakai RLS privat. Keputusan nomor 70 tetap berlaku untuk pembatalan alpa oleh HRD.

## Keputusan Jumat ke-5 masih ditunggu

Sheet menerima Jumat ke-5 dan rumusnya dapat bergeser ke bulan berikutnya. Kontrol dan validasi P56 saat ini mencakup Jumat ke-1 sampai ke-4.

## Acuan layar

- Daftar meniru Freelance untuk tabel bersama, status, filter, dan ikon aksi.
- Pengaturan meniru Pengaturan gaji untuk bilah Simpan dan konfirmasi Buang perubahan, serta pola saklar Pengaturan jadwal dan pilihan bersegmen dari dialog pola Jadwal.
- Riwayat memakai tab garis bawah dan filter di atas tab seperti Pengaturan gaji. Dialog koreksi mengikuti dialog keputusan Freelance.
- Bukti 360 px dan 1280 px ada di `qa-screenshot/p56/`.

## Uji Owner di HP

1. Masuk sebagai HRD, buka Finance › Seblak Berkah, lalu pilih Pengaturan. Pada Outlet fiktif, matikan Dapat Seblak Berkah. Cek Bonus checkpoint ikut mati dan terkunci. Geser tabel untuk melihat Aplikasi dan E-wallet.
2. Pilih bulan depan. Cek asal salinan, ubah nominal, tekan Simpan, lalu buka kembali bulan itu untuk melihat hasilnya.
3. Pilih bulan lalu. Periksa tab Penerima serta Status outlet. Saklar dan riwayat hanya bisa dibaca.
4. Kembali ke bulan berjalan. Pada alpa fiktif, buka aksi baris, cek tanggal dan voucher terdampak, isi alasan, lalu batalkan. Cek kelayakan dari hasil terbaru.

## Sisa untuk PM

- Konfirmasi aturan Jumat ke-5. Uji perangkat Owner, data historis, jadwal pemeriksaan P48 setelah digabung, dan integrasi pembayaran P57 mengikuti kesiapan paket masing-masing.
