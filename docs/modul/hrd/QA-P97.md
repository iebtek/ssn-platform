# QA P97 · Akses Crew dan Lapor kerusakan

## Hasil lokal

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus. Lint melaporkan tiga peringatan lama pada berkas referensi.
- Unit `areaPeran` pada kode awal menghasilkan 4 gagal dan 11 lulus. Sesudah perubahan, 15 lulus.
- pgTAP P97 pada skema awal menghasilkan 13 gagal dan 5 lulus. Sesudah migrasi, 18 lulus. Regresi terkait P36, P37, P46, P47, P49 dan P97 lulus 322 pemeriksaan. Cadangan lokal sempat belum memuat migrasi P91. Angka ini diambil setelah migrasi P91 disinkronkan.
- Playwright pada versi Lapor kerusakan lama gagal menemukan tombol tambah di kepala halaman. Tes yang sama memeriksa form hanya muncul di dialog, Outlet awal sama dengan filter, tombol Simpan memerlukan isian, Batal mengembalikan fokus, dan aksi di keadaan kosong membuka popup.

- Total Playwright terkait lulus 29 skenario di Chromium 360, Chromium 1280, dan WebKit 360. Satu pembanding Supplier dilewati pada WebKit karena pembanding dijalankan pada Chromium di kedua ukuran.

## Bukti kriteria akses

| Kriteria | Bukti |
|---|---|
| Owner dengan dan tanpa tautan | Unit memeriksa seluruh grup. Playwright membuka Absen dan Pengajuan dari sidebar, Jadwal dari pencarian, serta enam tautan langsung untuk Owner tanpa tautan. |
| Manager dan HRD tertaut | Unit memeriksa ada atau tidaknya menu menurut tautan. Playwright membuka Absen dan Pengajuan sebagai Manager tertaut. pgTAP memeriksa data Absen pribadi Manager dan HRD. |
| Pengajuan pribadi dan foto | pgTAP memeriksa bahwa Manager bisa mengajukan izin sendiri, hanya membaca daftar pribadinya, dan hanya mengunggah bukti ke folder akun sendiri. |
| Persetujuan sendiri | pgTAP membuktikan persetujuan sendiri ditolak dan pemeriksa lain masih dapat menyetujui. |
| Hak peran lain serta Kompensasi | Unit dan regresi pgTAP memeriksa Crew, hak Kompensasi, dan penolakan terhadap peran yang tidak mendapat akses baru. |

## Bukti tampilan dan aksi Lapor kerusakan

- Regresi P36 dan P91 mengunggah foto asli sintetis, menyimpan laporan Crew dan Owner, memuat ulang daftar dan memeriksa pembatasan outlet. Tes P36 juga menjalankan alur lanjutan Maintenance.
- Tangkapan disimpan di [folder p97](qa-screenshot/p97/). Masing-masing keadaan terisi, kosong dan popup tersedia di lebar 360 dan 1280, terang dan gelap.
- Aksi simpan menghasilkan satu pesan pada daftar. Galat dikirim ke kotak pesan dalam popup. Validasi dan unggah menggunakan komponen yang sudah dipakai sebelum perubahan.
- Uji lokal memakai akun dan data sintetis. Login Google sungguhan, kamera/GPS perangkat asli, dan status deploy Staging belum diuji di sesi ini. Pengujian lengkap dan peninjau kedua menunggu proses PM dan CI cabang.

### Pagination pada tinggi 720 px

| Baris | Pengujian | Chromium 360 | Chromium 1280 | WebKit 360 |
|---|---|---|---|---|
| 25 | Buka, 25 baris data, pagination tidak muncul | Lulus | Lulus | Lulus |
| 26 | Buka, gulir mentok, pilih 50, periksa halaman terakhir | Lulus · 16 px | Lulus · 16 px | Lulus · 16 px |
| 117 | Buka, gulir mentok, pilih 50, ke halaman ketiga dengan 17 baris | Lulus · 16 px | Lulus · 16 px | Lulus · 16 px |

Pada 26 dan 117 baris, kelima kontrol pagination terlihat utuh di awal, sesudah gulir mentok, dan pada halaman terakhir. Angka menunjukkan jarak dari dasar pagination ke dasar wadah gulir. Pengukuran terlampir sebagai JSON di hasil Playwright.

