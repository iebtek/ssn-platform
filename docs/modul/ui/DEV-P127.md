# DEV P127 · Revisi UI dan HRD

## BUG-71 · Bantuan sambungan Wallet

Pembayaran karyawan mengikuti Pembayaran Supplier dan menggunakan `BantuanSambunganWallet` untuk Owner. Pengaturan Wallet memakai banner bersama dengan langkah bantuan di tab Sambungan. Ketiga pemakai ditelusuri. Tautan teks lama pada banner sudah tidak memiliki pemakai.

## BUG-72 · Jam kerja hari ini

Kartu Jam kerja memakai pola kepala dan kartu tanpa tab dari `KartuRingkasHariIni` dan memakai opsi tata letak yang menempatkan aksi di samping seluruh isi. Opsi dipakai pada Beranda Crew dan Absen melalui komponen Absen yang sama. Pemakai dengan susunan bawaan ialah Jatuh tempo Pembayaran Supplier, Laporan Pembayaran, progres onboarding Crew dan HO, pemeriksaan Faktur Pembelian, Log Produksi, Purchase Order, Stok Opname, Checkpoint, Laporan Checkpoint, Analisa Jadwal, Maintenance dan Tugas Maintenance.

## BUG-76 · Batas tanggal Kompensasi

PilihTanggal dan kalender bersama menerima batas atas opsional. Form Kompensasi memakai hari_ini dari server. P122 mengatur akses pengajuan untuk karyawan aktif tertaut, termasuk Owner. PM menangani sinkronisasi PRD M2 yang masih mencatat aturan akses lama. Validasi server tetap berlaku.

### Inventaris pemakai PilihTanggal

Inventaris berdasarkan langsung pada cabang dasar. Ukuran yang diperiksa ialah berkas pemakai dan kemunculan JSX. Kompensasi sendiri menggunakan prop batas atas.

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

## BUG-70 · Tutup popup dan fokus

Pola kepala, isi bergulir, dan kaki Sudah diambil mengikuti dialog keputusan Pengajuan. Radix dan pemakai Base UI berbagi ukuran X. AlertDialog menjaga fokus ke pilihan aman. Detail Pengajuan saya adalah contoh hanya-lihat. X, Escape dan Batal memakai jalur penutupan yang sudah ada. Pengajuan saya membawa tombol baris pemicu secara eksplisit agar fokus kembali juga setelah ketukan WebKit. Dialog yang memproses penyimpanan tetap menutup setelah aksi selesai.

### Revisi tinjauan PM

Konfirmasi Putuskan Wallet, simpan atau selesaikan Log Produksi, dan Batalkan rencana di Riwayat Jadwal memakai `showCloseButton={!sibuk}` mengikuti penjaga penutupan masing-masing. Dialog Void dan Hapus sudah memakai kondisi yang sama. Konfirmasi PO, Stok Opname, dan Penjualan ke Outlet tetap memakai X ketika dialog dapat dibatalkan. Tes Wallet menahan respons Putuskan dan memeriksa X hilang saat Batal sudah nonaktif.

### Inventaris popup

