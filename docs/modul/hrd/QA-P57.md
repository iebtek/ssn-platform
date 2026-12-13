# QA P57 · Transfer karyawan

| Kriteria brief | Hasil |
|---|---|
| Lima tab dengan filter di atas, Akun Wallet tersembunyi, dan menu ⋯ | Lulus pada Chromium 360/1280 dan WebKit 360. Pencarian memperbarui jumlah tab, Voucher hanya tampil di Seblak Berkah, tabel HP bergeser dan kolom Nama tetap. Pagination muncul untuk 27 baris dan hilang saat hasil tinggal satu. Judul dan tepi tabel sejajar dengan Supplier, lebar kotak pencarian sama. Pilihan periode dan tab menambah tinggi sebelum tabel. |
| Akses server | SQL membuktikan Crew/HRD dan Manager tidak boleh membayar, Manager tidak bisa membuka rekening, Finance tidak boleh membatalkan, dan Manager harus mengisi alasan. Owner dapat unggah, ganti bukti dan membatalkan menurut perannya. |
| Bukti, nominal dan biaya admin | SQL membuktikan bukti privat, nominal dari sumber, satu induk Wallet setelah klik ganda, biaya admin terpisah, ganti biaya tanpa mengubah nominal serta larangan menulis nominal gaji langsung dari klien. |
| Antrean dan pemulihan | SQL menguji batal saat pekerja memegang klaim, respons POST yang terlambat, serta bayar ulang yang menunggu penghapusan. Wallet tiruan menguji respons putus setelah tersimpan, pencocokan tanpa POST kedua, dan hapus kedua catatan. |
| Kompensasi pindah ke tab | Pengalihan rute lama dan bukti wajib diperiksa lewat Playwright. SQL memeriksa riwayat bukti, status M2 dan pembatalan P44. |
| Status P51, P54, P56 | SQL memeriksa pembacaan dua shift di Outlet berbeda, pemisahan status voucher, nominal TF 1 beku dan kedua tahap gaji resmi setelah periode ditutup. Regresi layar P54 dan P56 memakai respons fiktif. |

## Tes

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan build lulus. Lint menunjukkan tiga peringatan pada berkas dokumen yang tidak disentuh P57.
- Supabase jalur 3 lulus 52 pemeriksaan P57 dan 276 pemeriksaan regresi P44, P51, P54, dan P56. Regresi P44 dijalankan lagi dengan antrean lama dibekukan sementara di dalam transaksi uji, karena sisa simulasi Wallet pada database lokal bisa terambil lebih dulu.
- Playwright akhir lulus 81 tes di Chromium 360, Chromium 1280, dan WebKit 360. Sebanyak 36 tes dilewati sesuai profil atau karena Edge P54 lokal tidak dinyalakan. Suite mencakup keseragaman daftar, Supplier, Kompensasi, P54, dan P56.
- Regresi Kompensasi P40 sempat gagal saat konfigurasi akun tiruan baru dipasang sesudah pembayaran menyimpan akun. Fixture kini memasang akun sebelum pembayaran dan mengembalikan pengaturan setelahnya. Kedua alur P40 lulus saat diuji ulang.

## Uji ulang CI 49046929788

- SQL P37 gagal pada kontrak Kompensasi lama, yakni hak Owner pada panggilan lama dan penolakan transfer kedua. Keduanya lulus setelah migrasi `20261220005707`. SQL P37, P44, dan P57 lulus 151 pemeriksaan di jalur 3. Data uji dari sesi sebelumnya disisihkan dalam transaksi yang di-rollback.
- Uji browser yang merah berasal dari `area.spec.ts`, `p35-menu.spec.ts`, dan `p76-reset-filter.spec.ts`. Tes sekarang memeriksa menu, pengalihan, dan reset filter Kompensasi di P57. Playwright lulus 81 tes pada Chromium 360/1280 dan WebKit 360, dengan tiga tes dilewati sesuai konfigurasi. Typecheck, lint, unit test, dan build lulus.

