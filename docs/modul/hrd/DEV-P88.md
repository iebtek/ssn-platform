# DEV-P88 · Revisi uji Alur 3

## Batas kerja

Keputusan Owner 14 Desember untuk BUG-39 adalah 1 A dan 2 A. Periode terbuka menghitung tanpa atribut, termasuk TF 2 terbuka. TF 1 resmi tetap dari nilai beku. Selisih lama hanya melalui Penyesuaian resmi bila diperlukan. Staging, Prod, dan workflow data contoh berada di luar pelaksanaan.

## Butir dan commit

- BUG-38 · `P88 BUG-38 Izinkan Owner memutus pemeriksaan foto`. Perubahan menambahkan Owner ke jalur putusan foto yang sama dengan HRD. Server tetap memeriksa data basi, data terkunci, alasan penolakan, batas batch, pengiriman ganda, dan akun pelaku. Jejak foto baru menyimpan peran saat aksi dijalankan dan menampilkan peran itu di rincian Rekap.
- BUG-39 · P88 BUG-39 Tunda atribut pada periode gaji terbuka. Keputusan dan dampak tiap jalur dijelaskan di bawah.
- BUG-40 · `P88 BUG-40 Seragamkan status Periksa foto`. Perubahan menyatukan label dan warna status foto pada baris serta filter. Menunggu HRD kuning, Selesai · OK hijau, Ditolak merah. Perlu dicek tetap ungu. Hub diperbarui.
- BUG-42 · `P88 BUG-42 Satukan ringkasan rincian Rekap absen`. Perubahan mengganti tujuh kartu rincian Rekap absen dengan satu kartu bersama. Hadir mencakup Telat, tepat waktu dihitung sebagai Hadir dikurangi Telat, dan Libur tetap berada di tabel harian. Hub diperbarui.
- BUG-43 · `P88 BUG-43 Pakai satu pemilih bulan Rekap absen`. Layar memakai satu PilihBulan pada Rekap absen. Rentang dimulai Januari 2024 sampai bulan berjalan WIB, format URL lama YYYY-MM-01 tetap diterima, dan navigasi kembali memakai riwayat URL. Normalisasi hanya membuang penanda hari dari alamat panjang 10 karakter. Alamat pendek Januari seperti 2024-01 dan 2025-01 tetap tujuh karakter. RPC menerima tanggal pertama pada bulan yang dipilih.
- BUG-41 · `P88 BUG-41 Izinkan Owner mengoreksi alpa`. Perubahan memberi Owner hak Konfirmasi alpa dan Batalkan alpa di Seblak Berkah. Alasan wajib, periode aktif, status kejadian, batas pembayaran, dan jejak akun tetap diperiksa server. Manager dan Finance tetap ditolak untuk koreksi alpa. Audit statis Maintenance, CheckPoint, Ambil barang, dan batas kepemilikan Crew tidak diubah.
- BUG-44 · `P88 BUG-44 Benahi ruang pagination lintas menu`. Perubahan membenahi ruang pagination bersama. TabelCK, daftar Purchase Order, Inventori Stok, detail tabel, dan Pembayaran Supplier memakai ruang tabel yang dapat menyusut. Kontrol halaman dan pemilih ukuran tetap utuh. Wadah daftar Acuan Packing, Acuan Produksi, Log Produksi, Rencana Produksi, dan Harga Produk mengikuti susunan flex DaftarInduk Supplier. Rekap memakai riwayat URL yang dibaca langsung dari Next.js agar kembali dari rincian memulihkan bulan. Cakupan per layar dan peran dicatat di QA.

Migrasi 20261221008800–20261221008803 dan 20261221009001 berada setelah 20261221008601. Sinkronisasi memakai origin/main yang sudah memuat P86.

## Pola UI yang ditiru

- Ringkasan BUG-42 mengikuti KartuRingkasHariIni dan acuan P88 yang disetujui.
- Pagination BUG-44 mengikuti TabelCK, DaftarInduk, dan Pagination bersama. Daftar Finance dipindahkan ke TabelCK agar sama dengan daftar Supplier.
- Tabel rinci memakai usePagingDetail yang sekarang memakai Pagination bersama.

## BUG-39 · Atribut ditunda

