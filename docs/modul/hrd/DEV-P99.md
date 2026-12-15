# DEV P99

## 1. Checkpoint

Kepala bagian mengikuti pola judul dan tombol di Penjualan ke Outlet pada bagian Barang. Kartu isian mengikuti Kartu Catatan untuk latar dan jarak, dan tetap memakai Pilihan, Status, BuktiLogistik, serta TombolAksi. Grid memakai dua kolom saat form dan rute sama-sama tampil di laptop. Urutan baca dan urutan HP sama dengan mockup. Tombol luar jadwal hanya tampil di kepala bagian saat tersedia.

Daftar bernomor memakai Rute hari ini yang sudah ada di Catat dan Pantau. Hak peran, GPS, unggah, validasi, pesan, penguncian kirim antrean, dan segarkan berasal dari alur aktif. Ambil barang tetap memakai komponen tabel yang sudah ada.

Tindak lanjut peninjau kedua. Pada tab Catat saat hari tidak punya jadwal maupun catatan rute, mockup `referensi-mockup/p99/checkpoint.html:642` membuat `showRoute` bernilai salah dan mengaktifkan `single` pada `delivery-grid`. Kelas itu menetapkan satu kolom pada baris 264. Saat tombol Catat di luar jadwal membuka form, `showForm` menjadi benar tetapi `showRoute` tetap salah, sehingga grid tetap satu kolom. Kondisi `duaKolom` di `apps/web/app/head-office/checkpoint/layar.tsx:309` menghasilkan susunan yang sama.

## 2. Pemetaan Beranda HRD

Orchestrator memutuskan tiga hal yang dapat dibalik Owner.

1. Rekap gaji tetap memakai ungu untuk temuan yang perlu dicek.
2. Onboarding positif tetap biru pada lencana kartu Karyawan dan abu-abu pada baris tugas. Jumlahnya juga mencakup tugas Crew. Nol memakai hijau dan centang.
3. Outlet tanpa jadwal positif memakai merah pada kartu Jadwal dan baris Belum tersedia. Nol memakai hijau dan centang.

| Kartu atau baris | Keadaan | Warna dan ikon | Berkas dan baris |
|---|---|---|---|
| Absensi hari ini | Lencana tanggal adalah informasi, angka masuk sah adalah capaian | Abu-abu, lingkaran minus | dashboard-hrd/page.tsx:137 |
| Verifikasi | Jumlah antrean gabungan 0 / positif | Hijau, centang / kuning, jam | dashboard-hrd/page.tsx:141 |
| Jadwal | Jumlah outlet tanpa jadwal 0 / positif | Hijau, centang / merah, peringatan | dashboard-hrd/page.tsx:146 |
| Karyawan | Jumlah onboarding berjalan 0 / positif. Angka besar tetap total karyawan aktif. | Hijau, centang / biru, panah melingkar | dashboard-hrd/page.tsx:151 |
| Verifikasi HRD · Periksa foto | 0 / positif | Hijau, centang / kuning, jam | dashboard-hrd/page.tsx:162 |
| Verifikasi HRD · Pengajuan | 0 / positif | Hijau, centang / kuning, jam | dashboard-hrd/page.tsx:166 |
| Verifikasi HRD · Banding | 0 / positif | Hijau, centang / kuning, jam | dashboard-hrd/page.tsx:170 |
| Verifikasi HRD · Freelance | 0 / positif | Hijau, centang / kuning, jam | dashboard-hrd/page.tsx:173 |
| Jadwal dan pengganti · Jadwal kurang | Jumlah kurang positif / 0 dengan acuan / acuan belum tersedia | Merah, peringatan / hijau, centang / abu-abu, lingkaran minus | dashboard-hrd/page.tsx:179 |
| Jadwal dan pengganti · Belum tersedia | Outlet tanpa jadwal 0 / positif | Hijau, centang / merah, peringatan | dashboard-hrd/page.tsx:184 |
| Jadwal dan pengganti · Perubahan terencana | 0 / positif | Hijau, centang / biru, panah melingkar | dashboard-hrd/page.tsx:187 |
| Jadwal dan pengganti · Perlu pengganti | 0 / positif | Hijau, centang / kuning, jam | dashboard-hrd/page.tsx:190 |
| Rekap gaji · temuan per Outlet | 0 / positif, perlu dicek. Data nyata hanya memunculkan baris positif. | Hijau, centang / ungu, peringatan | dashboard-hrd/page.tsx:196 |
| Onboarding · tugas per Outlet | 0 / positif. Data nyata hanya memunculkan baris positif. | Hijau, centang / abu-abu, lingkaran minus | dashboard-hrd/page.tsx:203 |
| Absensi per Outlet | Lengkap / Menunggu / Belum waktunya / Perlu dicek / Belum ada jadwal atau Semua libur | Hijau, centang / kuning, jam / biru, panah melingkar / ungu, peringatan / abu-abu, lingkaran minus | dashboard-hrd/page.tsx:214, domain/src/hrd/beranda.ts:10 |
| Banner celah jadwal | Pemberitahuan jadwal mendatang | Kuning, jam | dashboard-hrd/page.tsx:129 |