## Uji ulang CI 49048927581

- Klon untuk uji transaksi bersamaan memuat definisi Storage sebelum migrasi HRD. Nama kebijakan P57 kini memakai awalan `hrd_` lewat migrasi `20261220005708`, sehingga klon membuatnya kembali saat fungsi pendukung sudah tersedia. Izin SELECT dan INSERT tetap mengikuti aturan yang sama.
- `node scripts/ck/uji-bersamaan.mjs supabase_db_ssn-ck-jalur-3` lulus. Dua Faktur bersamaan mengubah saldo 70 menjadi 75. Wallet tiruan membuktikan klaim tunggal, pemulihan respons putus, dan batas coba lagi. SQL P57 lulus 53 pemeriksaan. Typecheck, lint, unit test, dan build lulus.
- WebKit shard 3 berhenti sebelum tes berjalan karena registry mengembalikan `toomanyrequests: Rate exceeded` saat mengunduh Edge Runtime. Laporan blob belum terbentuk pada job itu sehingga langkah unggah ikut gagal. Uji lokal dengan image Edge dari cache lulus 11 tes WebKit, termasuk Periode gaji yang memakai Edge sungguhan, dan menghasilkan laporan blob yang bisa dibuka. Chromium 360 lulus lima tes transfer dan regresi Kompensasi. Tiga tes persiapan image Edge lulus.

## Tinjauan setelah CI 49050510617

- SQL P57 lulus 99 pemeriksaan. SQL regresi P37 dan P44 lulus 48 dan 52. Kasus P44 lokal memakai isolasi antrean uji lama dalam transaksi yang di-rollback. Uji transaksi bersamaan pada klon juga lulus. Typecheck, lint, unit test, dan build lulus.
- SQL membuktikan status hapus manual bertahan setelah ganti bukti dan batal. Pekerja sebenarnya diuji lewat Wallet tiruan. Urutannya satu POST awal, DELETE catatan lama, lalu satu POST baru dari pemanggil M2 tanpa Tanggal TF. Selama hapus lama tertunda, pekerja tidak mengirim catatan baru.
- SQL menolak perubahan bukti, tanggal, biaya dan nominal dalam percobaan ulang simpan atau ganti untuk gaji, Freelance, voucher dan Kompensasi. Playwright memutus respons pertama setelah data uji tersimpan, lalu memeriksa pengulangan payload yang sama serta dialog konflik yang menampilkan keadaan tersimpan dan membuka Ganti bukti. Tes Edge gaji membuktikan pengulangan tidak menghitung atau menyimpan gaji dua kali. Playwright lulus 26 tes di Chromium 360/1280 dan WebKit 360.
- Asersi DetailPengajuan sebelum bayar mencakup alasan, rincian, penerima, dan lampiran yang dikembalikan untuk Owner. Alur Finance membaca alasan/rincian dari basis data lokal dan tidak menampilkan lampiran pengajuan privat.

## Revisi setelah CI 49056163643