Owner memilih **1 A** pada keputusan lanjutan 14 Desember. Revisi P58 untuk TF 2 terbayar membawa dampak denda atribut dari slip historis, termasuk bagian yang mengurangi TF 2. Pengembalian dicatat lewat Penyesuaian. Keputusan awal tentang TF 1 beku dan TF 2 belum dibayar tetap berlaku.

Commit lanjutan `P88 BUG-39 Pertahankan potongan historis di slip revisi`.

### Versi database dan Edge berbeda

- Migrasi 8802 memasang penjagaan P58 dalam perubahan yang sama dengan pengosongan atribut aktif. Saat Edge lama memanggil cron atau revisi dari layar baca, slip beratribut menunggu payload dengan pembanding yang lengkap. Slip lain tetap mengikuti P58. Pekerja berikutnya membaca sumber terbaru saat Edge baru siap sehingga perubahan sah yang tertunda dapat terbit sekali.
- Penutupan baru mengirim perhitungan snapshot dan calon revisi ke RPC P54. RPC memeriksa peran, kunci dan tanda sumber, lalu menyimpan versi P58 dan arsip dalam satu transaksi. Payload tutup lama ditahan sementara bila slip terbaru masih mencatat atribut. Periode lain tetap menerima kontrak P54 lama. Tutup ulang memakai arsip yang sudah tercatat. Kegagalan penutupan membatalkan calon revisi dalam transaksi tersebut.
- Migrasi `20261221009001` mengakhiri penahanan sementara ketika pembanding lengkap. Server memakai denda, skema, pecahan, dan hasil pembulatan dari slip resmi untuk memulihkan porsi historis pada masing-masing tahap. Versi berikut membawa porsi tersebut. Cron, baca, dan tutup memakai aturan yang sama. Hanya revisi slip baru yang membawa data itu. Nominal di transaksi pembayaran dan versi lama tetap tersimpan.
- Backlog: Kebijakan pemeriksaan atribut dan denda | HRD | ide | 2026-12-13 | Owner Alur 3: pembahasan aturan atribut, bukti, dan dampak ke gaji ditunda. Permintaan sekarang: sembunyikan fitur lintas modul, tanpa menghapus riwayat. Jangan aktifkan kembali tanpa keputusan Owner.
- Tampilan Rincian gaji, Payslip saya dan PDF memakai `FormatPayslip` yang sama. Bila rincian lama jumlahnya cocok dengan nominal TF 1 beku, format menampilkan rincian tersebut. Jika rincian yang cocok belum tersedia, format menampilkan nominal dan keterangan beku. Bagian historis TF 2 sudah tercakup di Sisa gaji pokok. Butir backlog atribut disalin satu baris dari catatan Owner.


- Periksa foto, Tarif umum, jejak di rincian Rekap absen, dan Riwayat absen Crew hanya menampilkan fitur yang aktif. Nilai historis yang tersimpan pada format gaji dan slip resmi tetap dapat dibaca.
- RPC putusan foto mengabaikan atribut dari payload dan membawa nilai lama. RPC tarif mengabaikan nominal atribut yang dikirim serta membawa nilai terakhir. Penyimpanan tarif lain berjalan seperti biasa.
- Sumber hitung server, rekap, rincian dan CSV periode terbuka memakai nilai nol untuk dampak atribut. Arsip memakai snapshot. Koreksi Banding TF 2 tetap memakai selisih dua hitungan tanpa atribut dan ditambahkan satu kali. Tidak ada transaksi kompensasi otomatis.
- Jalur baca, penjadwal, dan tutup P58 memakai pembanding hasil rumus lama hanya bagi slip yang mencatat kejadian atribut. Jika komponen, nominal resmi, koreksi, dan tanggal cocok dengan slip lama, versi lama dipertahankan. Perubahan sah tetap mengikuti P58. Pembanding tidak disimpan dalam slip.
- Penyimpanan tarif dan putusan foto yang hanya mengirim atribut lama tidak membuat perubahan atribut yang dapat memicu revisi. Penyimpanan transfer dan perubahan sah lain tetap memakai pemeriksaan serta jalur versi P58. Kebijakan atribut berikutnya masuk backlog PM.

### Tinjauan kedua setelah 4289a3c0

