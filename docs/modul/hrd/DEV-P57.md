# DEV P57 · Transfer karyawan

## Lima tab Finance

- Gaji TF 1 dan TF 2 membaca Periode gaji P54. Saat menyimpan, server menghitung ulang lewat Edge P54 dan memeriksa versi sumber di dalam transaksi. Status dan nominal transaksi masuk ke kontrak Rekap P54. TF 1 dikunci pada pembayaran pertama. Tutup periode tetap mengikuti P54. Bawaan menu gaji membuka bulan upah terakhir dan tautan P54 membawa bulan serta tahapnya.
- Freelance memakai satu tagihan per shift P51 sesuai keputusan Owner 13 Des. Nominal dan Outlet diambil dari shift disetujui. Seblak Berkah memakai satu tagihan per hasil voucher P56. Persetujuan voucher diperiksa ulang saat baris sumber dikunci. P51 dan P56 membaca tanggal bayar dari data yang sama ketika transfer dicatat atau dibatalkan.
- Kompensasi pindah ke tab kelima. Tautan lama mengalihkan ke tab tersebut. Pembayaran, riwayat pengajuan, dan pembatalan tetap memakai P44. Finance dan Owner dapat unggah atau ganti bukti sesuai keputusan Owner. Bukti lama dan baru tetap ada di penyimpanan M2 sehingga tautan dari Pengajuan saya masih memakai bucket yang sama. Kompensasi disajikan per pengajuan resmi, termasuk tunggakan dari bulan sebelumnya.
- Daftar memakai TabelCK seperti Supplier dan tab Atur rute. Bilah filter memakai pola Seblak Berkah. Dialog bukti dan pemulihan memakai komponen P44. Nama dan keterangan ditumpuk di kolom beku. Pengaturan Wallet hanya tampil untuk Owner sesuai akses P44.

## Penyimpanan dan Wallet

- Migrasi `20261220005700`–`20261220005706` memasang penyimpanan transaksi, bukti dan audit, lalu memakai antrean P44. Peran dan nominal diperiksa di server. Daftar hanya membaca empat digit akhir. Salin rekening membuka nilai melalui pemeriksaan akses Finance atau Owner dan mencatat audit.
- Satu nomor pembayaran unik dipakai untuk mencocokkan catatan utama dan biaya admin. Nominal lama dan admin pengganti tidak dikirim bersamaan. Saat ganti tanggal atau jumlah, catatan terkait dihapus dahulu. Pembayaran ulang dapat disimpan segera. Wallet menunggu penghapusan percobaan sebelumnya, termasuk pada pembayaran Kompensasi dengan bukti P57.
- Server menyimpan hari TF, bukti dan biaya admin. Bukti memakai foto terkompresi atau PDF maksimal 4 MB. P57 mencatat pelaku dan waktu pada perubahan bukti. Tampilan secara berkala menyegarkan status yang sedang diproses dan memakai banner putus sambungan P44.

## Sisa untuk PM

- Sebelum uji Staging, pastikan migrasi dan Edge `wallet-kirim` yang baru sudah dipasang melalui jalur resmi. Uji memakai Wallet tiruan. Sesi `fin.wallet_tes_staging` tetap membatasi satu pembayaran dan akun Kasir. Untuk gaji contoh, operator Staging dapat menunjuk satu ID transfer lewat `transfer_karyawan_tes`, dengan `pembayaran_tes` kosong dan akun Outlet contoh masih dipetakan ke Kasir. Gunakan label Wallet sesuai jenis seperti Gaji TF 1, Gaji TF 2, Freelance, dan Seblak Berkah.
- Tipe RPC P57 disalin dari hasil generator lokal. Perbedaan tipe paket lain dari cadangan Supabase lokal tidak dibawa ke cabang.
- Data gaji dari Sheet asli, Wallet nyata, login Google sungguhan, perangkat Owner, dan alur penuh Edge gaji di Staging masih menunggu verifikasi.

## Tindak lanjut CI 49046929788

