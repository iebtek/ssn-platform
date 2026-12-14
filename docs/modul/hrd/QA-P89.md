# QA P89 · Revisi uji Alur 1 Putaran 1

Supabase lokal jalur 2 dan data sintetis. Layar utama diuji di Chromium 1280×720, Chromium 360×800 dan WebKit 360. Popup Verifikasi pengajuan juga diuji pada 360×520.

| Butir | Hasil lokal | Bukti |
|---|---|---|
| BUG-45 | Kedua kotak toleransi berjarak dan sejajar dengan selisih garis bawah ≤ 1 px | Tes `p89-bug45-jam-kerja` dan regresi simpan/batal `p50-jam-kerja` |
| BUG-46 | Nama lama diformat di daftar/rincian dan masih bisa dicari dengan spasi asli. Fokus tanpa edit tidak mengaktifkan Simpan. Enter memformat isi dan kiriman. | Tes `p89-nama` dan tiga contoh domain, ditambah ekspor dan slip pada `p54-periode-gaji` |
| BUG-47 | Kisi 12 bulan, bulan tanpa data, perpindahan tahun dan reset Semua bulan diuji. Regresi mencakup Riwayat absen, Periode gaji, Verifikasi dan tiga layar Seblak Berkah. | `p89-bulan`, `p47-riwayat-banding`, `p54-periode-gaji`, `p56-seblak-berkah` |
| BUG-48 | Judul, tahapan HP tertutup, ringkasan empat angka, tautan dan pengukuran Temuan lulus. Aksi Owner, HRD, Finance, dan kondisi tutup diperiksa. | `p89-gaji` dan `p54-periode-gaji` |
| BUG-49 | Kompensasi tetap punya pemilih penerima. Tombol Batal/Tolak sejajar pada HP. Escape mengembalikan fokus. Alasan kosong/spasi menahan Tolak. Kaki terlihat pada HP pendek. Popup shift Freelance menampilkan status dan alasan wajib. Owner bisa membuka Setujui dan Tolak. | `p89-popup` dan tangkapan sebelum/sesudah |
| BUG-50 | Empat panel, enam kondisi absensi, tautan baris, peringatan jadwal, warna foto kuning dan saran tutup tanpa jam diperiksa. Server mengelompokkan foto, temuan, pengganti, serta onboarding. | `p86-beranda-jadwal` dan `p89_rincian_beranda.test.sql` |
| BUG-51 | Latar Batalkan rencana sama persis dengan merah utama. Teks putih di kedua tema. Kontras tautan Beranda HRD 5,88 terang dan 6,85 gelap. | `p86-beranda-jadwal` dan tangkapan tombol aktif |

## Perbandingan dengan mockup

- Periode gaji, satu layar awal tanpa gulir. Baris Temuan yang terlihat utuh berubah dari 1 ke 5 pada 1280×720, dan dari 0 ke 3 pada 360×800. Mockup mengukur 4 dan 3. Aplikasi mencakup kerangka navigasi, status dan data sintetis. Kolom status tetap kedua saat tabel digeser.
- Beranda HRD. Perbandingan per bagian dicatat di DEV. Perbedaan yang diminta PM adalah Anjuran tutup tanpa jam. Nilai angka, tahun dan tanggal pada mockup adalah contoh.
- Dialog Jam kerja, pemilih bulan, formulir nama dan keputusan diperiksa di kerangka aplikasi. Form Jam kerja tetap menampilkan tanggal bersama, alasan, dan bilah tombol. Popup keputusan memuat bidang tambahan sesuai jenis data.

Tangkapan layar [QA P89](qa-screenshot/p89/) memuat tampilan terang dan gelap. Hanya data sintetis digunakan.

## Hasil pemeriksaan

- Typecheck, lint, tes unit dan build lulus. Tes unit mencatat 834 lulus dan 2 dilewati. Lint mencatat tiga peringatan lama pada contoh dokumentasi.
- Migrasi dari basis data kosong berhasil. Migrasi akses Owner P88 `20261221008803` berjalan sebelum agregat Beranda P89 pada pengujian awal, sewaktu nomor migrasinya masih `20261221009000`. pgTAP lulus 3.446 pemeriksaan dalam 90 berkas, termasuk 11 pemeriksaan agregat dan akses P89. Seed CK lama ditolak oleh pemeriksa Purchasing lokal. Tes P89 memakai data sendiri dan lulus tanpa seed itu.
- Playwright lulus 438 skenario unik di tiga konfigurasi browser, 3 dilewati. Putaran gabungan pertama mencatat 422 lulus dan 13 gagal. Dua belas kasus Seblak Berkah mencari pemilih bulan lama, dan satu kasus Rekap di WebKit sempat gagal membuka pemilih setelah pindah halaman. Penyesuaian pada kedua tes lulus dalam 18 uji terarah, termasuk tiga skenario simpan Freelance Owner.
- Owner membuka **Setujui** dan **Tolak** di popup P89. Tes P51 menyimpan jam pulang manual dan menolak shift terbuka lewat layar sebagai Owner. Tes SQL P51 juga membuktikan persetujuan dan pencatatan pelaku Owner. Putusan Rekap dan simpan Tunjangan/Penyesuaian lolos regresi P88/P55.
- Delapan skenario penerimaan yang mencakup ketujuh BUG gagal pada build awal, pada pemeriksaan yang dituju. Ukuran sebelum/sesudah dan tangkapan popup disimpan. Navigasi keyboard penuh di WebKit macOS memakai Option+Tab.