- SQL P57 lulus 110 pemeriksaan. Ulang voucher mengembalikan UUID yang sama. Lookup transaksi aktif diuji saat bulan tampilan, pengajuan, dan TF berbeda. Finance menerima bukti aktif, Manager melihat transaksi tanpa rekening dan bukti, Crew dan HRD ditolak, dan transaksi yang dibatalkan tidak muncul.
- Wallet tiruan dan SQL lokal membuktikan kiriman M2 pengganti masih menunggu setelah 25 jam. Penghapusan lama masuk Gagal hapus sesuai tenggat P44. Setelah Coba lagi hapus, pekerja mengonfirmasi DELETE lama lalu mengirim POST baru tanpa percobaan ulang dari Finance. Tenggat pengganti dimulai saat hambatan lepas.
- Uji Edge menyisipkan penyimpanan pertama setelah cek awal dari permintaan kedua tetapi sebelum rekap kedua selesai. Empat kondisi diuji untuk kiriman identik dan isian berbeda, yaitu tagihan hilang, hanya ada riwayat, rekap gagal, dan sambungan rekap putus. Hasilnya ID resmi atau konflik dengan isian tersimpan, dengan satu penyimpanan untuk tiap pasangan.
- Regresi SQL P37, P44, P51, P54, dan P56 lulus 343 pemeriksaan pada klon lokal tanpa sisa data uji. Uji transaksi bersamaan dan Wallet Supplier tiruan lulus. Playwright lulus 34 tes P57, P40, P44 dan keseragaman daftar, dengan 7 tes dilewati mengikuti cakupan profil. Dua uji tangkapan konflik tambahan lulus pada Chromium 360/1280.
- Typecheck, lint, unit test, dan build lulus. Lint menampilkan tiga peringatan lama. Uji Edge gaji memakai respons HTTP tiruan. CI untuk commit revisi, alur penuh gaji di Staging, serta perangkat fisik masih menunggu verifikasi.

## Tangkapan terang

| Layar | HP | Laptop |
|---|---|---|
| Gaji TF 1 | [360](qa-screenshot/p57/transfer-tf1-360.png) | [1280](qa-screenshot/p57/transfer-tf1-1280.png) |
| Gaji TF 2 | [360](qa-screenshot/p57/transfer-360.png) | [1280](qa-screenshot/p57/transfer-1280.png) |
| Freelance | [360](qa-screenshot/p57/transfer-fl-360.png) | [1280](qa-screenshot/p57/transfer-fl-1280.png) |
| Seblak Berkah | [360](qa-screenshot/p57/transfer-berkah-360.png) | [1280](qa-screenshot/p57/transfer-berkah-1280.png) |
| Kompensasi | [360](qa-screenshot/p57/transfer-komp-360.png) | [1280](qa-screenshot/p57/transfer-komp-1280.png) |
| Hasil filter | [360](qa-screenshot/p57/transfer-saring-360.png) | [1280](qa-screenshot/p57/transfer-saring-1280.png) |
| Kolom | [360](qa-screenshot/p57/transfer-kolom-360.png) | [1280](qa-screenshot/p57/transfer-kolom-1280.png) |
| Menu aksi | [360](qa-screenshot/p57/transfer-menu-360.png) | [1280](qa-screenshot/p57/transfer-menu-1280.png) |
| Unggah bukti | [360](qa-screenshot/p57/transfer-unggah-360.png) | [1280](qa-screenshot/p57/transfer-unggah-1280.png) |
| Ganti bukti | [360](qa-screenshot/p57/transfer-ganti-360.png) | [1280](qa-screenshot/p57/transfer-ganti-1280.png) |
| Detail pengajuan Kompensasi | [360](qa-screenshot/p57/transfer-detail-komp-360.png) | [1280](qa-screenshot/p57/transfer-detail-komp-1280.png) |
| Konflik Ganti bukti | [360](qa-screenshot/p57/transfer-konflik-bukti-360.png) | [1280](qa-screenshot/p57/transfer-konflik-bukti-1280.png) |
| Batalkan transfer | [360](qa-screenshot/p57/transfer-batal-360.png) | [1280](qa-screenshot/p57/transfer-batal-1280.png) |

## Batas uji

- Uji layar P57 menggunakan data fiktif. RPC penyimpanan, pemeriksaan peran dan status sumber dibuktikan terpisah di Supabase lokal. Alur lengkap gaji dari browser sampai Edge Staging, perangkat fisik Owner, fungsi salin di iPhone, login Google sungguhan, Wallet nyata, dan data Sheet asli belum diuji.
- Pakai skenario uji HP di [DEV P57](DEV-P57.md) setelah PM menyiapkan data fiktif dan Wallet tiruan.