Kartu memakai catatan dan gradasi komponen Angka yang aktif. Lencana memakai `Status` yang sudah dipakai bersama. Latar hijau dan kuning, serta warna teks dan ikon, berasal dari token `--success` dan `--warning` beserta pasangan `-foreground` dalam `packages/ui/src/theme.css`. Kondisi sedang memuat tetap tanpa angka dan lencana.

BUG-50/P89 menyatakan Periksa foto kuning. Keputusan P99 mengganti aturan untuk nilai 0. Tes P89 yang memeriksa jumlah 50.000.000 foto tetap mengharapkan kuning. Design hub mencatat aturan yang baru.

## 3. Keadaan kosong

Pada build awal, area lebar di Broadcast, Supplier, dan Payslip saya bergeser 16 px ke kiri ketika tabel digulir di laptop dan HP. Lebar ilustrasi dan teks sudah mengikuti kontainer, tetapi `left-0` menghapus inset kiri saat elemen menempel. `start-4` mempertahankan padding sel 16 px di kedua sisi. Khusus saat ilustrasi ditampilkan, tabel mengisi tinggi area yang tersedia dan kepala mempertahankan tinggi standar. Sel yang menempati sisa tinggi area memusatkan isi secara vertikal. Jalur galat pemuatan, baris isi dan kontrol halaman memakai tata letak yang sama seperti sebelumnya. Payslip saya sudah meneruskan judul dan catatan lewat `TabelCK.kosong`.

### Inventaris

Inventaris ini mencakup `TabelCK` yang memakai judul bawaan, properti `kosong`, pesan pengganti, `DaftarInduk`, serta pemanggilan langsung `IsiTabelKosong`. Nama berkas relatif terhadap `apps/web/app/`. Peran mengikuti menu dan akses yang relevan untuk layar. Hasil per layar ada di QA-P99.