## Batas uji

Perangkat fisik, login Google, Staging dan Production tidak diuji. Tiga skenario Edge Periode gaji dilewati karena runtime Edge tidak dijalankan. Bukti awal ambang pagination memakai tes regresi Seblak Berkah dan Rekap gaji. Matriks revisi lokal di bawah merinci layar pemilih bulan dan perannya.

## Uji ulang CI 49169663886

Seluruh 87 kasus yang tercatat gagal pada percobaan pertama atau ulang masing-masing profil CI lulus di lokal. Paket terarah menjalankan 297 kasus di Chromium 360, Chromium 1280, dan WebKit 360 dengan Supabase dan Edge contoh. Hasilnya 279 lulus dan 18 dilewati sesuai profil. Termasuk di dalamnya pagination, saklar Pengaturan jadwal, pendaftaran, Wallet, keputusan Owner Freelance, laporan CheckPoint dan kedua tema Beranda CK. Cek tipe, lint, build dan 834 tes unit lulus, dengan dua tes unit dilewati dan tiga peringatan dokumentasi lama pada lint. Paket penuh CI berjalan setelah push.

## Uji ulang CI 49173037553

Klik saklar Pengaturan Seblak Berkah gagal sebelum perbaikan di Chromium dan WebKit 360. Sesudah perbaikan, klik biasa pada 360×640 dan 1280 mematikan saklar, mengunci bonus, dan menyimpan pengaturan. Alur pemilih bulan dan salinan bulan depan juga lulus. Sebanyak 27 tes P56 dan 12 kasus pagination P88 Seblak Berkah lulus di tiga profil browser. Bukti data sintetis tema terang ada pada [360 px](qa-screenshot/p89/seblak-berkah-pengaturan-360-terang.png) dan [1280 px](qa-screenshot/p89/seblak-berkah-pengaturan-1280-terang.png).

Migrasi Beranda HRD dipindah ke `20261221009002` untuk memberi urutan setelah migrasi P88 `20261221009001`. Reset lokal dengan P88 `b17b6327` berhasil dan 3.455 pemeriksaan SQL lulus. Seed CK lama masih ditolak oleh pemeriksa Purchasing lokal. Skenario saklar dan salin bulan lulus 25 kali di Chromium dan WebKit pada profil CI dan HP 360×640. Lima pengulangan varian HP dilewati di profil laptop.

## Verifikasi gabungan P88 4289a3c0

Reset Supabase lokal jalur 2 menerapkan `20261221009001_hrd_pertahankan_atribut_slip.sql` sebelum `20261221009002_hrd_rincian_beranda.sql`. Sebanyak 3.466 pemeriksaan SQL lulus, termasuk tes slip historis P88 dan ringkasan Beranda P89. Penjadwal slip lokal lulus dengan Edge lama dan baru, termasuk denda historis TF 2, TF 1 beku, dan Penyesuaian yang dicatat satu kali. Seed CK lama tetap ditolak oleh aturan Purchasing. Tes memakai fixture terpisah.

Cek tipe, lint, build dan 834 tes unit lulus. Dua tes unit dilewati dan lint mencatat tiga peringatan lama. Pada Chromium 360, Chromium 1280 dan WebKit 360, 182 kasus browser lulus. Satu varian HP 360×640 dilewati di profil laptop. Cakupan meliputi P56 lengkap, klik saklar pada tinggi 900 dan 640, simpan dan salin bulan, PDF slip, Edge Periode gaji, Beranda HRD, pagination Seblak Berkah, serta aksi Owner di Rekap, Penyesuaian dan Freelance. Pratinjau, perangkat fisik, login Google, Staging dan Production belum diuji.

## Revisi lokal atas 39031fd4