- BUG-39 (`778ed20a`). Pembayaran TF 2 pengganti masuk lewat RPC publikasi P58 yang sama. P57 memvalidasi dan mencatat pembayaran, lalu P58 menyimpan slip dari hitungan yang cocok dengan nominal dibayar dalam satu transaksi. Kirim ulang ID pembayaran yang sudah sah mengembalikan hasil lama. Trigger salin tanggal hanya berlaku saat status sebelum dan sesudah sama-sama Dibayar, termasuk edit bukti periode tertutup.
- Pembanding pra-P88 memakai tarif historis yang dibuktikan dari denda dan jumlah kejadian di slip, termasuk pengali setelah ambang. Koreksi Banding historis dipertahankan bila pembanding dengan tarif itu menghasilkan angka resmi yang sama. Setelah dasar tersimpan, revisi berikut membawa selisih historis yang sama. Jika tarif atau dasar koreksi tidak bisa dibuktikan, versi dan lonceng tetap, dan jalur Tutup memberi pesan agar periode masih bisa ditinjau.
- CI 49192670019 pada 4289a3c0 dan laporan CI P89 dari basis yang sama menunjukkan bidang tabel dialog Atur Barang menutupi tombol Terapkan. Tabel Inventori Stok memakai tinggi yang bisa menyusut ketika dipakai sebagai pemilih di Opname dan Stok Terbuang. Tinggi tabel rincian panjang di luar pemilih tetap mengikuti aturan yang sama.
- Maintenance dan Tugas maintenance mengikuti susunan flex daftar Supplier saat ringkasan terlipat. Keduanya berbagi `DaftarLaporan`. Saat ringkasan dibuka, tabel di kartu bergulir sendiri dan halaman menampung tinggi kartu agar kontrol daftar utama tetap terjangkau.

Bukti foto dan Rekap terang/gelap diperbarui pada BUG-40 (`de28a088`). Regresi positif jam pulang manual dan putusan shift terpisah untuk HRD dipulihkan pada BUG-41 (`fee9c766`).

### Dasar Banding saat slip terbit

Untuk slip beratribut yang TF 2-nya masih terbayar, P58 membangun ulang hari berdasarkan waktu penerimaan absen serta waktu putusan foto, putusan hari, izin dan Banding. Batasnya adalah waktu versi yang menghitung komponen slip. Revisi yang hanya menyalin tanggal TF 2 membawa batas hitung sebelumnya. Layanan gaji mencocokkan komponen pokok, skema, dan koreksi Banding dengan slip resmi sebelum menerima dasar historis. Dampak atribut pada koreksi dihitung dari selisih historis dengan dan tanpa atribut, lalu dipertahankan saat koreksi aktif berubah. Nomor versi mengikat pembanding dengan slip yang diperiksa server.

Jika riwayat tidak lengkap atau pengaturan saat ini tidak bisa mereproduksi komponen resmi, versi baru tertahan. Pesan Tutup menyebut ID karyawan agar Orchestrator dapat memeriksa rekam yang kurang. Tes lokal mencakup Banding yang disetujui setelah slip terbit, perubahan pada hari yang pernah dikoreksi, bukti versi yang sudah usang, serta Tutup ulang.

## Izin lanjutan BUG-41

Owner menjawab **1 A** pada 14 Desember 2026. Izin mencakup putusan hari Rekap absen, putusan dan pengisian pulang Freelance, serta simpan Tunjangan/Penyesuaian. Batas izin tercatat di [kartu BUG-41](../../brief/bug/BUG-41-akses-owner.md).

Commit lanjutan `P88 BUG-41 Lengkapi tiga aksi Owner` menyelaraskan tombol dan empat RPC dengan hak yang disetujui. Rekap dan Tunjangan/Penyesuaian tetap mengunci periode tertutup. Freelance memakai status shift, alasan, waktu, bukti foto, dan kelengkapan penerima yang sama dengan HRD. Hak peran lain tetap. Server memakai akun sesi untuk kolom auditnya. Rekap menyimpan peran saat putusan dan menampilkannya pada jejak dan catatan pengesahan.

## Audit akses

Pemeriksaan statis membaca areaPeran dan menuItems di apps/web/app/gaya/workspaces.ts, termasuk tautan turunan. Skenario Crew memakai syarat akses Kompensasi terpenuhi. Halaman terlindungi melewati apps/web/app/masuk/akses.tsx. Pemeriksaan tombol, RPC dan penyimpanan berikut merinci tindakan yang disebut BUG-41.