| Layar / bagian | Pemanggil | Peran relevan |
|---|---|---|
| Supplier | central-kitchen/supplier/page.tsx → DaftarInduk | Owner, Manager, Purchasing, Inventory, Finance baca saja |
| Bahan Baku | central-kitchen/bahan-baku/page.tsx → DaftarInduk | Owner, Manager, Inventory, Purchasing, Finance sesuai akses CK |
| Data Pembeli | central-kitchen/data-pembeli/page.tsx → DaftarInduk | Owner, Manager, Inventory, Finance baca saja |
| Harga Produk | central-kitchen/harga-produk/page.tsx | Owner, Manager, Inventory, Finance sesuai akses CK |
| Acuan Produksi | central-kitchen/acuan-produksi/page.tsx | Owner, Manager, Inventory sesuai akses CK |
| Acuan Packing | central-kitchen/acuan-packing/page.tsx | Owner, Manager, Inventory sesuai akses CK |
| Rencana Produksi | central-kitchen/rencana-produksi/page.tsx | Owner, Manager, Inventory |
| Log Produksi | central-kitchen/log-produksi/page.tsx | Owner, Manager, Inventory |
| Penjualan ke Outlet | central-kitchen/penjualan-ke-outlet/page.tsx | Owner, Manager, Inventory, Finance baca saja |
| Contoh komponen CK / Daftar dokumen | central-kitchen/contoh-komponen/page.tsx → _bersama/dokumen.tsx | Pengguna CK sesuai akses contoh |
| Beranda HRD / Absensi hari ini | head-office/dashboard-hrd/page.tsx | Owner, Manager, HRD |
| Broadcast | head-office/broadcast/page.tsx | Owner, Manager, HRD |
| Dokumen | head-office/dokumen/page.tsx | Owner, Manager, HRD |
| Sumber Dokumen / kategori | head-office/dokumen/kategori.tsx | Owner, Manager, HRD sesuai akses |
| Data Karyawan / daftar dan Riwayat | head-office/data-karyawan/{page,detail}.tsx | Owner, Manager, HRD |
| Pengguna / dialog Akses akun / Riwayat akses | head-office/pengguna/kelola.tsx | Owner, pengelola sesuai akun |
| Jadwal / Pola kerja mingguan | head-office/jadwal/tabel-pola.tsx → IsiTabelKosong langsung | Owner, Manager, HRD |
| Jadwal / Tambah orang | head-office/jadwal/tambah-orang.tsx | Owner, Manager, HRD sesuai hak ubah |
| Jadwal / Pratinjau pola contoh | head-office/jadwal/dialog-pola.tsx | Owner, Manager, HRD sesuai hak ubah |
| Jadwal / Riwayat versi dan Snapshot versi | head-office/jadwal/riwayat.tsx | Owner, Manager, HRD |
| Pengaturan jadwal / Jam kerja, Denda telat, Tangga kebutuhan, Omzet harian, Butuh per hari, Tanggal merah | head-office/pengaturan-jadwal/{jam-kerja,denda,kebutuhan,omzet,butuh,tanggal-merah}.tsx → tabel-jadwal.tsx | Owner, Manager, HRD |
| Pengaturan gaji / Tarif umum dan Per karyawan | head-office/pengaturan-gaji/{tarif-umum,per-karyawan}.tsx → tabel-pengaturan.tsx | Owner, Manager, HRD sesuai akses |
| Rekap absen / Rekap per orang dan Perlu dicek | head-office/rekap-absen/page.tsx | Owner, Manager, HRD |
| Rekap absen / Rincian per hari | head-office/rekap-absen/rincian/layar.tsx | Owner, Manager, HRD |
| Periksa foto | head-office/periksa-foto/page.tsx | Owner, Manager, HRD |
| Verifikasi pengajuan | outlet/pengajuan-saya/bersama.tsx dari head-office/verifikasi-pengajuan | Owner, Manager, HRD sesuai jenis |
| Freelance Head Office | head-office/freelance/page.tsx | Owner, Manager, HRD |
| Periode gaji / Rekap gaji | head-office/periode-gaji/rekap.tsx | Owner, Manager, HRD, Finance sesuai akses rincian |
| Tunjangan / Penyesuaian dan Pratinjau pembagian | head-office/tunjangan-penyesuaian/{page,bagi}.tsx | Owner, HRD |
| Transfer karyawan / TF 1, TF 2, Freelance, Tunjangan, Kompensasi | head-office/transfer-karyawan/page.tsx | Owner, Manager, Finance |
| Pembayaran Supplier | head-office/pembayaran-supplier/page.tsx | Owner, Manager, Finance |
| Laporan Pembayaran | _finance/laporan-pembayaran.tsx | Owner, Manager, Finance, Purchasing |
| Pengaturan Wallet / Kategori per Supplier, Akun transfer karyawan, Kategori transfer karyawan | _finance/pengaturan-wallet.tsx | Owner |
| Seblak Berkah / daftar, Riwayat penerima, Status Outlet, Pengaturan per Outlet | head-office/seblak-berkah/{page,riwayat,pengaturan}.tsx | Owner, Manager, HRD, Finance |
| Maintenance | head-office/maintenance/page.tsx → maintenance/daftar.tsx | Owner, Manager |
| Tugas maintenance | head-office/tugas-maintenance/page.tsx → maintenance/daftar.tsx | Logistik |
| Checkpoint / Ambil barang dan Riwayat ambil barang | head-office/ambil-barang/layar.tsx, ditampilkan dari checkpoint/layar.tsx | Owner, Manager, Logistik sesuai tab dan hak |
| Atur rute / Jadwal Reguler dan Jadwal Khusus | head-office/atur-rute/layar.tsx | Owner, Manager |
| Laporan CheckPoint | head-office/laporan-checkpoint/layar.tsx | Owner, Manager |
| Absenkan teman / Pilih teman | _hrd/absensi/teman.tsx | Crew sesuai akses absen teman |
| Jadwal Outlet | outlet/jadwal/page.tsx | Crew |
| Riwayat absen | outlet/riwayat-absen/page.tsx | Crew |
| Freelance Outlet | outlet/freelance/page.tsx | Crew sesuai akses |
| Laporan outlet ini | outlet/lapor-kerusakan/page.tsx | Owner, Crew sesuai akses |
| Panduan | outlet/panduan/page.tsx | Owner, Manager, HRD, Crew |
| Pengajuan saya, Perizinan, Banding, Kompensasi | outlet/pengajuan-saya/bersama.tsx | Crew sesuai jenis |
| Pengumuman | outlet/pengumuman/page.tsx | Owner, Manager, HRD, Crew dan akun yang diizinkan |
| Payslip saya | outlet/payslip-saya/page.tsx | Akun yang mendapat akses Payslip saya, termasuk Crew |

### Sisa untuk PM

- Daftar contoh komponen CK meneruskan pesan JSX sendiri lewat `central-kitchen/_bersama/dokumen.tsx:79`. Posisi kosong pada jalur itu tidak memakai ilustrasi bersama.
- Kartu ringkasan biasa memunculkan angka 0 dan bilah abu sesuai aturan kartu. Rincian terbuka memakai `TabelKartuRingkas` (`central-kitchen/_bersama/kartu-ringkas-bertab.tsx:129`), bukan sel `IsiTabelKosong`. Pemakainya adalah PO belum difakturkan dan cek harga di Faktur, Opname hari ini, Produksi hari ini dan barang hari sebelumnya, Onboarding dan Perlu pengganti di Data Karyawan, Kebutuhan tim di Jadwal, perbandingan impor Pengaturan jadwal, Temuan dan dialog tutup Periode gaji, rincian keterlambatan Payslip, Maintenance, Tugas maintenance, dan Laporan CheckPoint. Kartu progres Checkpoint mempunyai pola daftar bernomor sendiri.
- Purchase Order dan Faktur Pembelian memakai tabel daftar di `central-kitchen/purchase-order/daftar.tsx:167`. Stok Opname memakai tabel di `central-kitchen/stok-opname/layar.tsx:523`. Layar yang tidak memanggil `IsiTabelKosong` atau `TabelCK` tidak mendapat ilustrasi melalui perubahan ini.