| Butir | Bukti yang diperiksa |
|---|---|
| BUG-50 · Outlet temuan | Dua catatan masuk dan pulang pada tanggal yang sama dihitung sebagai satu temuan di Outlet A setelah Crew pindah ke B. SQL memeriksa jumlah A/B, jumlah panel, hak akses dan bentuk data agregat. Browser membuka tautan A, memeriksa bulan, tab Perlu dicek dan filter Outlet pada permintaan, lalu menemukan baris Crew yang tepat. |
| BUG-46/49 · Penerima kembar | Tiga calon memiliki dua nama persis sama dan satu varian kapital/spasi. Label menampilkan ID saat nama bertabrakan dan menandai penerima saat ini. Ketiga opsi bisa diklik. Simulasi persetujuan memeriksa kiriman kosong untuk tetap, dan ID masing-masing saat ganti. Pemilih Yang tidak masuk mengirim ID yang diketuk. SQL memeriksa identitas awal setelah pindah Outlet, syarat calon, dan peran. |
| BUG-50 · Isi panel | Pada 360×800 dan 1280×720, data dengan 15 Outlet, nama panjang dan angka sampai 50.000.000 diuji tanpa teks terpotong atau gulir mendatar halaman. Kedua tautan di baris Pengajuan menuju filter yang benar. Uji HP memakai sentuhan. Periksa foto kuning, Outlet tanpa jadwal berindikator merah, dan Onboarding memakai satuan tugas. Perbandingan tiap bagian dengan mockup ada di DEV. |
| BUG-48 · Judul Aksi | Hanya Temuan menggunakan judul kolom Aksi yang terlihat. Tes kartu PO belum difakturkan dan Onboarding memeriksa judul untuk pembaca layar dan akses ke isi kartu. Uji CK juga mencakup Beranda, Faktur, Log Produksi dan Pembayaran. |
| BUG-46 · WA | Pesan pratinjau memakai panggilan rapi untuk pengisi nama dan mempertahankan teks templat. Tes menyandingkan pesan lengkap dan memeriksa bahwa jendela pengiriman belum dibuka. |

Build awal 39031fd4 gagal di enam kondisi yang dituju. Tautan Outlet lama belum ada, label penerima tidak unik, pilihan Crew kembar tidak dapat dibedakan, teks panel terpotong, kisi bulan kosong bila dibuka sebelum respons data, dan isi pratinjau WA memakai panggilan mentah. Uji Crew diulang sesudah alias fixture diperbaiki agar kegagalan awal benar-benar berasal dari opsi. Pemeriksaan lingkup Aksi juga gagal pada build awal karena judul CK ikut tampil.

### Matriks pemilih bulan

| Layar atau tab | Peran | Ambang dan panjang daftar |
|---|---|---|
| Periode gaji · Temuan | Owner, Manager, HRD, Finance | 7 baris tetap, tanpa pagination |
| Tunjangan/Penyesuaian | Owner, HRD | 25 / 26 / 117 |
| Transfer karyawan · TF 1 | Owner, Manager, Finance | 25 / 26 / 117 |
| Kompensasi | Owner, Manager, Finance | 25 / 26 / 117, Finance masuk ke tab Kompensasi pada Transfer karyawan |
| Laporan CheckPoint | Owner, Manager | 25 / 26 / 117 |
| Seblak Berkah · bulan aktif | Owner, Manager, HRD, Finance | 25 / 26 / 117 |
| Seblak Berkah · Pengaturan per Outlet | Owner, Manager, HRD, Finance | 25 / 26 / 117 |
| Seblak Berkah · Riwayat penerima | Owner, Manager, HRD, Finance | 25 / 26 / 117 |
| Seblak Berkah · Status Outlet | Owner, Manager, HRD, Finance | 25 / 26 / 117 |
| Verifikasi pengajuan | Owner, Manager, HRD | 25 / 26 / 117 pada bulan terpilih, serta Semua bulan |
| Pengajuan saya | Crew | 25 / 26 / 117 pada bulan terpilih, serta Semua bulan |
| Riwayat absen | Crew | 25 / 26 / 30 sesuai jumlah hari November |

`p89-matriks-bulan.spec.ts` memeriksa kisi 12 bulan, pilihan aktif, tahun sebelumnya dan berikutnya, bulan kosong sesuai aturan layar, serta Semua bulan di dua layar yang mendukung. Pada 25 baris, navigasi halaman tersembunyi. Pada 26 dan daftar panjang, tes mengukur lima kontrol saat dibuka dan sesudah digulir sampai terlihat. Tombol pertama dan terakhir diuji pada ukuran awal 25, lalu akhir diuji pada ukuran 50. Untuk 117 baris, halaman akhir menampilkan 17 baris pada kedua ukuran. Kasus 26 dan 30 menjadi satu halaman ketika ukuran diubah ke 50. Lebar halaman tetap sama dengan lebar layar. Rekap absen mengikuti cakupan P88. Pemilih Omzet Majoo dan Tanggal Merah merupakan acuan yang sudah memakai komponen ini.