| Menu | Akses langsung dan aksi | Aturan server, baris dan bukti privat |
|---|---|---|
| Periksa foto | Owner dan HRD memutus. Manager membaca. | hrd_p48_foto dan hrd_p48_putus_foto. Server memeriksa revisi, foto masuk/pulang, periode, batas batch dan akun pelaku. hrd-absensi privat. |
| Rekap absen dan rincian | Owner dan Manager membaca. Owner dan HRD punya putusan hari. | hrd_p48_rekap dan hrd_p48_putus_hari. Data keputusan di tabel privat dan dikunci menurut periode. Peran saat keputusan tersimpan bersama ID akun pelaku. |
| Freelance | Owner dan Manager membaca daftar HO. Owner dan HRD mengisi pulang dan memutus. Crew memakai alur catat shift tersendiri. | hrd_baca_shift_freelance, hrd_isi_pulang_freelance, hrd_putus_shift_freelance. Waktu pulang, status shift, alasan, kedua foto, dan kelengkapan tujuan bayar tetap diperiksa. hrd-absensi privat. |
| Tunjangan/Penyesuaian | Owner dan HRD membuka layar dan menyimpan. | hrd_p55_baca dan hrd_p55_simpan. Server memeriksa periode, revisi, catatan, kelayakan dan jejak auth.uid(). Data penyesuaian serta audit privat. |
| Seblak Berkah | Owner dan HRD bisa koreksi. Manager dan Finance masih dapat pengaturan dan review yang diizinkan. | hrd_berkah_putus_alpa memeriksa periode aktif, status, alasan, pembayaran dan jejak pelaku. hrd_berkah_baca hanya membawa tanda kelengkapan tujuan. Tabel koreksi dan tujuan bayar privat. |
| Verifikasi pengajuan | Owner, HRD dan Manager membuka daftar dan memutus. | hrd_m2_daftar dan hrd_m2_putuskan. Kebijakan storage bukti M2 memisahkan pengaju, pembaca yang diberi hak dan unggahan milik akun. |
| Maintenance dan Tugas maintenance | Owner dan Manager lewat Maintenance untuk validasi dan verifikasi. Logistik punya Tugas maintenance. Crew melapor dari Outlet. | hrd_ubah_maintenance dan hrd_verifikasi_maintenance memeriksa tahap dan peran. hrd_boleh_baca_maintenance memeriksa outlet Crew dan validasi untuk Logistik. Upload hrd-maintenance hanya Crew/Logistik di folder akun sendiri, baca sesuai laporan dan retensi. |
| CheckPoint dan Laporan CheckPoint | Owner dan Manager membaca serta mengoreksi. Catat Berangkat/Tiba khusus Logistik. Sampling khusus Owner. | hrd_catat_checkpoint memeriksa peran, pelaku, bukti, lokasi dan waktu. hrd-logistik membatasi unggah ke akun Logistik sendiri. Foto alur pemeriksaan dibaca dengan kebijakan privat. |
| Ambil barang | Owner dan Manager membaca dan mengoreksi. Lapor fisik khusus Logistik. | hrd_lapor_ambil dan hrd_koreksi_ambil. Laporan memeriksa status faktur, bukti/lokasi dan pelaku. hrd-logistik privat. |
| CK Faktur Pembelian, pengambilan | Owner dapat melihat faktur sesuai izin CK. Konfirmasi gagal ambil dan jadwal ulang terikat Purchasing pembuat faktur. | hrd_pengambilan_faktur, hrd_konfirmasi_ambil dan hrd_jadwalkan_ulang_ambil memeriksa dibuat_oleh dan auth.uid(). Baca bukti pengambilan mengikuti kebijakan hrd-logistik. |
| Crew Absen, Riwayat absen, Pengajuan, Bukti, Data diri | Alur pribadi memakai sesi akun sendiri. Akses pengelolaan Owner ada di Head Office. | Absen memeriksa karyawan tertaut, Outlet, verifikasi perangkat/lokasi dan jalur foto. Pengajuan dan bukti memeriksa identitas pengaju dan cakupan peran. Data diri dan Payslip saya memeriksa kepemilikan akun. |