### Pembanding Supplier

Dibuka berdampingan lewat tes Chromium pada 360 dan 1280. Judul segaris di tepi kiri. Posisi atas judul laporan 4 px lebih tinggi di HP dan 2 px lebih rendah di laptop. Lebar cari sama, 160 px di HP dan 224 px di laptop. Cari dan Kolom berada di satu baris, dan tepi kiri cari serta tabel sejajar dalam tiap halaman. Tepi bawah pagination sama pada kedua layar, di y=704 pada HP dan y=696 pada laptop. Bilah cari dan tabel laporan bergeser ke dalam kartu sesuai mockup, dengan jarak kiri 16 px di HP dan 24 px di laptop.

### Perbandingan dengan gambar mockup

| Bagian | Hasil cek dan perbedaan |
|---|---|
| Judul dan tombol | Nama dan posisi sama, termasuk tombol merah rata kanan pada baris kedua HP. Aplikasi memakai breadcrumb Crew serta navigasi, lonceng, dan pengubah tema yang aktif. |
| Kartu dan filter | Judul kartu, cari, chip Outlet, dan Kolom tersedia. Lebar cari HP mengikuti BilahFilter aktif. Ujung placeholder lebih pendek secara visual dibanding gambar mockup. |
| Kolom dan status | Urutan kolom serta ikon mata sama. Lebar kolom, tinggi baris, jarak sel, dan nomor KR mengikuti TabelCK dan data aktif. Status memakai ikon dan warna aplikasi. |
| Popup | Struktur kepala, Outlet, Lokasi, Aset, Deskripsi, foto, serta Batal dan Simpan sama. Perbedaan pada lapisan belakang, ikon X pada Batal, dan tinggi pemilih mengikuti dialog dan tombol aktif. |
| Kosong | Ilustrasi, judul dan tombol berasal dari IsiTabelKosong. Tinggi kartu mengikuti tinggi ruang isi saat tabel pendek. |
| HP | Nomor beku, Status urutan kedua, Aksi di kanan. Bagian lain digeser di area tabel. Tombol Batal dan Simpan berdampingan. |

Warna dicek terhadap token terang dan gelap di `packages/ui/src/theme.css`. Detail laporan memakai halaman baca saja dan tautan kembali, seperti yang diminta brief.

## Peninjauan kedua · Kantor Pusat

Tiga tes Playwright baru gagal pada build awal karena pesan khusus Kantor Pusat belum tampil. Tes memakai akun Owner, Manager, dan HRD yang benar-benar tertaut ke Kantor Pusat di database lokal. Masing-masing memeriksa satu layar (Absen, Riwayat absen, atau Jadwal), satu pesan, dan tidak ada tombol Coba lagi untuk penolakan ini.

Setelah perbaikan, 30 tes Playwright terkait lulus di Chromium 360, Chromium 1280, dan WebKit 360. Alur Crew P36 memeriksa nama outlet tunggal pada chip dan lokasi popup, lalu mengunggah foto dan menyimpan laporan. Penjaga P14z memuat respons sintetis, memastikan tombol Lapor kerusakan aktif, dan memastikan bilah bawah tidak muncul.

pgTAP peninjauan mencatat satu kegagalan sebelum migrasi tambahan, yaitu Manager masih dapat menolak pengajuan sendiri. Sesudah migrasi, seluruh 24 kasus P97 dan 224 kasus regresi pengajuan, Absensi, riwayat, serta jadwal lulus. Ini mencakup penolakan persetujuan sendiri oleh Manager dan HRD, penolakan pengajuan sendiri oleh Manager, Kompensasi Manager, dan akses Absensi Kantor Pusat. Unit menu lulus 15 dari 15. Typecheck, lint, tes, dan build lulus dengan tiga peringatan lint lama.


## Pengulangan setelah CI 49642940224