Ketiga profil menuntaskan 35 kombinasi layar dan peran masing-masing. Uji ulang 105 kombinasi lulus setelah tes menegakkan batas jarak bawah 16 px dengan toleransi 0,5 px. [Data ukur per layar, peran dan profil](qa-screenshot/p89/revisi-39031fd4/ukuran-pagination.csv) memuat posisi vertikal, lebar dan tinggi setiap kontrol serta jarak dari bilah pagination ke batas bawah yang terlihat. Jarak negatif saat dibuka menunjukkan bilah ada di bawah area yang terlihat. Sesudah gulir, kelima kontrol terlihat utuh.

| Profil | Jumlah pengukuran awal + akhir | Jarak saat dibuka | Jarak sesudah gulir |
|---|---:|---:|---:|
| Chromium 360×800 | 186 + 186 | −327,50 sampai 447,50 px | 16 sampai 447,50 px |
| Chromium 1280×720 | 186 + 186 | −239,25 sampai 310,75 px | 16 sampai 310,75 px |
| WebKit 360×800 | 186 + 186 | −327,50 sampai 447,50 px | 16 sampai 447,50 px |

[Tangkapan revisi](qa-screenshot/p89/revisi-39031fd4/) memuat kalender dan halaman akhir pada ukuran 360 dan 1280 px untuk tiap layar bertabel. Periode gaji memiliki tangkapan kalender dan bukti Temuan pada tes tersendiri. Bukti tambahan memperlihatkan [dua tautan di HP](qa-screenshot/p89/revisi-39031fd4/revisi-beranda-tautan-360x800-terang.png) serta [pemilih penerima pada 360×520](qa-screenshot/p89/revisi-39031fd4/revisi-penerima-kembar-360x520-terang.png).

### Hasil browser dan cek kode

Paket terarah mencatat 272 lulus, 4 dilewati dan nol gagal. P56 mencakup klik saklar, simpan, salin bulan dan varian HP 360×640, dengan 29 lulus dan 1 varian HP dilewati di laptop. Benchmark opsional Beranda CK dilewati pada ketiga profil. Putaran penguat lulus 48 kasus, mencakup sentuhan pada pemilih nama kembar dan tautan di HP, Rekap P88, serta Seblak Berkah aktif, riwayat dan Status Outlet P88. Typecheck, lint, unit dan build lulus. Ada tiga peringatan dokumentasi lama pada lint.

### Data dan batas

Reset lokal menerapkan P88 `20261221009001` sebelum P89 `20261221009002`. pgTAP lulus 3.475 pemeriksaan dalam 90 berkas sesudah reset, termasuk 20 pemeriksaan P89. Pengulangan sebelum reset lulus di P89, tetapi dua berkas lama terganggu data yang tersisa dari tes browser. Reset mengembalikan basis uji bersih. Seed CK lama masih ditolak oleh pemeriksa Purchasing. Tes menggunakan fixture sintetis terpisah. Pengiriman WA dan transfer nyata, perangkat fisik, login Google, Staging dan Production tidak diuji. Stok Opname HP tetap ditangani C#1 di P88.

## Gabungan untuk publikasi 14 Des

- P88 `c7c980c4` masuk tanpa konflik. Reset Supabase jalur 2 menjalankan `20261221009001` sebelum `20261221009002`. pgTAP lulus 3.499 pemeriksaan di 90 berkas. Seed CK lama masih ditolak oleh aturan Purchasing. Tes CK memakai fixture masing-masing.
- Uji penjadwal P88 memakai Edge lokal lama dan baru. Cron, baca, tutup, arsip, denda historis TF 2, TF 1 beku, dan Penyesuaian tercatat sekali lulus.
- Paket browser P88 lulus 133 kasus dan melewati 2 uji matriks isian angka khusus Chromium pada WebKit. Pada tiga profil, Stok Opname lulus saat isi, kosong dan selesai. Dialog Atur Barang lulus pada Stok Opname dan Stok Terbuang. HRD dan Owner lulus menyimpan pulang dan menolak shift lain. Rekap, status foto, Maintenance, Tugas maintenance, pengajuan serta Seblak Berkah ikut diuji. Pembuka Rencana Produksi dan format angka lulus pada Chromium 360 dan 1280.
- Cek tipe, lint, unit dan build lulus. Lint mencatat tiga peringatan lama di dokumentasi. Pengujian menggunakan jalur 2 dan data contoh. Bukti publikasi diaudit di DEV.
- Paket browser gabungan P89 lulus 299 kasus dan melewati 4 varian sesuai profil. Kelima revisi, 105 kombinasi matriks bulan, P56 termasuk HP pendek, HP 360×520 pada popup penerima, dan Periode gaji dengan Edge lokal lulus. Bukti Temuan tetap 3 baris utuh di HP dan 5 baris di laptop.
- Total paket gabungan mencatat 432 lulus dan 6 dilewati. CI sesudah publikasi, perangkat fisik, dan layanan sungguhan berada di luar verifikasi lokal.