### Matriks menu dari router

| Menu | Jalur | Peran yang ditawarkan |
|---|---|---|
| Beranda Central Kitchen | /central-kitchen/ | Owner, Manager, Finance, Inventory, Purchasing |
| Acuan Packing | /central-kitchen/acuan-packing/ | Owner, Manager, Finance, Inventory, Purchasing |
| Acuan Produksi | /central-kitchen/acuan-produksi/ | Owner, Manager, Finance, Inventory, Purchasing |
| Bahan Baku | /central-kitchen/bahan-baku/ | Owner, Manager, Finance, Inventory, Purchasing |
| Contoh komponen CK | /central-kitchen/contoh-komponen/ | Owner, Manager, Finance, Inventory, Purchasing |
| Pembeli | /central-kitchen/data-pembeli/ | Owner, Manager, Finance, Inventory, Purchasing |
| Faktur Pembelian | /central-kitchen/faktur-pembelian/ | Owner, Manager, Finance, Inventory, Purchasing |
| Harga Produk | /central-kitchen/harga-produk/ | Owner, Manager, Finance, Inventory, Purchasing |
| Inventori Stok | /central-kitchen/inventori-stok/ | Owner, Manager, Finance, Inventory, Purchasing |
| Log Produksi | /central-kitchen/log-produksi/ | Owner, Manager, Finance, Inventory, Purchasing |
| Penjualan | /central-kitchen/penjualan-ke-outlet/ | Owner, Manager, Finance, Inventory, Purchasing |
| Purchase Order | /central-kitchen/purchase-order/ | Owner, Manager, Finance, Inventory, Purchasing |
| Rencana Produksi | /central-kitchen/rencana-produksi/ | Owner, Manager, Finance, Inventory, Purchasing |
| Stok Opname | /central-kitchen/stok-opname/ | Owner, Manager, Finance, Inventory, Purchasing |
| Stok Terbuang | /central-kitchen/stok-terbuang/ | Owner, Manager, Finance, Inventory, Purchasing |
| Supplier | /central-kitchen/supplier/ | Owner, Manager, Finance, Inventory, Purchasing |
| Contoh faktur | /gaya/b/faktur/ | Owner, Manager, Finance, Inventory, Purchasing |
| Contoh stok | /gaya/b/stok/ | Owner, Manager, Finance, Inventory, Purchasing |
| Dashboard Head Office | /head-office/ | Owner, Manager, HRD, Finance, Logistik, Inventory, Purchasing |
| Ambil barang | /head-office/ambil-barang/ | Owner, Manager, Logistik |
| Atur rute | /head-office/atur-rute/ | Owner, Manager |
| Broadcast | /head-office/broadcast/ | Owner, Manager, HRD |
| CheckPoint | /head-office/checkpoint/ | Owner, Manager, Logistik |
| Beranda HRD | /head-office/dashboard-hrd/ | Owner, Manager, HRD |
| Data Karyawan | /head-office/data-karyawan/ | Owner, Manager, HRD |
| Dokumen | /head-office/dokumen/ | Owner, Manager, HRD |
| Freelance | /head-office/freelance/ | Owner, Manager, HRD |
| Jadwal | /head-office/jadwal/ | Owner, Manager, HRD |
| Kompensasi | /head-office/kompensasi/ | Owner, Manager, Finance |
| Laporan CheckPoint | /head-office/laporan-checkpoint/ | Owner, Manager |
| Laporan Pembayaran | /head-office/laporan-pembayaran/ | Owner, Manager, Finance, Purchasing |
| Maintenance | /head-office/maintenance/ | Owner, Manager |
| Onboarding | /head-office/onboarding/ | Owner, Manager, HRD |
| Pembayaran Supplier | /head-office/pembayaran-supplier/ | Owner, Manager, Finance |
| Pengaturan gaji | /head-office/pengaturan-gaji/ | Owner, Manager, HRD |
| Pengaturan jadwal | /head-office/pengaturan-jadwal/ | Owner, Manager, HRD |
| Pengaturan Wallet | /head-office/pengaturan-wallet/ | Owner |
| Periksa foto | /head-office/periksa-foto/ | Owner, Manager, HRD |
| Periode gaji | /head-office/periode-gaji/ | Owner, Manager, HRD, Finance |
| Rekap absen | /head-office/rekap-absen/ | Owner, Manager, HRD |
| Seblak Berkah | /head-office/seblak-berkah/ | Owner, Manager, HRD, Finance |
| Transfer karyawan | /head-office/transfer-karyawan/ | Owner, Manager, Finance |
| Tugas maintenance | /head-office/tugas-maintenance/ | Logistik |
| Tunjangan/Penyesuaian | /head-office/tunjangan-penyesuaian/ | Owner, HRD |
| Verifikasi pengajuan | /head-office/verifikasi-pengajuan/ | Owner, Manager, HRD |
| Beranda Crew | /outlet/ | Owner, Manager, HRD, Finance, Logistik, Inventory, Purchasing, Crew |
| Absen | /outlet/absen/ | Crew |
| Banding | /outlet/banding/ | Crew |
| Data diri | /outlet/data-diri/ | Owner, Manager, HRD, Finance, Logistik, Inventory, Purchasing, Crew |
| Freelance | /outlet/freelance/ | Crew |
| Jadwal | /outlet/jadwal/ | Crew |
| Kompensasi | /outlet/kompensasi/ | Crew |
| Lapor kerusakan | /outlet/lapor-kerusakan/ | Crew |
| Onboarding Tim | /outlet/onboarding-tim/ | Owner, Manager, HRD, Crew |
| Onboarding | /outlet/onboarding/ | Owner, Manager, HRD, Crew |
| Panduan | /outlet/panduan/ | Owner, Manager, HRD, Crew |
| Payslip saya | /outlet/payslip-saya/ | Owner, Manager, HRD, Finance, Logistik, Inventory, Purchasing, Crew |
| Pengajuan saya | /outlet/pengajuan-saya/ | Crew |
| Pilih teman | /outlet/absen/ → Absenkan teman | Crew |
| Perizinan | /outlet/perizinan/ | Crew |
| Riwayat absen | /outlet/riwayat-absen/ | Crew |
| SPK | /outlet/spk/ | Owner, Manager, HRD, Crew |


