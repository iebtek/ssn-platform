# QA P37 · Pengajuan M2

Semua bukti memakai data fiktif di jalur lokal 2. Pola layar mengacu pada bagian M2 mockup HRD v3 dan Pengaturan Wallet v3. Uji integrasi memakai menu dan rute resmi P35.

| Kriteria | Hasil dan bukti |
|---|---|
| Izin dan kuota ditegakkan di server | Lulus. SQL memeriksa Sakit H+2, hari ketiga dengan dan tanpa bukti, Izin pribadi lewat H+1, penanda Mendadak H-1, rentang sah, dan kuota yang mulai ulang saat berganti bulan. Tes domain juga memeriksa waktu masuk/pulang dan tenggat Banding. |
| Akses per peran dan bukti privat | Lulus untuk batas akses P37. Crew lain tidak dapat membaca pengajuan maupun menandatangani tautan bukti. HRD dan pengaju dapat mengakses bukti sesuai kebijakan; Manager tidak dapat mengakses foto kesehatan. Hak Manager memverifikasi mengikuti keputusan T1, dicatat di DEV. |
| Kompensasi dan transfer | Lulus. SQL menerima SPV dan Wakil SPV aktif serta menolak Staff, SPV nonaktif, Wakil SPV yang sudah keluar, pengajuan lintas outlet atau ganda, dan transfer sebelum persetujuan atau tanpa bukti. Owner dan Manager bisa membaca daftar Finance. Hak transfer khusus Finance. |
| Akun Wallet outlet dan regresi supplier | Lulus dengan Wallet tiruan. Lima pemilih memisahkan akun outlet dari akun supplier. Kategori induk Beban Karyawan dipakai; kategori hilang menghentikan pencatatan. SQL menguji klaim tunggal, dan simulasi respons putus menguji pencocokan tanpa POST kedua. |
| Pemberitahuan dalam aplikasi | SQL memeriksa pengajuan baru kepada tiga peran pemeriksa, putusan dan transfer kepada pengaju, serta penolakan panggilan fungsi internal oleh klien. Alur browser mengirim izin, membuka Verifikasi dari lonceng HRD, menolak izin, lalu membuka dan menandai kabar hasil dibaca dari lonceng Crew. |
| Data M4/M5 | Pengajuan tersimpan di aplikasi. Tidak ada operasi tulis Sheet. Pembacaan oleh M4/M5 dan retensi setelah tutup periode belum teruji. Panel absen dan cek jadwal mengikuti batas brief. |

## Tinjauan kedua

| Kasus | Bukti regresi |
|---|---|
| POST timeout sebelum Wallet menyimpan | Wallet tiruan tidak menyimpan POST pertama. Saat pencocokan gagal, jumlah POST tetap satu. Sesudah pencocokan berhasil dengan hasil kosong, percobaan berikutnya menyimpan tepat satu pengeluaran. SQL memeriksa bahwa Coba lagi mempertahankan pencocokan dan memulihkan jatah POST. |
| Wallet menyimpan sebelum respons putus | Wallet tiruan mengembalikan catatan yang sama lewat pencocokan, dengan satu POST dan satu pengeluaran. |
| Edge berhenti setelah mengambil klaim | SQL memajukan waktu kedaluwarsa klaim lalu memeriksa bahwa pekerja baru memperoleh klaim dengan pencocokan dan jatah POST. Respons terlambat dari pekerja lama tidak membebaskan klaim baru. |
| Rentang tanggal | RPC menerima 31 hari termasuk kedua tanggal dan menolak 32 hari serta rentang hingga 2099 dengan pesan yang sama. |
| Hierarki kategori | Wallet tiruan memakai bentuk OpenAPI tanpa `parentId` untuk `customCategory: false`. Kategori dengan nama sama tanpa penanda hierarki membuat pencatatan gagal sebelum POST. Subkategori saja tetap menghasilkan kategori induk hilang. |

Putaran revisi lulus lint, typecheck, build, dan 676 tes unit dengan 4 dilewati. Suite SQL dari skema bersih lulus 2.206 pemeriksaan dalam 57 berkas. Chromium 360 lulus 27 tes, terdiri dari 18 tes Wallet P37/P14c-3/P14c-5 dan 9 tes alur pembayaran P14c-1. Pengujian memakai Wallet tiruan.

## Perbaikan CI 48421327264