## Tinjauan kedua atas f5c77abf

| Butir | Bukti |
|---|---|
| 1 · Cakupan peringatan | Kasus HO, sebelum tanggal tercatat dan sesudah keluar memunculkan tiga temuan tambahan pada sumber lama. pgTAP memeriksa bahwa angka Beranda dan Periode sama dengan baris Rekap yang bisa dibuka, dan membandingkan sumber hitung selain satu angka peringatan serta tanda tutup. Tes domain yang memakai sumber SQL membandingkan hitungan sebelum dan sesudah. Dua Crew yang memiliki satu hari sah tetap masing-masing dibayar untuk satu hari. Riwayat HO yang punya TF 1 beku dan slip tetap terbaca tanpa penghitungan gaji baru untuk hari tertunda. |
| 2 · Agregat Beranda | Benchmark transaksi lokal dengan 60 Crew di enam Outlet, 31 hari penuh dan 3.720 kejadian. Jam baca disetel ke akhir bulan uji. Dua panggilan pemanasan diikuti tujuh pengukuran; fixture dan jam acuan sama di kedua versi. |
| 3 · Nama akun | Fixture nama kapital dan spasi berulang menghasilkan tulisan yang sama di bilah samping dan kepala menu akun. |
| 4 · Aturan Aksi | Design Hub memuat teks Owner 11 Des. Inventaris DEV mencatat penyimpangan pada kartu CK dan Data Karyawan. Tes kartu PO dan Onboarding memeriksa judul yang terbaca pembaca layar dan akses ke isi kartu. |
| 5 · Tampilan | Judul Temuan utuh di HP 360 px. Popup Tolak absen pada Periksa foto menampilkan ikon dan status kuning, dengan alasan tetap wajib. Tombol Batalkan rencana tetap merah utama saat diam dan menunjukkan perubahan warna saat hover pada dua tema. |

| Pengukuran Beranda | Minimum | Median | Maksimum |
|---|---:|---:|---:|
| f5c77abf | 2.200,5 ms | 2.222,9 ms | 2.537,5 ms |
| Satu pembacaan per agregat | 1.340,8 ms | 1.366,6 ms | 1.555,2 ms |

Median turun 38,5%. Kedua pengukuran mencatat 360 temuan, 3.720 foto dan enam grup gaji. Ini pengukuran PostgreSQL lokal dengan data sintetis, tanpa waktu jaringan atau render layar.

Pada build awal, tes nama akun, judul Temuan HP, hover dan status popup foto gagal pada pemeriksaan yang dituju. Ke-24 uji browser terarah lulus sesudah perbaikan. Ketiga pemeriksaan kesamaan angka SQL gagal pada versi awal, lalu lulus setelah revisi. pgTAP gabungan lulus 3.505 pemeriksaan. Reset menguji P88 `09001` lalu P89 `09002`. Seed CK lama masih ditolak oleh aturan Purchasing.

[Tangkapan tinjauan kedua](qa-screenshot/p89/tinjauan-kedua/) memuat nama akun, Temuan, popup foto, dan tombol pembatalan pada HP dan laptop di kedua tema. Seluruh 16 tangkapan ditinjau sebagai fixture sintetis.

Paket akhir pada Chromium 360 dan 1280 serta WebKit 360 mencatat 254 lulus dan satu dilewati sesuai profil. Cakupannya termasuk 105 kombinasi pemilih bulan, P56, keputusan foto dan Freelance, serta Periode gaji dengan Edge lokal. Cek tipe, lint, unit dan build lulus. Lint mencatat tiga peringatan dokumentasi lama. Uji penjadwal slip P88 lulus pada Edge lama dan baru, termasuk pembekuan TF 1 dan arsip. Uji P54 bersamaan membuktikan snapshot usang tetap ditolak saat absensi berubah dan Crew tetap bisa pulang tanpa deadlock.

CI setelah push, perangkat fisik, dan layanan produksi berada di luar verifikasi lokal. P88 yang direvisi C#1 berada di luar gabungan ini.

## Koreksi lanjutan atas 86538e62

### 1 · Temuan HP

Tes geometri pada build 86538e62 menemukan judul Status tertutup Aksi 85,9 px. Setelah koreksi, teks Status berjarak sekurang-kurangnya 6 px dari Temuan dan 15,5 px dari Aksi di Chromium dan WebKit 360×800, termasuk saat menggulir hingga baris terakhir. Fixture memuat hingga 1.234.567 pengajuan. Kedua kolom beku diperiksa, judul dan keterangan terpotong dapat diketuk untuk membaca isi, dan Aksi Banding membuka Verifikasi dengan filter periode dan jenis yang tepat. Ada 3 baris utuh pada HP dan 5 pada laptop. Kartu PO dan Onboarding ikut lulus regresi.

