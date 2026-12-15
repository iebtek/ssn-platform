# QA P99

## 1. Perbandingan Checkpoint dengan mockup

| Bagian | Perbandingan dengan mockup | Bukti |
|---|---|---|
| Catat laptop dan HP | Form kiri pada laptop dan di atas pada HP. Rute di kanan atau di bawah. | Tes geometri di `p91-checkpoint-aman.spec.ts`. |
| Kepala Antar ke outlet | Tombol di kepala bagian sebelum kolom, hanya saat tujuan di luar jadwal tersedia. | Tes membuka form luar jadwal dari kepala bagian. |
| Form | Judul, pilihan outlet, batas dan status, Foto tiba, Keterangan, petunjuk, dan tombol sesuai urutan. Jarak mengikuti kartu aktif dan pemilih foto tetap memakai BuktiLogistik. | Perbandingan sumber. |
| Luar jadwal | Label Keterangan (wajib) dan tombol Batal tetap tersedia. | Tes label dan tes alur P91. |
| Pantau | Daftar tujuan tetap bernomor. Ambil barang tetap tabel. Pemilih Periode mengikuti komponen aktif. | Tes daftar Pantau dan perbandingan sumber. |

## 2. Beranda HRD

`tests/p99-beranda-hrd.spec.ts` menguji lencana foto, Verifikasi, Pengajuan, Banding, Freelance, dan Perlu pengganti pada jumlah nol dan positif. Warna latar, teks, dan ikon dibandingkan dengan token tema yang dihitung browser. Tes juga memeriksa ikon Outlet tanpa jadwal dan Karyawan, serta warna positif Rekap gaji dan baris Onboarding.

### Hasil Checkpoint dan Beranda HRD

- Lulus 42 tes gabungan pada Chromium 360 dan 1280. Ketiga berkas P91 yang dipakai mencakup izin peran, catat luar jadwal, rincian, unggah gagal, antrean offline dan penyegaran saat kiriman tertolak. Lihat tangkapan `checkpoint-catat-*`, `checkpoint-luar-*` dan `checkpoint-pantau-*` di folder [bukti P99](qa-screenshot/p99/).
- Perbedaan terhadap gambar Checkpoint: kerangka aplikasi asli memuat menu dan lonceng, tab aktif memakai garis warna teks dari komponen aktif, dan legenda kartu mengikuti susunan komponen KartuRingkasHariIni. Warna latar isian mengikuti token dari aplikasi. Atur rute, pemilih foto, kalender dan BuktiLogistik tetap memakai komponen aktif sesuai brief.
- Lulus perbandingan warna Beranda sesudah perbaikan. Build lama gagal untuk angka 0 Periksa foto yang masih memakai jam, dan Outlet tanpa jadwal positif yang masih memakai jam di baris Belum tersedia. Lihat tangkapan `beranda-hrd-0-*` dan `beranda-hrd-2-*`.

| Tema / jumlah foto | Latar halaman | Latar kartu | Latar status | Teks dan ikon |
|---|---|---|---|---|
| Terang / 0 | #FFFFFF | #FFFFFF | #E2F1E7 | #1E6B3A · centang |
| Terang / 2 | #FFFFFF | #FFFFFF | #FFF3D6 | #8A5300 · jam |
| Gelap / 0 | #0A0A0A | #141414 | #0F2A18 | #6FD68F · centang |
| Gelap / 2 | #0A0A0A | #141414 | #33270F | #FFC966 · jam |

## 3. Keadaan kosong

Build awal gagal pada 6 dari 6 pemeriksaan geometri di Broadcast, Supplier, dan Payslip saya pada dua ukuran. Saat kolom lebar digeser, ilustrasi dan teks bergeser 16 px dari tengah. Build sesudah perubahan lulus pada 6 layar × 2 ukuran, ditambah 4 uji Broadcast P76. Tes mengukur posisi horizontal ilustrasi dan teks, tengah vertikal area di bawah kepala tabel, dan memastikan isi utuh sebelum, di tengah dan sesudah gulir. Penyimpangan yang diizinkan paling banyak 1 px. Tabel berisi 25, 26 dan 117 data sintetis diuji untuk keadaan pagination dan navigasi halaman terakhir.

### Bukti layar diuji

Semua bukti di bawah memakai Chromium 1280×720 dan lebar 360 terang. Di folder [bukti P99](qa-screenshot/p99/), awalan berkas mengikuti kolom terakhir dan akhiran berisi lebar. Untuk 26 dan 117 baris, tangkapan diambil setelah membuka halaman terakhir. Lapor kerusakan diuji melalui akun Owner dengan outlet sintetis.

| Layar | Kosong | 25/26/117 | Bukti |
|---|---|---|---|
| Broadcast | Lulus, termasuk buat dan hapus hasil filter | Lulus | `broadcast-*` |
| Supplier | Lulus, termasuk buat dan hapus hasil filter | Lulus | `supplier-*` |
| Payslip saya | Lulus | Lulus | `payslip-saya-*` |
| Laporan outlet ini | Lulus, termasuk hapus hasil filter | Lulus | `lapor-kerusakan-*` |
| Checkpoint / Ambil barang | Lulus, termasuk hapus hasil filter | Lulus | `ambil-barang-*` |
| Checkpoint / Riwayat ambil barang | Lulus, termasuk hapus hasil filter | Lulus | `riwayat-ambil-barang-*` |
| Jadwal / Pola kerja mingguan | Lulus sebelum, di tengah, dan di akhir gulir | Tabel ini tanpa pagination | `jadwal-pola-kosong-*` |