- `uji-bersamaan.mjs` mereproduksi galat fungsi foto P37 saat database sumber masih memakai nama kebijakan awal. Setelah database QA lokal dibangun ulang dari nol dengan awalan `hrd_`, skrip yang sama lulus. Saldo dua Faktur bersamaan berubah dari 70 menjadi 75. Uji antrean Wallet tiruan lulus untuk klaim tunggal, respons putus tanpa pencatatan ganda, dan batas pengulangan 429/500.
- `supabase test db` lulus 2.208 pemeriksaan dalam 57 berkas. Dua asersi baru membaca `storage.objects` langsung untuk membuktikan bahwa pengaju melihat bukti sendiri dan Crew lain tidak melihatnya.
- `uji-fixture.mjs` melaporkan 44 kasus stok dan 80 kasus database lulus, masing-masing dengan 2 dilewati. Lint, typecheck, unit, dan build juga lulus.

## Perbaikan browser CI 48424428159

CI mencatat 19 gagal setelah retry. Enam kasus Pengaturan Wallet memakai RPC tiruan lama. Enam penjaga bilah tidak memuat konteks P37. Tujuh tes lonceng baca-saja melihat pemberitahuan pribadi dari database bersama. Fixture diselaraskan dengan RPC aktif dan pemeriksaan payload, ukuran bilah, serta akses baca-saja tetap dijalankan.

Laporan CI juga mencatat lima kasus yang lulus saat retry. Satu di antaranya adalah lonceng Finance. Empat lainnya adalah aksesibilitas daftar, Acuan Packing, alur satu hari Manager, dan benchmark P9d yang tercatat pada WebKit. Suite di runner memakai dua worker dengan beban awal 22,75 pada 8 CPU dan selesai dalam 44,9 menit.

Playwright terarah setelah perbaikan mencatat 51 lulus di Chromium 360/1280 dan WebKit 360. Tiga penjaga ukuran bilah dilewati di WebKit sesuai cakupan yang sudah ada dan lulus di kedua Chromium. Lint, typecheck, unit, dan build lokal lulus.

Ulangan WebKit terpisah kembali menemukan komposisi kosong atau pemuatan katalog Acuan Packing yang belum selesai pada P11c dan tombol Acuan Baru yang nonaktif pada P11l. Saat diagnosis P11l, permintaan katalog `ck_stok_saldo` mengembalikan HTTP 500 dan log database lokal mencatat `statement timeout`. P9d dilewati sesuai aturan benchmark khusus Chromium. Kedua kasus Acuan masih terbuka.

Audit aksesibilitas WebKit juga sempat melaporkan wadah tabel yang belum bisa difokuskan. Tes akses kini menunggu tabel Data Karyawan selesai memuat sebelum menjalankan audit dengan aturan yang sama. Ulangan terarah lulus satu kali.

## Perbaikan browser CI 48435112232

Run mencatat 1.333 lulus, satu kasus P11c yang lulus saat retry, dan satu galat luar tes saat handler `ck_pembeli` masih aktif. `memuat-ck`, P11l, P5, dan P8b tercantum pada daftar tes terlama dan lulus pada percobaan pertama.

P11c sekarang menunggu katalog bahan dan satuan sebelum membuka komposisi setelah muat ulang. Pemeriksaan bahan tersimpan tetap lewat tabel Komposisi. Di database jalur 2 yang dibuat dari nol, WebKit lulus 3/3 tanpa retry. Tes Pembeli dan keseragaman daftar menunggu handler aktif saat teardown dengan `behavior: "wait"`.

Chromium HP lulus untuk P11c. Tes Pembeli dan keseragaman daftar lulus 4/4 pada Chromium 360 dan 1280. Lint, typecheck, unit, dan build lulus.

## Setelah P36 masuk main

- Seluruh migrasi P35, P37, dan P36 terpasang pada database lokal kosong. Suite SQL lulus 2.288 pemeriksaan dalam 59 berkas.
- `scripts/ck/uji-bersamaan.mjs` lulus dari skema yang sama. Dua Faktur mengubah saldo 70 menjadi 75. Antrean Wallet tiruan lulus pada klaim tunggal, pemulihan tanpa pencatatan ganda, dan batas percobaan 429/500.
- Typecheck, lint, dan build lulus. Tes unit mencatat 679 lulus dan 4 dilewati. Tiga belas tanda tangan RPC P37 cocok dengan tipe yang dibangkitkan dari skema gabungan.
- Putaran pertama Playwright di tiga profil meluluskan 89 kasus, termasuk P11c, dan melewati 13 sesuai cakupan profil. Tiga kegagalan sama berasal dari asersi P37 yang masih mengharapkan tautan lonceng tanpa parameter. P37 kini memeriksa tujuan dan ID pada tautan resmi P36, lalu mencocokkan ID yang ditandai dibaca. Ulangan P35 dan P37 lulus 13 kasus, dengan 2 dilewati karena WebKit headless tidak membuka tab untuk klik modifier dan tombol tengah. Navigasi tab tujuan tetap diuji di WebKit.
- P11c di WebKit 360 lulus dua ulangan tambahan tanpa retry. Alur Owner tetap memeriksa bahan yang tersimpan setelah memuat ulang dan membuka komposisi.

