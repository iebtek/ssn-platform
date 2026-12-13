# DEV P58 · Payslip dan Kirim ke WA

## Penerbitan

- Edge P57 meneruskan rincian dari rekap P54 ke jalur TF 2. Database menjalankan transaksi P57 dan menyimpan satu salinan slip dalam transaksi yang sama. P57 tetap menentukan tagihan, versi sumber, bukti, pokok, biaya admin, dan antrean Wallet.
- Slip awal terbit begitu TF 2 dibayar. Tanggal TF 1 hanya tampil jika sudah tercatat. Jam terbit berasal dari database. Percobaan ulang mengambil pembayaran yang tersimpan. Pembatalan TF 2 mempertahankan semua versi slip.
- P54 memakai rumus P53 untuk hitung ulang. Saat angka berubah, database memeriksa versi sumber di bawah kunci periode sebelum menyimpan versi berikutnya. Simpan P55 menyegarkan hasil lalu meminta pemeriksaan itu. Pemeriksaan yang sama berjalan ketika Rincian gaji dimuat dan sebelum periode ditutup. Periode tertutup tetap membaca arsip P54.
- Pekerja berkala memeriksa periode terbuka setiap lima menit agar perubahan dari jalur lain ikut terbaca. Ia memakai konfigurasi Vault dan otorisasi penjadwal yang sudah dipakai P54. Pastikan konfigurasi P54 dan Edge terbaru aktif sebelum uji penjadwal di Staging.
- RLS, yaitu aturan akses baris database, memeriksa akun tertaut. Crew, SPV dan Wakil SPV mendapat versi terbarunya sendiri. Finance membaca versi terbaru melalui Rincian gaji. HRD, Manager dan Owner dapat memilih versi terdahulu di kartu Payslip. Fungsi baca memakai peran database khusus yang hanya diberi akses baca slip.
- Setiap versi baru memanggil pemberitahuan aplikasi untuk akun pemilik slip. Tautannya membuka bulan terkait di Payslip saya.

## Tampilan dan WA

- Rincian dan Payslip saya memakai FormatPayslip P54. PDF membuat salinan tampilan yang sama dengan pencetak A4 CK. Payslip saya memakai judul, tabel, status, aksi ikon dan pagination dari pola Riwayat absen/Supplier.
- Aksi Gaji TF 2 memakai menu P57 dan ikon WA dari CK. Server memeriksa ulang status bayar dan keberadaan nomor saat popup dibuka. Dialog tanpa lampiran mengikuti dialog PO dan muncul dari bawah pada HP.
- Templat awal disimpan di pengaturan database. Isian dinamisnya adalah nama panggilan, periode, dan tautan Payslip saya. Finance dapat menyunting pesan di popup untuk penerima itu. WhatsApp dibuka dengan isian siap diperiksa oleh Finance.
- Perbaikan peninjauan memakai migrasi 20261220005806 hingga 20261220005808. Akun harus masih punya peran aktif untuk membaca slip sendiri. WA hanya tersedia jika slip sudah terbit. Perubahan tanggal resmi TF 2 menerbitkan versi yang membawa tanggal terbaru dan mempertahankan isi slip sebelumnya, termasuk setelah periode ditutup.
- Catatan K12 diperbarui sesuai keputusan 72 A dan persetujuan Orchestrator. Migrasi P58 memakai nomor 20261220005800 hingga 20261220005805, di atas 20261220005712 yang ditemukan di main dan semua kepala cabang Codex di GitHub saat penamaan.

## Cara uji Owner di HP

1. Masuk sebagai Finance. Buka Transfer karyawan › Gaji TF 2 dan catat pembayaran untuk karyawan uji. Gunakan Wallet tiruan.
2. Buka Rincian gaji dan ketuk Unduh PDF. Lihat kop, nominal, tanggal transfer, dan jam terbit. Ulangi dengan TF 1 belum dibayar dan periksa baris tanggal TF 1.
3. Ketuk menu ⋯ › Kirim ke WA di baris TF 2. Ubah pesan dan buka WhatsApp. Periksa isian tujuan, pesan, dan tautan.
4. Masuk sebagai karyawan uji. Buka lonceng atau Data diri › Payslip saya. Buka dan unduh slip. Coba akun karyawan lain satu Outlet untuk mengecek akses.
5. Pada periode yang masih terbuka, simpan perubahan nominal P55. Periksa pesan lonceng baru, versi terbaru di Payslip saya, dan pilihan versi lama di Rincian gaji HRD.

## Sisa untuk Orchestrator

- Pasang migrasi dan Edge periode-gaji serta wallet-kirim melalui jalur Staging. Cocokkan pekerja revisi dengan konfigurasi penjadwal P54 dan uji pengiriman WA/unduhan di HP asli.
- Penerbitan awal mengikuti transaksi TF 2 yang berjalan melalui jalur P58. Rekonstruksi isi slip untuk pembayaran lama memerlukan salinan data historis yang dapat diverifikasi.
