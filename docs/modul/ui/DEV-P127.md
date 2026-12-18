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