| Pemakai | Jenis dan kontrol |
|---|---|
| `apps/web/app/_finance/dialog-bukti.tsx:33` | Hanya-lihat. Bukti pembayaran. X dengan label Tutup bukti. |
| `apps/web/app/_finance/dialog-tindakan-wallet.tsx:82` | Formulir atau keputusan. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/_finance/laporan-pembayaran.tsx:63` | Popover. Escape dan pemicu tetap menjadi kontrol penutupan. |
| `apps/web/app/_finance/pengaturan-wallet.tsx:121` | Konfirmasi. X, pilihan aman, dan Escape. X disembunyikan saat proses berjalan. |
| `apps/web/app/_finance/status-wallet.tsx:41` | Popover. Escape dan pemicu tetap menjadi kontrol penutupan. |
| `apps/web/app/_hrd/absensi/kamera.tsx:87` | Kamera. Kontrol Tutup kamera milik layar penuh. |
| `apps/web/app/_hrd/absensi/teman.tsx:93` | Formulir atau keputusan. Konfirmasi pengumuman. X, aksi kaki, dan Escape. |
| `apps/web/app/_hrd/hasil-sinkron-dokumen.tsx:21` | Hanya-lihat atau pemilih. Hasil sinkron. X dan Escape. Tahan X selama proses. |
| `apps/web/app/_hrd/lonceng-pengumuman.tsx:112` | Popover. Escape dan pemicu tetap menjadi kontrol penutupan. |
| `apps/web/app/_hrd/pengingat.tsx:31` | Hanya-lihat atau pemilih. X dan Escape. |
| `apps/web/app/_hrd/pratinjau-foto.tsx:40` | Hanya-lihat atau pemilih. X dan Escape. |
| `apps/web/app/central-kitchen/_bersama/atur-kategori.tsx:130` | Formulir atau keputusan. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/central-kitchen/_bersama/dialog-jadwal-opname.tsx:74` | Formulir atau keputusan. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/central-kitchen/_bersama/dialog-kirim-wa.tsx:89` | Formulir atau keputusan. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/central-kitchen/_bersama/dialog-konfirmasi.tsx:20` | Konfirmasi. X, pilihan aman, dan Escape. |
| `apps/web/app/central-kitchen/_bersama/dialog-konfirmasi.tsx:56` | Konfirmasi. X, pilihan aman, dan Escape. |
| `apps/web/app/central-kitchen/_bersama/dialog-konfirmasi.tsx:79` | Konfirmasi. X, pilihan aman, dan Escape. Tahan X selama proses. |
| `apps/web/app/central-kitchen/_bersama/dialog-konfirmasi.tsx:110` | Konfirmasi. X, pilihan aman, dan Escape. Tahan X selama proses. |
| `apps/web/app/central-kitchen/_bersama/isian.tsx:52` | Popover. Escape dan pemicu tetap menjadi kontrol penutupan. |
| `apps/web/app/central-kitchen/_bersama/pilih-bulan.tsx:43` | Popover. Escape dan pemicu tetap menjadi kontrol penutupan. |
| `apps/web/app/central-kitchen/_bersama/pilih-jam.tsx:53` | Popover. Escape dan pemicu tetap menjadi kontrol penutupan. |
| `apps/web/app/central-kitchen/_bersama/rentang-tanggal.tsx:168` | Pemilih tanggal. Dialog HP memakai X. Popover laptop ditutup dengan Escape. |
| `apps/web/app/central-kitchen/_bersama/rentang-tanggal.tsx:176` | Popover. Escape dan pemicu tetap menjadi kontrol penutupan. |
| `apps/web/app/central-kitchen/acuan-produksi/form.tsx:168` | Formulir atau keputusan. X, aksi kaki, dan Escape. |
| `apps/web/app/central-kitchen/acuan-produksi/impor.tsx:79` | Formulir atau keputusan. Import resep. X, aksi kaki, dan Escape. |
| `apps/web/app/central-kitchen/acuan-produksi/page.tsx:325` | Formulir atau keputusan. Aktifkan resep. X, aksi kaki, dan Escape. |
| `apps/web/app/central-kitchen/bahan-baku/impor.tsx:158` | Hanya-lihat atau pemilih. Import data awal. X dan Escape. |
| `apps/web/app/central-kitchen/faktur-pembelian/foto-nota.tsx:74` | Hanya-lihat atau pemilih. X dan Escape. |
| `apps/web/app/central-kitchen/faktur-pembelian/pengambilan.tsx:334` | Hanya-lihat atau pemilih. X dan Escape. |
| `apps/web/app/central-kitchen/inventori-stok/kolom.tsx:45` | Popover. Escape dan pemicu tetap menjadi kontrol penutupan. |
| `apps/web/app/central-kitchen/log-produksi/form-log.tsx:651` | Konfirmasi. X, pilihan aman, dan Escape. X disembunyikan saat proses berjalan. |
| `apps/web/app/central-kitchen/penjualan-ke-outlet/page.tsx:72` | Formulir atau keputusan. Atur Barang. X, aksi kaki, dan Escape. |
| `apps/web/app/central-kitchen/penjualan-ke-outlet/page.tsx:477` | Konfirmasi. X, pilihan aman, dan Escape. |
| `apps/web/app/central-kitchen/purchase-order/isian-pembelian.tsx:726` | Formulir atau keputusan. X, aksi kaki, dan Escape. |
| `apps/web/app/central-kitchen/purchase-order/isian-pembelian.tsx:857` | Konfirmasi. X, pilihan aman, dan Escape. |
| `apps/web/app/central-kitchen/rencana-produksi/atur-pilihan.tsx:31` | Formulir atau keputusan. X, aksi kaki, dan Escape. |
| `apps/web/app/central-kitchen/stok-opname/isian-stok.tsx:359` | Formulir atau keputusan. Atur Barang. X, aksi kaki, dan Escape. |
| `apps/web/app/central-kitchen/stok-opname/konfirmasi-stok.tsx:41` | Konfirmasi. X, pilihan aman, dan Escape. |
| `apps/web/app/central-kitchen/stok-terbuang/foto.tsx:70` | Hanya-lihat atau pemilih. X dan Escape. |
| `apps/web/app/central-kitchen/supplier/metode.tsx:126` | Formulir atau keputusan. X, aksi kaki, dan Escape. |
| `apps/web/app/central-kitchen/supplier/metode.tsx:149` | Hanya-lihat atau pemilih. Foto QRIS. X dan Escape. |
| `apps/web/app/gaya/b/_ui/command.tsx:50` | Pencarian perintah. X pada pencarian menu, dengan fokus awal di isian. |
| `apps/web/app/gaya/b/_ui/faceted.tsx:344` | Popover. Escape dan pemicu tetap menjadi kontrol penutupan. |
| `apps/web/app/gaya/invoice.tsx:279` | Konfirmasi. X, pilihan aman, dan Escape. |
| `apps/web/app/gaya/stock-table.tsx:304` | Konfirmasi. X, pilihan aman, dan Escape. |
| `apps/web/app/head-office/ambil-barang/layar.tsx:58` | Popover. Escape dan pemicu tetap menjadi kontrol penutupan. |
| `apps/web/app/head-office/ambil-barang/layar.tsx:121` | Formulir atau keputusan. Lokasi tidak terbaca. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/head-office/ambil-barang/layar.tsx:136` | Formulir atau keputusan. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/head-office/atur-rute/layar.tsx:76` | Formulir atau keputusan. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/head-office/checkpoint/detail.tsx:44` | Hanya-lihat atau pemilih. X dan Escape. |
| `apps/web/app/head-office/checkpoint/layar.tsx:432` | Formulir atau keputusan. Ubah keterangan CheckPoint. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/head-office/checkpoint/layar.tsx:521` | Formulir atau keputusan. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/head-office/data-karyawan/detail.tsx:266` | Formulir atau keputusan. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/head-office/data-karyawan/langkah-onboarding.tsx:97` | Formulir atau keputusan. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/head-office/data-karyawan/langkah-onboarding.tsx:127` | Hanya-lihat atau pemilih. Salinan SPK. X dan Escape. |
| `apps/web/app/head-office/data-karyawan/persetujuan.tsx:89` | Formulir atau keputusan. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/head-office/data-karyawan/ringkasan-onboarding.tsx:98` | Formulir atau keputusan. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/head-office/dokumen/kategori.tsx:40` | Hanya-lihat atau pemilih. X dan Escape. |
| `apps/web/app/head-office/dokumen/kategori.tsx:113` | Formulir atau keputusan. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/head-office/dokumen/kategori.tsx:131` | Formulir atau keputusan. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/head-office/dokumen/page.tsx:37` | Formulir atau keputusan. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/head-office/dokumen/page.tsx:102` | Hanya-lihat atau pemilih. X dan Escape. |
| `apps/web/app/head-office/freelance/page.tsx:82` | Formulir atau keputusan. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/head-office/freelance/page.tsx:111` | Formulir atau keputusan. Isi jam pulang manual. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/head-office/jadwal/dialog-pola.tsx:29` | Formulir atau keputusan. Pakai pola contoh. X, aksi kaki, dan Escape. |
| `apps/web/app/head-office/jadwal/riwayat.tsx:182` | Hanya-lihat atau pemilih. X dan Escape. |
| `apps/web/app/head-office/jadwal/riwayat.tsx:195` | Konfirmasi. X, pilihan aman, dan Escape. X disembunyikan saat proses berjalan. |
| `apps/web/app/head-office/jadwal/tabel-pola.tsx:44` | Popover. Escape dan pemicu tetap menjadi kontrol penutupan. |
| `apps/web/app/head-office/jadwal/tambah-orang.tsx:44` | Formulir atau keputusan. X, aksi kaki, dan Escape. |
| `apps/web/app/head-office/laporan-checkpoint/dialog.tsx:28` | Komponen popup. X, fokus awal, dan fokus kembali melalui komponen. Tahan X selama proses. |
| `apps/web/app/head-office/laporan-checkpoint/dialog.tsx:99` | Komponen popup. X, fokus awal, dan fokus kembali melalui komponen. Tahan X selama proses. |
| `apps/web/app/head-office/maintenance/page.tsx:126` | Formulir atau keputusan. X, aksi kaki, dan Escape. |
| `apps/web/app/head-office/maintenance/tampilan.tsx:100` | Hanya-lihat atau pemilih. X dan Escape. |
| `apps/web/app/head-office/pembayaran-supplier/dialog-bayar.tsx:123` | Formulir atau keputusan. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/head-office/pengaturan-jadwal/jam-kerja.tsx:87` | Formulir atau keputusan. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/head-office/pengaturan-jadwal/konfirmasi-impor.tsx:56` | Formulir atau keputusan. Konfirmasi impor omzet Majoo. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/head-office/pengaturan-jadwal/omzet.tsx:171` | Formulir atau keputusan. Sebelum pilih berkas Majoo. X, aksi kaki, dan Escape. |
| `apps/web/app/head-office/pengaturan-jadwal/tanggal-merah.tsx:96` | Formulir atau keputusan. Tambah tanggal merah. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/head-office/pengguna/kelola.tsx:102` | Formulir atau keputusan. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/head-office/periksa-foto/dialog-alasan.tsx:21` | Formulir atau keputusan. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/head-office/periksa-foto/dialog-foto.tsx:48` | Formulir atau keputusan. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/head-office/periode-gaji/tutup.tsx:65` | Formulir atau keputusan. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/head-office/rekap-absen/rincian/layar.tsx:28` | Hanya-lihat atau pemilih. Jejak keputusan. X dan Escape. |
| `apps/web/app/head-office/seblak-berkah/koreksi.tsx:52` | Formulir atau keputusan. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/head-office/seblak-berkah/koreksi.tsx:100` | Formulir atau keputusan. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/head-office/transfer-karyawan/dialog-unggah.tsx:107` | Formulir atau keputusan. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/head-office/tunjangan-penyesuaian/bagi.tsx:83` | Formulir atau keputusan. Bagi per Outlet. X, aksi kaki, dan Escape. |
| `apps/web/app/head-office/tunjangan-penyesuaian/isian.tsx:34` | Popover. Escape dan pemicu tetap menjadi kontrol penutupan. |
| `apps/web/app/outlet/lapor-kerusakan/page.tsx:146` | Formulir atau keputusan. X, aksi kaki, dan Escape. Tahan X selama proses. |
| `apps/web/app/outlet/pengajuan-saya/bersama.tsx:50` | Hanya-lihat atau pemilih. X dan Escape. |
| `packages/ui/src/components/command.tsx:47` | Pencarian perintah. X pada pencarian menu, dengan fokus awal di isian. |
| `packages/ui/src/components/sidebar.tsx:194` | Lembar navigasi HP. X 36 px berlabel Tutup menu dan Escape. |

## Tindak lanjut CI 50263016804

Tes lama diperbarui untuk memeriksa ikon bantuan Wallet, pilihan awal Freelance, dan X pada konfirmasi Hapus. Layar pilihan Freelance kembali menonaktifkan pendaftaran sampai daftar berhasil dimuat dan menampilkan galat bila pencarian ditolak. Penjaga rute dan izin server tetap mengikuti keputusan PM.

## Sisa untuk PM

Tinjau bukti QA, jalankan CI pada SHA akhir, dan lanjutkan peninjauan kedua aplikasi dan database sesuai urutan integrasi Staging.