## Inventaris pagination

Jalur di bawah relatif ke `apps/web/app`. Inventaris mencakup pemakai langsung daftar bersama, tabel bersama, kontrol halaman dan hook rincian. Layar yang menerima tabel lewat pembungkus memakai aturan yang sama. Hasil ukur browser dan cakupan tersisa dicatat di QA.

| Berkas pemakai | Komponen |
|---|---|
| `_finance/laporan-pembayaran.tsx` | TabelCK |
| `_finance/pengaturan-wallet.tsx` | TabelCK |
| `_hrd/absensi/teman.tsx` | TabelCK |
| `central-kitchen/_bersama/dokumen.tsx` | TabelCK |
| `central-kitchen/acuan-packing/page.tsx` | TabelCK |
| `central-kitchen/acuan-produksi/page.tsx` | TabelCK |
| `central-kitchen/bahan-baku/page.tsx` | DaftarInduk |
| `central-kitchen/data-pembeli/page.tsx` | DaftarInduk |
| `central-kitchen/harga-produk/page.tsx` | TabelCK |
| `central-kitchen/inventori-stok/tampilan.tsx` | Pagination, usePagingDetail |
| `central-kitchen/log-produksi/page.tsx` | TabelCK |
| `central-kitchen/penjualan-ke-outlet/page.tsx` | TabelCK, usePagingDetail |
| `central-kitchen/purchase-order/daftar.tsx` | Pagination |
| `central-kitchen/purchase-order/pembelian.tsx` | usePagingDetail |
| `central-kitchen/rencana-produksi/page.tsx` | TabelCK |
| `central-kitchen/rencana-produksi/tampilan.tsx` | usePagingDetail |
| `central-kitchen/stok-opname/rincian-opname.tsx` | usePagingDetail |
| `central-kitchen/stok-opname/isian-stok.tsx` | Tabel dari Inventori Stok untuk dialog Atur Barang pada Opname dan Stok Terbuang |
| `central-kitchen/supplier/page.tsx` | DaftarInduk |
| `head-office/ambil-barang/layar.tsx` | TabelCK |
| `head-office/atur-rute/layar.tsx` | TabelCK |
| `head-office/broadcast/page.tsx` | TabelCK |
| `head-office/dashboard-hrd/page.tsx` | TabelCK |
| `head-office/data-karyawan/detail.tsx` | TabelCK, Pagination |
| `head-office/data-karyawan/page.tsx` | TabelCK |
| `head-office/dokumen/kategori.tsx` | TabelCK |
| `head-office/dokumen/page.tsx` | TabelCK |
| `head-office/freelance/page.tsx` | TabelCK |
| `head-office/jadwal/dialog-pola.tsx` | TabelCK |
| `head-office/jadwal/riwayat.tsx` | TabelCK |
| `head-office/jadwal/tambah-orang.tsx` | TabelCK |
| `head-office/laporan-checkpoint/layar.tsx` | TabelCK |
| `head-office/maintenance/daftar.tsx` | TabelCK |
| `head-office/pembayaran-supplier/page.tsx` | TabelCK |
| `head-office/pengaturan-gaji/tabel-pengaturan.tsx` | TabelCK |
| `head-office/pengaturan-jadwal/tabel-jadwal.tsx` | TabelCK |
| `head-office/pengguna/kelola.tsx` | TabelCK |
| `head-office/periksa-foto/page.tsx` | TabelCK |
| `head-office/periode-gaji/rekap.tsx` | TabelCK |
| `head-office/rekap-absen/page.tsx` | TabelCK |
| `head-office/rekap-absen/rincian/layar.tsx` | TabelCK |
| `head-office/seblak-berkah/page.tsx` | TabelCK |
| `head-office/seblak-berkah/pengaturan.tsx` | TabelCK |
| `head-office/seblak-berkah/riwayat.tsx` | TabelCK |
| `head-office/transfer-karyawan/page.tsx` | TabelCK |
| `head-office/tunjangan-penyesuaian/bagi.tsx` | TabelCK |
| `head-office/tunjangan-penyesuaian/page.tsx` | TabelCK |
| `outlet/freelance/page.tsx` | TabelCK |
| `outlet/jadwal/page.tsx` | TabelCK |
| `outlet/lapor-kerusakan/page.tsx` | TabelCK |
| `outlet/panduan/page.tsx` | TabelCK |
| `outlet/payslip-saya/page.tsx` | TabelCK |
| `outlet/pengajuan-saya/bersama.tsx` | TabelCK |
| `outlet/pengumuman/page.tsx` | TabelCK |
| `outlet/riwayat-absen/page.tsx` | TabelCK |