[Tangkapan Temuan HP terang](qa-screenshot/p89/koreksi-status/periode-gaji-360x800-terang.png) · [Gelap](qa-screenshot/p89/koreksi-status/periode-gaji-360x800-gelap.png) · [Setelah gulir](qa-screenshot/p89/koreksi-status/periode-gaji-setelah-gulir-360x800-terang.png) · [Setelah gulir gelap](qa-screenshot/p89/koreksi-status/periode-gaji-setelah-gulir-360x800-gelap.png) · [Laptop terang](qa-screenshot/p89/koreksi-status/periode-gaji-1280x720-terang.png) · [Laptop gelap](qa-screenshot/p89/koreksi-status/periode-gaji-1280x720-gelap.png).

### 3 · Hover tombol bahaya

Uji di build awal gagal karena tombol Batalkan rencana tidak mendapat bayangan saat hover. Sesudah koreksi, uji kedua varian di Chromium 1280 membandingkan latar terhadap `--primary` dan teks terhadap putih saat diam dan hover di kedua tema. Bayangan hanya muncul saat hover. Uji Jadwal juga menekan tombol normal dan memastikan pembatalan tetap berhasil. Profil sentuh melewati uji khusus hover dan tetap menjalankan alur pembatalan.

[Tombol laptop terang](qa-screenshot/p89/koreksi-status/batal-tombol-aktif-1280-terang.png) · [Gelap](qa-screenshot/p89/koreksi-status/batal-tombol-aktif-1280-gelap.png) · [Tombol HP terang](qa-screenshot/p89/koreksi-status/batal-tombol-aktif-360-terang.png) · [Gelap](qa-screenshot/p89/koreksi-status/batal-tombol-aktif-360-gelap.png). Kesepuluh tangkapan menggunakan data contoh.

### 2 · Waktu Periode gaji dan arsip

Benchmark PostgreSQL lokal memakai 60 Crew, 6 Outlet dan 3.720 kejadian sepanjang 31 hari, sebanding dengan benchmark Beranda. Kedua versi diuji dengan data dan skrip yang sama. Dua panggilan pemanasan diikuti tujuh sampel. Baca dan tutup mengukur pemanggilan `hrd_p54_sumber` dan `hrd_p54_tutup` berturut-turut, termasuk validasi tanda dan revisi slip pada jalur tutup. Tiap penutupan dijalankan dengan rollback agar sampel berikutnya dimulai dari periode terbuka. Fixture tutup memakai snapshot sintetis dan waktu ukur mencakup perjalanan psql lokal tanpa HTTP atau render browser.

| Operasi | Median 86538e62 | Median koreksi | Perubahan |
|---|---:|---:|---:|
| Baca terbuka | 5.468,2 ms | 4.645,7 ms | −15,0% |
| Baca tertutup | 1.212,9 ms | 867,8 ms | −28,5% |
| Baca lalu tutup | 13.820,4 ms | 14.692,0 ms | +6,3% |

Kedua versi menampilkan 360 temuan pada fixture benchmark. Optimasi mengurangi kerja baca. Alur baca lalu tutup lebih lambat pada sampel ini dan masih menjalankan pemeriksaan ulang sumber di jalur penutupan.

pgTAP lulus 3.510 pemeriksaan di 90 berkas. Regresi arsip menguji peringatan tersimpan 7 dan hasil Rekap 1. Respons berubah pada angka itu. Pembayaran dan slip resmi terbaru masuk melalui overlay, sedangkan semua bidang lain pada respons serta seluruh baris arsip tersimpan tetap identik. Cek sumber terbuka memeriksa hari HO dan di luar masa kerja, nominal, tanda sumber asli serta slip. Reset menerapkan P88 `09001` sebelum P89 `09002`. Seed CK lama masih ditolak aturan Purchasing.

Regresi akhir lulus 124 kasus di Chromium 360 dan 1280 serta WebKit 360. Dua varian hover dilewati pada profil sentuh. Cakupannya termasuk Periode gaji dengan Edge lokal, slip, Beranda HRD, Aksi kartu CK/Data Karyawan, Stok Opname, Log Produksi, dan Faktur. Penjadwal slip P88 lulus pada Edge lama dan baru. Uji tutup bersamaan menolak tanda usang tanpa menghalangi Crew pulang. Cek tipe, lint, unit dan build lulus. Lint mencatat tiga peringatan dokumentasi lama. CI, perangkat fisik dan layanan produksi belum diuji.

## Tindak lanjut teknis atas bee6b272

### Lebar Periode gaji sebelum navigasi