## Pemeriksaan

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan build jalur 2 lulus. Tes unit 676 lulus, 4 dilewati. Lint melaporkan dua peringatan pada skrip mockup lama.
- Seluruh migrasi dipasang dari awal di database lokal terpisah menggunakan rentang port jalur 2. Suite SQL lulus 2.197 pemeriksaan dalam 57 berkas. Percobaan awal di snapshot lama gagal pada tes lama yang mengharapkan data bersih, sementara tes P37 sudah lulus.
- `pnpm test:e2e:cepat` lulus 20 pemeriksaan di Chromium 360. Pengajuan, putusan, baca pemberitahuan, dan akses akun pada alur lonceng memakai RPC Supabase lokal.
- Tiga profil Playwright menghasilkan 81 lulus dan 15 dilewati sesuai cakupan profil. Regresi Ringkasan Faktur dan Wallet supplier lulus. Keseragaman daftar lulus di kedua ukuran Chromium.
- Matriks Playwright P35 memeriksa menu dan alamat langsung berdasarkan peran. Staff, SPV, dan Wakil SPV tetap hanya mempunyai Team Outlet. Crew ditolak saat membuka Head Office, Verifikasi, dan Kompensasi Finance langsung.
- Verifikasi dibandingkan dengan Supplier pada 360 dan 1280 px. Tepi judul, pencarian, tabel, dan pagination sejajar di masing-masing layar. Lebar pencarian sama, 160 px di HP dan 224 px di laptop. Di laptop pagination keduanya berakhir di y=876. Di HP Verifikasi berakhir di y=884, sedangkan Supplier y=940 pada data uji dengan kepala dan filter yang lebih tinggi. Pagination Verifikasi berada di bawah kartu dan hilang untuk satu baris.

## Bukti layar

| Layar | HP 360 px | Laptop 1280 px |
|---|---|---|
| Pengajuan saya | [HP](qa-screenshot/p37/pengajuan-saya-360.png) | [Laptop](qa-screenshot/p37/pengajuan-saya-1280.png) |
| Rincian pengajuan terbuka | [HP](qa-screenshot/p37/rincian-pengajuan-360.png) | [Laptop](qa-screenshot/p37/rincian-pengajuan-1280.png) |
| Menu Buat pengajuan | [HP](qa-screenshot/p37/buat-pengajuan-360.png) | [Laptop](qa-screenshot/p37/buat-pengajuan-1280.png) |
| Perizinan | [HP](qa-screenshot/p37/perizinan-360.png) | [Laptop](qa-screenshot/p37/perizinan-1280.png) |
| Banding | [HP](qa-screenshot/p37/banding-360.png) | [Laptop](qa-screenshot/p37/banding-1280.png) |
| Kompensasi Crew | [HP](qa-screenshot/p37/kompensasi-crew-360.png) | [Laptop](qa-screenshot/p37/kompensasi-crew-1280.png) |
| Verifikasi pengajuan | [HP](qa-screenshot/p37/verifikasi-360.png) | [Laptop](qa-screenshot/p37/verifikasi-1280.png) |
| Filter Jenis | [HP](qa-screenshot/p37/filter-jenis-360.png) | [Laptop](qa-screenshot/p37/filter-jenis-1280.png) |
| Dialog Tolak | [HP](qa-screenshot/p37/tolak-360.png) | [Laptop](qa-screenshot/p37/tolak-1280.png) |
| Kompensasi Finance | [HP](qa-screenshot/p37/kompensasi-finance-360.png) | [Laptop](qa-screenshot/p37/kompensasi-finance-1280.png) |
| Dialog Transfer | [HP](qa-screenshot/p37/transfer-360.png) | [Laptop](qa-screenshot/p37/transfer-1280.png) |
| Pengaturan Wallet | [HP](qa-screenshot/p37/pengaturan-wallet-360.png) | [Laptop](qa-screenshot/p37/pengaturan-wallet-1280.png) |
| Lonceng hasil pengajuan | [HP](qa-screenshot/p37/lonceng-pengajuan-360.png) | [Laptop](qa-screenshot/p37/lonceng-pengajuan-1280.png) |
| Regresi Ringkasan Faktur terbuka | [HP](qa-screenshot/p37/ringkasan-faktur-360.png) | [Laptop](qa-screenshot/p37/ringkasan-faktur-1280.png) |

Tangkapan Perizinan, Banding, dan Kompensasi Crew memperlihatkan kartu aturan formulir. Tangkapan Rincian memperlihatkan dialog detail P37. Ringkasan Faktur terbuka membuktikan perilaku kartu bersama P35 di kedua ukuran.

## Belum terbukti

Login Google nyata, kamera HP fisik, Wallet nyata, dan hasil CI. Integrasi data periode gaji menunggu M5.
