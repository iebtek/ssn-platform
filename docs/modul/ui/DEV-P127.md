# DEV P127 · Revisi UI dan HRD

## BUG-71 · Bantuan sambungan Wallet

Pembayaran karyawan mengikuti Pembayaran Supplier dan menggunakan `BantuanSambunganWallet` untuk Owner. Pengaturan Wallet memakai banner bersama dengan langkah bantuan di tab Sambungan. Ketiga pemakai ditelusuri. Tautan teks lama pada banner sudah tidak memiliki pemakai.

## BUG-72 · Jam kerja hari ini

Kartu Jam kerja memakai pola kepala dan kartu tanpa tab dari `KartuRingkasHariIni` dan memakai opsi tata letak yang menempatkan aksi di samping seluruh isi. Opsi dipakai pada Beranda Crew dan Absen melalui komponen Absen yang sama. Pemakai dengan susunan bawaan ialah Jatuh tempo Pembayaran Supplier, Laporan Pembayaran, progres onboarding Crew dan HO, pemeriksaan Faktur Pembelian, Log Produksi, Purchase Order, Stok Opname, Checkpoint, Laporan Checkpoint, Analisa Jadwal, Maintenance dan Tugas Maintenance.