Tindak lanjut peninjau kedua menguji Jadwal tanpa anggota dengan data sintetis. Pada kode `599ee2a1`, ilustrasi dan teks berada dalam 1 px dari titik tengah area terlihat pada Chromium 1280×720, Chromium 360, dan WebKit 360. Pengukuran vertikal memakai batas kepala dan kaki tabel, yang memuat baris Terjadwal dan Kebutuhan. Untuk memastikan tabel bisa digeser di kedua ukuran, tes juga melebarkan kolom pertama. Kode aplikasi sudah memenuhi pengukuran ini.

### Bukti layar yang belum diuji

Setiap layar pada baris berikut belum diuji untuk keadaan kosong dan rangkaian tangkapan 25/26/117. Penyebabnya tercantum per kelompok. Perubahan bersama berlaku pada pemanggil yang masuk jalur ilustrasi, tetapi hasil visual per layar belum terbukti.

| Layar atau bagian | Status dan alasan |
|---|---|
| Bahan Baku, Data Pembeli, Harga Produk, Acuan Produksi, Acuan Packing, Rencana Produksi, Log Produksi, Penjualan ke Outlet | Belum diuji. Tes P99 mencakup Supplier sebagai wakil daftar CK. |
| Contoh komponen CK / Daftar dokumen | Belum diuji. Komponen contoh memberi pesan kosong sendiri. |
| Beranda HRD / Absensi hari ini | Belum diuji pada tabel kosong. Data P99 warna memakai satu outlet. |
| Dokumen, Sumber Dokumen / Kategori, Data Karyawan / daftar, Riwayat Karyawan, Riwayat akses Pengguna | Belum diuji. Perlu tangkapan daftar dan rincian masing-masing. |
| Jadwal / Tambah orang, Pratinjau pola contoh, Riwayat versi, Snapshot versi | Belum diuji per layar. Pemanggil melewati `TabelCK`, yang sudah diuji. |
| Pengaturan jadwal / Jam kerja, Denda telat, Tangga kebutuhan, Omzet harian, Butuh per hari, Tanggal merah | Belum diuji. Perlu data sintetis per tab. |
| Pengaturan gaji / Tarif umum, Per karyawan | Belum diuji. Perlu data sintetis per tab. |
| Rekap absen / Rekap per orang, Perlu dicek, Rincian per hari, Periksa foto, Verifikasi pengajuan, Freelance Head Office | Belum diuji. Perlu data sintetis per menu, tab dan rincian. |
| Periode gaji / Rekap gaji, Tunjangan / Penyesuaian dan Pratinjau pembagian | Belum diuji. Perlu periode lokal yang membuka masing-masing tampilan. |
| Transfer karyawan / TF 1, TF 2, Freelance, Tunjangan, Kompensasi, Pembayaran Supplier, Laporan Pembayaran | Belum diuji. Perlu data pembayaran sintetis untuk tiap jenis. |
| Pengaturan Wallet / Kategori per Supplier, Akun transfer karyawan, Kategori transfer karyawan | Belum diuji. Perlu data sintetis per tab sesuai hak Owner. |
| Seblak Berkah / daftar, Riwayat penerima, Status Outlet, Pengaturan per Outlet | Belum diuji. Perlu data sintetis untuk daftar, tab dan pengaturan. |
| Maintenance, Tugas maintenance, Jadwal Reguler, Jadwal Khusus, Laporan CheckPoint | Belum diuji. Tes P99 Logistik mencakup kedua tabel Checkpoint. |
| Absenkan teman, Jadwal Outlet, Riwayat absen, Freelance Outlet, Panduan, Pengajuan saya, Perizinan, Banding, Kompensasi, Pengumuman | Belum diuji. Perlu akun dan data peran sintetis untuk tiap alur. |
| Rincian kartu ringkasan dan daftar dengan pesan kosong sendiri pada bagian Sisa untuk PM di DEV | Belum diuji sebagai bagian dari perubahan ini. Tabel dan keadaan kosongnya memakai jalur berbeda. |

### Lingkungan

Typecheck, lint, unit test dan build lokal lulus. Lint melaporkan tiga peringatan lama pada berkas referensi. Pengisian seed CK umum pada basis data jalur 3 yang sudah ada tertolak aturan izin pembelian. Tes tampilan P99 menggunakan data sintetis dan tetap bisa berjalan. Perangkat iPhone fisik, kamera dan GPS fisik, login Google, Staging serta CI GitHub belum diverifikasi dari sesi ini.

Regresi akhir lulus 62 tes Chromium 360 dan 27 tes WebKit 360. Unggah nyata Lapor kerusakan dan sinkronisasi Checkpoint P91 lulus setelah penyimpanan foto diaktifkan di jalur 3. Pemeriksaan visual akhir Checkpoint dan tabel kosong lulus 14 tes pada dua ukuran Chromium. Supabase lokal jalur 3 sudah dihentikan.