### Pemakai lewat pembungkus

- `head-office/maintenance/daftar.tsx` dipakai oleh Maintenance dan Tugas maintenance. Ringkasan terlipat mengikuti daftar utama. Ringkasan terbuka di kedua layar mengikuti halaman panjang.
- `outlet/pengajuan-saya/bersama.tsx` merender daftar Pengajuan saya untuk Crew, Verifikasi pengajuan untuk Owner, Manager dan HRD, serta daftar pengajuan Finance.

- `central-kitchen/_bersama/dokumen.tsx` merender TabelCK untuk daftar dokumen pada Contoh komponen CK.
- Tab dan kartu yang menerima daftar lewat properti `tab` atau `bungkusIsi` memakai kontrol TabelCK. Tabel bersarang pada Pembayaran Supplier memakai pengelompokan TabelCK.
- Riwayat Akses dan Data Karyawan, jadwal tambah orang dan pratinjau pola, pratinjau pembagian tunjangan, detail Produk dan Opname, serta kartu Wallet tercakup dalam pemeriksaan pemakai statis. Riwayat Data Karyawan memakai ukuran tetap 5 dengan satu opsi pada pemilih ukuran.

## Tindak lanjut CI BUG-44

Cadangan tinggi pada wadah TabelCK kini berlaku saat jumlah baris memerlukan pagination. Panel yang mengikuti isi, seperti Tangga Kebutuhan Orang pada Pengaturan Jadwal, mengikuti tinggi tabelnya jika tidak melewati ambang. Ambang awal TabelCK memakai nilai yang sama dengan pagination bersama. Hub desain dan tes P8e3 memakai pemilih ukuran beserta empat tombol navigasi P88 pada HP dan laptop.

## Tinjauan lanjutan BUG-44

