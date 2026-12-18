# DEV P127 · Revisi UI dan HRD

## BUG-71 · Bantuan sambungan Wallet

Pembayaran karyawan mengikuti Pembayaran Supplier dan menggunakan `BantuanSambunganWallet` untuk Owner. Pengaturan Wallet memakai banner bersama dengan langkah bantuan di tab Sambungan. Ketiga pemakai ditelusuri. Tautan teks lama pada banner sudah tidak memiliki pemakai.

## BUG-72 · Jam kerja hari ini

Kartu Jam kerja memakai pola kepala dan kartu tanpa tab dari `KartuRingkasHariIni` dan memakai opsi tata letak yang menempatkan aksi di samping seluruh isi. Opsi dipakai pada Beranda Crew dan Absen melalui komponen Absen yang sama. Pemakai dengan susunan bawaan ialah Jatuh tempo Pembayaran Supplier, Laporan Pembayaran, progres onboarding Crew dan HO, pemeriksaan Faktur Pembelian, Log Produksi, Purchase Order, Stok Opname, Checkpoint, Laporan Checkpoint, Analisa Jadwal, Maintenance dan Tugas Maintenance.

## BUG-76 · Batas tanggal Kompensasi

PilihTanggal dan kalender bersama menerima batas atas opsional. Form Kompensasi memakai hari_ini dari server. P122 mengatur akses pengajuan untuk karyawan aktif tertaut, termasuk Owner. Validasi server tetap berlaku.

### Inventaris pemakai PilihTanggal

- `apps/web/app/central-kitchen/_bersama/dokumen.tsx`
- `apps/web/app/central-kitchen/_bersama/pilih-tanggal.tsx`
- `apps/web/app/central-kitchen/faktur-pembelian/pengambilan.tsx`
- `apps/web/app/central-kitchen/log-produksi/form-log.tsx`
- `apps/web/app/central-kitchen/penjualan-ke-outlet/page.tsx`
- `apps/web/app/central-kitchen/purchase-order/isian-pembelian.tsx`
- `apps/web/app/central-kitchen/rencana-produksi/form-rencana.tsx`
- `apps/web/app/central-kitchen/stok-opname/isian-stok.tsx`
- `apps/web/app/head-office/atur-rute/layar.tsx`
- `apps/web/app/head-office/broadcast/page.tsx`
- `apps/web/app/head-office/data-karyawan/isian.tsx`
- `apps/web/app/head-office/freelance/page.tsx`
- `apps/web/app/head-office/jadwal/page.tsx`
- `apps/web/app/head-office/maintenance/detail.tsx`
- `apps/web/app/head-office/pembayaran-supplier/dialog-bayar.tsx`
- `apps/web/app/head-office/pengaturan-jadwal/jam-kerja.tsx`
- `apps/web/app/head-office/pengaturan-jadwal/tanggal-merah.tsx`
- `apps/web/app/head-office/transfer-karyawan/dialog-unggah.tsx`
- `apps/web/app/outlet/pengajuan-saya/formulir.tsx`

## BUG-73 · Absen freelance di Outlet

Pakai contoh tabel Supplier, Stepper Absenkan teman, KembaliInduk dan AksiBaris. Pola navigasi lebar dan pasangan kartu mengikuti persetujuan konsep A. Gaya teks aksi laptop aktif hanya di daftar Freelance. Pendaftaran nama ganda menerjemahkan galat server ke galat isian dan membuka daftar dengan nama terisi. Deduplikasi nomor, selfie dan antrean tetap melalui alur yang sama. Penjaga rute, peran dan fungsi yang memberi izin tidak diubah, sesuai jawaban PM.

## BUG-74 · Data yang dikirim saat mencari freelance

Migrasi `20261222000002_p127_batasi_data_absen_freelance.sql` melanjutkan `20261222000001`. Pencarian Outlet dipanggil dari `outlet/freelance/data.ts` dan tipe turunan aplikasi sekarang hanya memuat data registrasi dan aksi. Definisi RPC generik di paket DB tetap memakai JSON. Pencarian menjaga penjaga akses yang sama. Crew mendapat tujuh kunci. Owner tetap punya data lengkap sesuai keputusan PM. Head Office memakai fungsi terpisah `hrd_baca_shift_freelance` melalui `head-office/freelance/data.ts`. Respons hasil pencatatan milik pelaku sendiri tetap dipakai untuk layar Freelance tercatat. Tidak ada perubahan RLS.

## BUG-75 · Kartu pilihan dan segmen

Perizinan baru menguji tiga kartu. Banding mempertahankan dua jenis sesuai keputusan PM dan menampilkan pilihan yang sah untuk tanggal itu. Kartu terkunci tetap terbaca. Segmen kecil memakai rel dan centang dari komponen bersama. Bentuk ini dipakai pada Absen pulang cepat, Berlaku untuk Dokumen, Pengambilan Faktur Pembelian, Termin Supplier, Alasan Ambil barang, dialog pola Jadwal, Laporan Checkpoint (Koreksi dan Barang lengkap), Pelaksana Maintenance, Voucher Seblak Berkah, Jenis Tunjangan, serta Alasan Perizinan.