Tes `p89-gaji.spec.ts` kini mengukur selisih `scrollWidth - clientWidth` pada elemen utama setelah tabel Periode gaji dimuat. Di HP, tes mengulang pengukuran setelah gulir saat URL masih Periode gaji, sebelum mengetuk Aksi Banding. Batasnya 1 px. Tes tetap memeriksa geometri kolom, ketukan untuk membuka teks, URL Verifikasi pengajuan yang sudah difilter, dan lebar elemen utama setelah navigasi. Lulus 3 dari 3 profil. Temuan terlihat utuh 3 baris di Chromium dan WebKit 360×800 dan 5 baris di Chromium 1280×720.

### Pengukuran terpisah baca dan tutup Periode gaji

Pengukuran berikut memakai kode dan migrasi `bee6b272` di proyek Supabase Docker sekali pakai dengan port loopback tersendiri. Fixture satu bulan berisi 60 Crew, enam Outlet, 31 hari, 3.720 kejadian, dan 360 temuan. Setiap Crew memiliki 25 hari sah. Jam dan tarif contoh menyediakan data untuk menghitung snapshot 60 orang. Fixture awal tidak memuat slip atau transfer resmi. Arsip yang dibuat oleh akun sintetis untuk bulan uji dibersihkan di proyek ini antarpercobaan. Jalur dan layanan C#3 tidak dipakai.

Jalur SQL mengukur satu pernyataan pada satu waktu melalui `psql`, dengan JIT dimatikan seperti pengukuran sebelumnya. Jalur HTTP memanggil Edge lokal tanpa perubahan. Permintaan **tutup** mencakup baca sumber awal, hitung snapshot, RPC tutup, dan baca ulang yang dikembalikan Edge. Permintaan **baca ulang tertutup** setelahnya berdiri sendiri. Jumlah ujung ke ujung menjumlahkan tiga durasi permintaan per putaran. Satu putaran pemanasan per jalur dikeluarkan dari median dan maksimum. Batas 15 detik berlaku pada tiap panggilan RPC dari Edge. Total beberapa panggilan tidak tunduk pada satu batas 15 detik.

| Operasi | Median (ms) | Maksimum (ms) | Sampel | Gagal |
|---|---:|---:|---:|---:|
| SQL · `hrd_p54_sumber` terbuka | 5.336,9 | 6.049,8 | 7 | 0 |
| SQL · `hrd_p54_tutup` | 9.963,7 | 11.249,1 | 7 | 0 |
| SQL · baca ulang tertutup | 906,3 | 1.063,9 | 7 | 0 |
| SQL · jumlah baca terbuka + tutup | 15.226,9 | 16.398,6 | 7 | 0 |
| Edge HTTP · baca terbuka | 4.684,3 | 5.661,2 | 7 | 0 |
| Edge HTTP · tutup, termasuk baca ulang internal | 12.483,8 | 13.198,7 | 7 | 7 |
| Edge HTTP · baca ulang arsip fixture yang ditutup lewat SQL | 896,9 | 993,4 | 7 | 0 |
| Edge HTTP · seluruh alur berhasil | — | — | 0 | 0 |
| Edge HTTP · jumlah baca terbuka + tutup yang gagal | 17.779,4 | 18.298,2 | 7 | 7 |

**Timeout terverifikasi pada HTTP tutup.** Ketujuh sampel dan satu pemanasan mendapat HTTP 502. Log PostgreSQL mencatat delapan pembatalan `statement timeout` pada pernyataan PostgREST `hrd_p54_tutup`. Pengaturan lokal bawaan `authenticator` adalah 8 detik. Statistik PostgreSQL memperlihatkan satu baca sumber awal selesai pada permintaan tutup, dengan median 4.443,8 ms dan maksimum 5.133,4 ms. RPC tutup dibatalkan sebelum bisa menyimpan arsip. Batas 15 detik per RPC di Edge tidak tercapai pada percobaan ini. Median dan maksimum HTTP tutup pada tabel adalah waktu hingga 502. Seluruh alur HTTP tidak selesai karena langkah tutup gagal. Ukuran baca HTTP tertutup berasal dari uji terpisah pada arsip fixture yang berhasil dibuat lewat SQL. Klien pengukuran menunggu hingga 65 detik per permintaan untuk mengamati respons. Aplikasi, batas waktunya, migrasi, dan akses memakai konfigurasi semula.

Dibanding acuan `86538e62` pada tabel sebelumnya, median SQL buka 5.336,9 ms dibanding 5.468,2 ms, baca tertutup 906,3 ms dibanding 1.212,9 ms, dan jumlah baca-tutup 15.226,9 ms dibanding 13.820,4 ms. Acuan mengukur gabungan baca-tutup dengan payload arsip kecil. Pengukuran ini menutup dengan snapshot hitung 60 orang dan menjumlahkan dua pengukuran pernyataan yang terpisah, sehingga perbandingan gabungan bersifat indikatif. Acuan belum mengukur tutup tersendiri atau Edge HTTP.

