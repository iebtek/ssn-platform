# DEV P99

## 1. Checkpoint

Kepala bagian mengikuti pola judul dan tombol di Penjualan ke Outlet pada bagian Barang. Kartu isian mengikuti Kartu Catatan untuk latar dan jarak, dan tetap memakai Pilihan, Status, BuktiLogistik, serta TombolAksi. Grid memakai dua kolom saat form dan rute sama-sama tampil di laptop. Urutan baca dan urutan HP sama dengan mockup. Tombol luar jadwal hanya tampil di kepala bagian saat tersedia.

Daftar bernomor memakai Rute hari ini yang sudah ada di Catat dan Pantau. Hak peran, GPS, unggah, validasi, pesan, penguncian kirim antrean, dan segarkan berasal dari alur aktif. Ambil barang tetap memakai komponen tabel yang sudah ada.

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