- Pembayaran Supplier memakai GalatMuat yang sama pada keadaan awal dan saat faktur tersisa. Saat penyegaran berlangsung atau gagal, centang faktur, centang supplier, dan Bayar terkunci sampai daftar terbaru berhasil dimuat. Penghapusan faktur yang baru lunas, pengelompokan supplier dan subtotal memakai jalur yang sama.
- Snapshot Jadwal memakai wadah dialog flex kolom seperti dialog tabel yang membatasi tinggi isi. Pengaturan Seblak Berkah mengelompokkan judul, tabel, dan catatan dalam bagian yang mengikuti isi, seperti susunan tabel di bagian Pengaturan Wallet. Beranda HRD menempatkan daftar bersama panel lain dalam grid yang mengikuti tinggi konten, seperti grid panel Beranda. Rincian Inventori menahan tinggi tabel saat pagination aktif dengan batas 65dvh dari wadah tabel bersama.
- Hub menampilkan empat tombol navigasi, pemilih ukuran dan indikator nomor halaman pada HP dan laptop. Contoh kartu Kehadiran menautkan bukti ukuran dari Rekap absen.

## Sisa untuk PM

- QA merinci layar yang telah diukur serta sisa pemakai yang belum memiliki hasil ukur untuk setiap peran, ambang, dan keadaan dialog. Inventaris di atas mencantumkan berkas sumber untuk pengecekan lanjutan.

### CI 49224637073 · Isian angka Rencana Produksi

Tes angka kini menargetkan tombol **Buat Rencana** di kepala daftar. Saat daftar kosong, panel kosong juga menyediakan tombol dengan nama dan tindakan yang sama.

### BUG-39 · Pindah Outlet dan CK
Rekonstruksi P58 memakai outlet dan jabatan pada slip resmi bersama hari historis dari SQL. Hitungan aktif tetap memakai identitas karyawan saat ini. Kegagalan hitung historis satu karyawan membiarkan bukti slip itu kosong. P58 tetap memeriksa versi, skema, koreksi dan komponen yang tersimpan sebelum menerima bukti.

### BUG-39 · Penjaga rekonstruksi di CI
Job `check` menjalankan skrip P88 pada Supabase lokal sebelum fixture lain, untuk lintas versi, Banding baru, perubahan hari koreksi dan pindah Outlet/CK. Skrip memakai image Edge yang sesuai CLI dan membersihkan fixture tiap skenario. pgTAP membandingkan isi hari yang dipakai kalkulator dengan masukan P54 saat data tetap, serta memeriksa hak eksekusi kedua fungsi rekonstruksi untuk anon dan authenticated.

### BUG-39 · Waktu Tutup periode

P88 awal memanggil `hrd_p58_revisi` dari `hrd_p54_tutup`. RPC revisi memanggil `p57_tanda_gaji`, yang membangun sumber gaji sekalipun objek revisi kosong. `p54_simpan_tutup` kemudian membangun sumber lagi untuk memeriksa tanda dan menyimpan arsip.

Migrasi P88 `08802` mengganti langsung fungsi Tutup P54. Urutannya memeriksa akun dan kunci periode, menjaga kompatibilitas payload Edge lama, lalu mengambil kunci Crew sebelum menghitung sumber dan memeriksa tanda. Sumber yang lolos pemeriksaan disimpan sebagai arsip. Revisi tetap memakai `p58_terbit` sebelum arsip masuk, dalam transaksi Tutup yang sama. RPC revisi tersendiri tetap dipakai penjadwal dan jalur baca. Perbaikan memakai nomor migrasi P88 yang belum dirilis agar `09001` tetap mendahului `09002` P89.

Dialog memanggil `functions.invoke` melalui `muatPeriode` dan menunggu hasil sebelum navigasi. Pembatas 15 detik pada pembungkus fetch klien dipakai Auth dan RPC baca CK tertentu. Rute Edge Periode gaji lewat fetch biasa. Edge tetap punya batas 15 detik per RPC dan PostgREST lokal tetap 8 detik per pernyataan.

Tes regresi menghitung panggilan fungsi sumber pada transaksi yang sama, sehingga CI memeriksa perubahan dari dua panggilan ke satu tanpa bergantung pada kecepatan runner. QA mencatat ukuran HTTP serta perbandingan hasil arsip sebelum dan sesudah.