[CSV sampel sintetis](qa-screenshot/p89/p54-waktu-lokal-bee6b272.csv) memuat waktu tiap panggilan, status HTTP, dan statistik RPC yang selesai. Sampel 0 adalah pemanasan. Tidak ada pengukuran pada Staging atau Production.

## Integrasi main 3bed22e0 setelah P88

Reset lokal jalur 2 menerapkan `08800`, `08801`, `08802`, `08803`, `09001`, lalu `09002` dan selesai. Definisi `08802` cocok dengan main. Pemeriksaan katalog PostgreSQL mengonfirmasi pembungkus lama tidak ada. Seed CK lama masih ditolak aturan Purchasing setelah reset, dan tes memakai fixture terpisah.

Sebanyak 3.533 pemeriksaan pgTAP di 90 berkas lulus. Tes Tutup P54 dan P58 memeriksa sekali baca sumber baik tanpa slip maupun dengan revisi slip. Paket browser lulus 221 kasus di Chromium 360 dan 1280 serta WebKit 360. Satu skenario khusus HP 360×640 dilewati di laptop. Temuan Periode gaji, tutup dan baca arsip, Beranda, Seblak Berkah, dan slip termasuk dalam regresi. Penjadwal slip P88 lulus dengan Edge lama dan baru. Uji P54 bersamaan menolak tanda usang, tanpa deadlock dan tanpa menghalangi Crew pulang. Cek tipe, lint, unit dan build lulus. Lint mencatat tiga peringatan dokumentasi lama.

### Benchmark Tutup 60 Crew

Proyek Supabase dan Edge localhost sekali pakai memuat 60 Crew, enam Outlet, 31 hari, 3.720 kejadian, 360 temuan, dan 25 hari sah per Crew. Fixture memakai tarif dan jam contoh tanpa slip atau transfer resmi. Benchmark menghitung snapshot 60 orang, memvalidasi arsip, dan membersihkan hanya arsip fixture antarpercobaan. Satu pemanasan dikeluarkan dari ringkasan tiap jalur. Pengaturan timeout dan hak akses tetap mengikuti bawaan lokal. Baca dan tutup memakai kode hasil merge. Pengukuran SQL memakai pencacah per transaksi. Statistik Edge mencatat selisih jumlah pemanggilan sumber di seluruh permintaan HTTP.

| Operasi | Median (ms) | Maksimum (ms) | Lulus / sampel | Panggilan sumber |
|---|---:|---:|---:|---:|
| SQL · baca terbuka | 5.130,2 | 5.133,4 | 2/2 | 1 |
| SQL · Tutup | 5.079,4 | 5.090,7 | 2/2 | 1 |
| SQL · baca tertutup | 897,4 | 898,1 | 2/2 | 0 |
| Edge HTTP · baca terbuka | 4.206,7 | 4.722,7 | 7/7 | 1 |
| Edge HTTP · Tutup | 9.250,7 | 9.875,9 | 7/7 | 2 |
| Edge HTTP · baca ulang tertutup | 827,5 | 847,2 | 7/7 | 0 |
| Edge HTTP · seluruh alur | 14.277,8 | 15.434,4 | 7/7 | — |

Tujuh permintaan Tutup memberi HTTP 200 dan menyimpan 60 hasil dengan 25 hari sah per Crew. PostgreSQL mencatat satu panggilan `hrd_p54_tutup` per permintaan HTTP, dengan median 4.200,3 ms dan maksimum 4.486,4 ms. Satu panggilan `p54_masukan` terjadi di RPC Tutup, dibuktikan oleh pencacah SQL per transaksi. Hitungan dua pada HTTP Tutup mencakup satu pada baca awal Edge dan satu di RPC Tutup. Baca arsip internal sesudahnya tidak memanggil `p54_masukan`. Tidak ada timeout pada putaran ini.

Pada fixture sebelum integrasi, HTTP Tutup gagal 7/7 karena batas pernyataan PostgreSQL lokal 8 detik. Sesudah integrasi, median SQL Tutup turun dari 9.963,7 ms menjadi 5.079,4 ms. Baca periode 60 Crew masih memerlukan median HTTP 4.206,7 ms dan maksimum 4.722,7 ms. Ini jalur baca yang sudah menjadi catatan lama di main dan tidak dikerjakan pada integrasi ini. Dua lingkungan mengukur fixture sebanding. Hasil lapangan serta CI cabang setelah push belum diuji.

[CSV sampel gabungan](qa-screenshot/p89/p54-waktu-lokal-3bed22e0.csv) menyimpan durasi, status, dan pencacah. Sampel 0 adalah pemanasan. Supabase jalur 2 dan proyek benchmark sudah dihentikan.