- Sebelum perbaikan, ketiga profil gagal menemukan tabel Payslip saya untuk akun Owner tanpa tautan. Setelah fixture memakai Owner tertaut, seluruh pengukuran Payslip saya pada 25, 26, dan 117 baris lulus untuk semua peran yang tercakup.
- Tes matriks P51 awal gagal karena ekspektasi Jadwal masih lama. Setelah ekspektasi Jadwal Crew mengikuti Q7, asersi rute membuktikan bahwa Freelance sempat ikut terbuka untuk Owner. Sesudah penjaga diperbaiki, matriks lulus. Tes URL langsung memeriksa penolakan Owner dan Manager tertaut serta HRD. Crew tetap bisa membuka pintasan dan menggunakan daftar.
- Typecheck, lint, tes proyek, build, dan 15 unit menu lulus. Playwright mencatat 49 lulus dan 2 dilewati sesuai cakupan profil, ditambah 2 tes Freelance lulus di Chromium 360. Dua skenario Checkpoint yang timeout di CI lulus di ketiga profil lokal. Hasil ulang di GitHub Actions masih perlu diverifikasi.


## Pengulangan setelah CI 49650091226

Log lengkap menunjukkan satu tes gagal pada WebKit 3/3 setelah dua percobaan. Tes antrean Checkpoint mereproduksi timeout secara lokal ketika fixture lama dipaksa membuka IndexedDB kosong sebelum halaman. Sesudah fixture diperbaiki, 24 tes Checkpoint lulus di Chromium 360, Chromium 1280, dan WebKit 360. Tes yang gagal di CI dan tes ganti akun masing-masing lulus lima kali lagi di WebKit 360. Typecheck, lint, tes proyek, dan build lulus. Penyebab persis timeout pada runner GitHub belum terbukti karena log hanya menunjukkan timeout saat tes berakhir.


## Keputusan Owner · kartu kosong Absensi

Empat tes render gagal pada build lama karena kartu belum tampil. Setelah perbaikan, 18 tes P97 lulus di Chromium 360, Chromium 1280, dan WebKit 360. Tes memeriksa judul dan catatan untuk Kantor Pusat di tiga halaman, tautan Absen yang benar-benar membuka Pengajuan saya, dan kartu Absen tanpa catatan atau tautan untuk akun belum tertaut. Kartu tidak memunculkan peringatan merah. Pemeriksaan pgTAP P97 lulus 24 kasus, termasuk penolakan Absensi Kantor Pusat. Typecheck, lint, tes proyek, dan build lulus. Lint melaporkan tiga peringatan lama di berkas referensi.

| Keadaan | Laptop 1280×720 terang | HP 360×720 terang |
|---|---|---|
| Absen Kantor Pusat | [Laptop](qa-screenshot/p97/absen-kantor-pusat-1280-terang.png) | [HP](qa-screenshot/p97/absen-kantor-pusat-360-terang.png) |
| Riwayat absen Kantor Pusat | [Laptop](qa-screenshot/p97/riwayat-absen-kantor-pusat-1280-terang.png) | [HP](qa-screenshot/p97/riwayat-absen-kantor-pusat-360-terang.png) |
| Jadwal Kantor Pusat | [Laptop](qa-screenshot/p97/jadwal-kantor-pusat-1280-terang.png) | [HP](qa-screenshot/p97/jadwal-kantor-pusat-360-terang.png) |
| Absen belum tertaut | [Laptop](qa-screenshot/p97/absen-belum-tertaut-1280-terang.png) | [HP](qa-screenshot/p97/absen-belum-tertaut-360-terang.png) |

Tangkapan diperiksa satu per satu. CI cabang dan perangkat fisik belum diperiksa untuk revisi ini.

## CI main #49668373692 · tes P99 setelah gabung

Pada build 564def54 dengan tes P99 lama, dua kasus gagal di Chromium 360. Payslip menampilkan pesan akun belum tertaut sebelum tabel dimuat. Laporan outlet ini menampilkan tombol Filter Outlet, sementara tes menunggu combobox dari formulir lama.

Dengan build aplikasi yang sama dan tes P99 yang disesuaikan, kedua kasus lulus di Chromium 360, Chromium 1280, dan WebKit 360. Pemeriksaan posisi ilustrasi dan teks saat tabel digeser, daftar terisi 25/26/117 baris, halaman terakhir, serta pencarian Lapor kerusakan tetap berjalan. Total 68 Playwright lulus dari P99, P97, dan P91 alur 4. Satu pembanding Supplier khusus Chromium dilewati di WebKit. Semua 24 pgTAP akses P97, typecheck, lint, tes proyek, dan build lulus. Lint melaporkan tiga peringatan lama. Hasil CI sesudah push belum diketahui.