- Migrasi `20261220005707` membedakan panggilan Kompensasi lama dari form P57 lewat Tanggal TF. Pemanggil lama tetap Finance dan mendapat galat saat mencoba membayar kedua kali. Form P57 menerima Finance atau Owner dan mengakui percobaan ulang dengan bukti yang sama sebagai transaksi yang sudah tersimpan.
- Tes area, menu Head Office, dan reset filter sekarang memeriksa menu Transfer karyawan, pengalihan Kompensasi ke tab kelima, dan filter pada sumber data P57.

## Tindak lanjut tinjauan setelah CI 49050510617

- `20261220005709` mempertahankan status Hapus manual di Wallet ketika bukti Kompensasi diganti lalu transfer dibatalkan. Pengiriman ulang melihat semua catatan yang dibatalkan untuk ID pengajuan tersebut. Satu catatan lama yang belum selesai menahan klaim baru, termasuk melalui M2 lama. Antrean Supplier mengikuti aturan sebelumnya.
- `20261220005710` membandingkan tagihan, pelaku, nominal, tanggal, biaya admin, berkas dan versi bukti pada percobaan ulang sesuai operasinya. Edge gaji memeriksa pembayaran tersimpan sebelum menghitung ulang P54. Konflik menampilkan tanggal TF dan biaya admin yang tersimpan, lalu membuka form Ganti bukti dengan data terbaru.
- Tab Kompensasi memakai DetailPengajuan dari Pengajuan saya. Server M2 membaca satu pengajuan sesuai akses Finance, Owner, atau Manager dan tetap menentukan lampiran yang boleh diterima tiap peran.

## Revisi setelah CI 49056163643

- Migrasi `20261220005711` menambah pencarian transaksi Kompensasi aktif berdasarkan ID pengajuan. Tombol **Buka Ganti bukti** memakainya setelah konflik meski bulan pilihan berbeda dari bulan pengajuan dan tanggal TF. Akses dan penyamaran rekening/bukti memakai pemeriksaan yang sama dengan tab Kompensasi.
- Migrasi `20261220005712` menjeda tenggat kiriman pengganti selama catatan Kompensasi lama masih perlu dihapus. Setelah penghapusan terakhir pasti, pekerja langsung dapat mengirim dan tenggat 24 jam mulai dihitung. Kiriman pengganti yang sudah kedaluwarsa sebelum klaim pertama dapat kembali menunggu bila riwayatnya masih menahan. Tenggat penghapusan lama dan aturan Supplier tetap mengikuti P44.
- Edge mengecek kembali pembayaran gaji ketika permintaan tanda sumber atau rekap gagal, atau tagihan di rekap sudah tidak bisa dibayar. Pemeriksaan ulang punya waktu 5 detik sendiri bila rekap sempat habis waktu. Jika rekap masih memberikan nominal, RPC simpan memeriksa pembayaran yang sudah ada di dalam transaksi sebelum memvalidasi sumber. Ulang identik memakai ID resmi. Isian berbeda menampilkan konflik dengan tanggal TF dan biaya admin yang tersimpan.

## Uji Owner di HP

1. Sebagai Finance, buka **Transfer karyawan → Gaji TF 1**. Pilih periode contoh dan ketuk **⋯ → Unggah bukti**. Masukkan bukti contoh dan biaya admin Rp2.500 lalu simpan. Cek **Sudah dibayar**, dua catatan di Wallet tiruan, dan status di Rekap gaji.
2. Buka **Ganti bukti**, masukkan bukti contoh lain dan ubah biaya admin. Periksa catatan biaya baru setelah penghapusan catatan awal selesai.
3. Sebagai Owner, pilih **Batalkan transfer** dan isi alasan. Periksa **Belum dibayar** dan dua catatan terhapus dari Wallet tiruan. Geser tabel di HP untuk memeriksa kolom lain. Coba juga tab Freelance, Seblak Berkah dan Kompensasi dengan data contoh.
