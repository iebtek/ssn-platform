# QA-P88 · Revisi uji Alur 3

## Hasil per BUG

Judul commit per butir tercatat di [DEV-P88](DEV-P88.md).

| BUG | Status | Bukti |
|---|---|---|
| BUG-38 | Lulus lokal pada cakupan uji | P48 menguji Owner dan HRD lewat RPC, Manager/Crew ditolak, perubahan bukti, periode terkunci, alasan, pengiriman ulang, serta jejak akun asli dan peran pelaku. `p88-foto.spec.ts` menguji putusan tunggal dan massal Owner, Batal, alasan kosong, klik ganda, baris terkunci, serta label Owner di rincian. |
| BUG-39 | Lulus lokal pada cakupan uji | Owner memilih 1 A dan 2 A. P48/P52 memeriksa payload aktif dan nilai lama. P54/P55 serta unit domain menguji nilai atribut nonnol dan enam kejadian, kombinasi denda Telat, TF 1 beku, Banding TF 2 satu kali dan arsip tertutup. P58 menguji versi dan lonceng lokal untuk perubahan atribut saja dan perubahan sah bersamaan. Uji peningkatan membandingkan data yang tersimpan sebelum dan sesudah migrasi. |
| BUG-40 | Lulus lokal | `p88-status-foto.spec.ts` membandingkan ikon dan warna filter dengan baris untuk Menunggu HRD, Selesai · OK, Ditolak dan Perlu dicek. |
| BUG-41 | Lulus lokal pada cakupan aksi yang disetujui | SQL menguji Owner untuk putusan hari tunggal dan massal, isi pulang dan putus shift Freelance, simpan Tunjangan/Penyesuaian, dan dua koreksi alpa. Server memeriksa alasan, kunci periode, status dan bukti yang berlaku serta mencatat akun pelaku. Manager, Finance, dan Crew tetap ditolak pada tindakan yang tidak diberikan kepada perannya. |
| BUG-42 | Lulus lokal pada cakupan uji | `p88-ringkasan-absen.spec.ts` memeriksa Hadir 2, tepat waktu 1, Telat 1 kali dan 10 menit, Alpa/Izin/Sakit masing-masing 1, Total jam 15 j 50 m, dan Libur di tabel. Angka bulan tetap setelah pindah tab. Kasus 30 hari Libur pada BUG-44 memeriksa tampilan saat Hadir nol. |
| BUG-43 | Lulus lokal | `p88-bulan-rekap.spec.ts` memeriksa Januari 2024, 12 tombol 3×4, bulan masa depan nonaktif, pergantian Desember 2026 ke Januari 2027 WIB, URL YYYY-MM-01 lama dan navigasi kembali. Regresi P48 membuka rincian bulan terpilih dan kembali ke daftar. |
| BUG-44 | Lulus untuk skenario terukur | 291 pengujian browser dalam 97 skenario per profil. QA di bawah merinci layar, peran, hasil ukur, dan kasus yang masih terbuka. |

## Paket uji lokal

- `pnpm typecheck`, `pnpm lint`, `pnpm test` dan `pnpm build` lulus. Build browser lokal dengan webpack juga lulus. Unit dan skrip tes paket lulus 831 pemeriksaan dengan dua skip. Lint mencatat tiga peringatan lama tanpa error.
- Instalasi bersih Supabase tanpa seed lulus. Uji peningkatan dari 20261221008601 menerapkan empat migrasi P88 dan membandingkan empat data sintetis lama. Jejak atribut, TF 1 beku, isi slip, dan arsip tertutup tetap identik pada kolom asal.
- Tes SQL gabungan dari database bersih lulus 3.435 pemeriksaan dalam 89 berkas. Eksekusi sebelumnya pada basis data yang sudah dipakai browser gagal di empat berkas P15 yang mengharapkan kondisi awal.
- Paket akhir melewati 182 tes regresi dan 291 tes pagination di Chromium 360, Chromium 1280, serta WebKit 360. Sepuluh tes yang dibatasi ke profil tertentu dilewati sesuai konfigurasinya. Tes cepat Chromium 360 lulus 9/9. Putaran Januari sebelumnya mencatat satu kegagalan sementara ketika mengukur posisi kontrol Jadwal P86. Tes itu lulus pada dua pengulangan terpisah dan pada paket akhir.

## Penjadwal slip BUG-39

`SSN_JALUR=1 node tests/p88-penjadwal-slip.mjs` menjalankan rutin yang terdaftar pada cron PostgreSQL lokal. Rutin mengirim permintaan lewat pg_net menuju Edge Function lokal, lalu tes memeriksa HTTP 204 dan membaca kembali versi serta lonceng dari database. Edge Function menolak permintaan tanpa penanda penjadwal. Tes memicu rutin secara langsung agar tidak bergantung pada waktu tunggu cron lima menit.

Dua subjek sintetis memiliki enam kejadian atribut lama dan denda telat nonnol. Siklus pertama membiarkan empat slip versi lama dan jumlah lonceng tetap identik. Setelah satu bonus sah masuk, siklus berikutnya menghasilkan tepat satu revisi dan satu lonceng. Isi versi lama dan arsip tertutup tetap sama. Revisi memakai denda atribut nol serta nominal TF 1 beku yang sama. Menjalankan siklus lagi tidak menambah versi atau lonceng.

### Regresi versi campuran

Payload lama tanpa pembanding gagal pada pgTAP sebelum perubahan karena menerbitkan versi baru. Sesudah perubahan, 89 berkas pgTAP dan 3.444 pemeriksaan lulus. Tes mencakup payload lama, lonceng, perubahan sah, penutupan atomik, nominal TF 2 terbayar yang menunggu keputusan Owner dan arsip lama.

Fixture penjadwal menjalankan Edge dari P86 terhadap database P88, lalu menggantinya dengan Edge dari cabang P88. Cron dan baca pada Edge lama mempertahankan versi serta lonceng, termasuk ketika bonus baru tersimpan. Tutup lama mengembalikan HTTP 409 dan periode tetap terbuka. Dengan Edge baru, bonus sah terbit sekali. Uji penutupan dan pembacaan ulang membandingkan versi, lonceng, TF 1 beku dan slip tersimpan. Perubahan nominal slip setelah TF 2 terbayar dengan denda masih menunggu Owner.

## Regresi BUG-41 · Tiga aksi Owner

Sebelum perubahan, PostgreSQL mengembalikan `42501 AKSES_DITOLAK` pada empat RPC tindakan. Tiga tes browser gagal karena kontrol aksi Owner belum tersedia. Tes Freelance juga mencatat galat menutup konteks saat batas waktu tercapai. Tiga tes baca atau periode tertutup lulus.

Setelah perubahan, putaran fokus Chromium 360 lulus untuk putusan massal di daftar Rekap, putusan tunggal dari tautan langsung rincian, penolakan alasan kosong, jejak Owner, jam pulang manual dan penolakan shift, serta penyimpanan dua karyawan di Tunjangan/Penyesuaian. Uji negatif memeriksa Manager pada rincian dan Owner pada periode tertutup.

[Tangkapan aksi Owner 360 px](qa-screenshot/p88/owner-rekap-massal-360-terang.png) · [Tangkapan aksi Owner 1280 px](qa-screenshot/p88/owner-rekap-massal-1280-terang.png)

## Regresi BUG-43 · Januari lintas tahun

Jam browser dikunci di Desember 2026 WIB. Sebelum perbaikan, dua tes Chromium 360 gagal. Pilihan Januari 2025 sudah menulis `?bulan=2025-01`, tetapi label tetap Desember 2026. Membuka `?bulan=2024-01` langsung juga menampilkan Desember 2026. Tes Januari 2027 lulus saat Januari 2027 merupakan bulan berjalan.

Sesudah perbaikan, pemilih menerima Januari 2024 dan Januari 2025. Navigasi mundur, maju, dan tautan **Kembali ke Rekap absen** memulihkan bulan yang tepat. Browser membuka kedua format URL untuk masing-masing Januari, mengirim tanggal pertama melalui RPC lokal, dan menerima status HTTP 200. Desember 2023, hari selain 01 pada format panjang, serta bulan mendatang kembali ke bulan berjalan. Pemilih menonaktifkan tombol ke tahun sebelum 2024.

[Tangkapan 360 px](qa-screenshot/p88/rekap-januari-360-terang.png) · [Tangkapan 1280 px](qa-screenshot/p88/rekap-januari-1280-terang.png)

## Bukti ukur BUG-44

Playwright mengukur tombol pertama, sebelumnya, selanjutnya, terakhir dan pemilih jumlah baris terhadap viewport serta setiap wadah yang bisa memotong. Pada versi sebelum perbaikan, lima kontrol Rekap dengan 26 baris berada sepenuhnya di bawah viewport 1280×720, dengan selisih 59 px sebelum klik. Pada putaran lanjutan, jarak bawah Harga Produk di HP hanya 1 px sebelum wadah daftar diselaraskan dengan Supplier. Ketiga profil memakai 360×800 atau 1280×720.

Putaran akhir mencatat 2.592 pengukuran. Pada 2.568 pengukuran, kelima kontrol utuh dengan potongan 0 px. Pada 24 pengukuran sebelum gulir di halaman panjang, kelima kontrol berada sepenuhnya di bawah layar dan kembali utuh setelah gulir. Jarak bawah di ujung daftar terukur 16–113 px. Dialog pembagian menyisakan 147–207 px, termasuk ringkasan beserta tombol dialog di bawah pagination. Kartu Wallet menyisakan 75,75 px di ujung gulir, termasuk tombol simpan kartu.

Di WebKit 360, kelima kontrol pratinjau pembagian Owner berada 187 px di bawah batas tepat setelah pindah ke halaman terakhir. Sesudah gulir ke dasar, kelimanya utuh dengan jarak 207 px. Di kartu kategori Wallet sesudah klik halaman terakhir, posisinya 318,25 px di bawah batas dan seluruh kontrol kembali utuh setelah gulir dengan jarak 75,75 px. Tahap sebelum dan sesudah gulir disimpan sebagai lampiran terpisah.

| Layar | Peran sintetis | Isi dan tahap yang diukur |
|---|---|---|
| Rekap per orang | Manager, Owner, HRD | 25 tanpa pagination. 26 dan 117 saat buka dan sesudah gulir. Pada 117 baris juga ukuran 50, halaman 3 dan kembali ke halaman 1. |
| Rekap Perlu dicek | Manager, Owner, HRD | 25 tanpa pagination. 26 dan 117 saat buka dan sesudah gulir. Ukuran 50, halaman akhir dan kembali. Owner dan HRD juga diukur saat memilih baris untuk aksi massal. |
| Rincian Rekap harian | Manager, Owner, HRD | 30 tanggal sah pada November. Ukur sebelum dan sesudah gulir. Halaman akhir berisi 5 baris, halaman awal kembali 25 baris. |
| Supplier, Bahan Baku, Pembeli | Owner, Manager, Inventory, Purchasing, Finance | Daftar CK, 25/26/117. |
| Inventori Stok, Stok Opname, Stok Terbuang | Owner, Manager, Inventory, Purchasing, Finance | Daftar CK, 25/26/117. |
| Purchase Order, Faktur Pembelian, Penjualan, Harga Produk | Owner, Manager, Inventory, Purchasing, Finance | Daftar CK, 25/26/117. |
| Acuan Packing, Acuan Produksi, Rencana Produksi, Log Produksi | Owner, Manager, Inventory, Purchasing, Finance | Daftar CK, 25/26/117. |
| Periksa foto, Freelance | Owner, HRD, Manager | Daftar Head Office, 25/26/117. |
| Pembayaran Supplier | Finance, Owner, Manager | 25/26/117, kolom pertama lengket dan pilihan per supplier berfungsi. |
| Laporan Pembayaran | Owner, Manager, Finance, Purchasing | 25/26/117, termasuk perbedaan tombol aksi tiap peran. |
| Rekap gaji | Owner, Manager, Finance, HRD | 25/26/117 pada tautan langsung Rekap gaji. |
| Transfer karyawan | Owner, Manager, Finance | 25/26/117 pada masing-masing tab TF 1, TF 2, Freelance, Seblak Berkah dan Kompensasi. |
| Tunjangan/Penyesuaian dan dialog Bagi per Outlet | Owner, HRD | 25/26/117 pada daftar dan pratinjau dialog. |
| Kategori per supplier dalam Pengaturan Wallet | Owner | 25/26/117 dalam kartu. Respons Wallet disimulasikan dan hanya dibaca. |
| Seblak Berkah | Owner, Manager, HRD, Finance | 25/26/117 pada daftar aktif dan Riwayat penerima. Tab Status Outlet diperiksa pada satu Outlet, di bawah ambang. |

Untuk matriks 25/26/117, tes memeriksa tidak adanya pagination pada 25 baris, batas kelima kontrol sewaktu buka dan setelah gulir pada 26 dan 117, lalu ukuran 50, halaman akhir dan kembali pada 117. Lampiran JSON Playwright mencatat batas setiap wadah, posisi setiap tombol dan pemilih, serta keadaan utuh, sebagian terpotong, atau di bawah layar.

[Dialog pembagian 360 px](qa-screenshot/p88/pratinjau-pembagian-360-terang.png) · [Dialog pembagian 1280 px](qa-screenshot/p88/pratinjau-pembagian-1280-terang.png)

Pengukuran dapat diulang dengan `SSN_JALUR=1 pnpm jalur test tests/p88-pagination.spec.ts --reporter=json` sesudah build lokal. Tes keseragaman daftar CK memeriksa posisi judul, cari, tabel, dan kaki pagination terhadap Supplier. Sebelum penyesuaian wadah daftar, Acuan Packing dan Log Produksi meleset 16 px dalam tes tersebut. Kedua profil Chromium lulus setelah perbaikan.

| Ukuran | Rekap terang/gelap | Rincian terang/gelap |
|---|---|---|
| 1280×720 | [Terang](qa-screenshot/p88/rekap-panjang-1280-terang.png) · [Gelap](qa-screenshot/p88/rekap-panjang-1280-gelap.png) | [Terang](qa-screenshot/p88/rincian-bulan-penuh-1280-terang.png) · [Gelap](qa-screenshot/p88/rincian-bulan-penuh-1280-gelap.png) |
| 360×800 | [Terang](qa-screenshot/p88/rekap-panjang-360-terang.png) · [Gelap](qa-screenshot/p88/rekap-panjang-360-gelap.png) | [Terang](qa-screenshot/p88/rincian-bulan-penuh-360-terang.png) · [Gelap](qa-screenshot/p88/rincian-bulan-penuh-360-gelap.png) |

## Tindak lanjut CI 49168222819

Percobaan 1 mencatat dua kegagalan. Pada tes P76, jarak dari tabel Tangga Kebutuhan Orang ke Pengali tanggal merah mencapai 54–54,5 px, melebihi batas 32 px. Di P8e3, tes HP masih mengharapkan tiga kontrol. Lima kontrol yang tampil sesuai P88. Keduanya direproduksi lokal. Pada enam tes fokus sebelum perbaikan, lima gagal dan satu lulus.

Tes P76 tetap mengukur batas 32 px. Tes P8e3 memeriksa satu baris, lebar yang muat, dan kelima kontrol tampil pada tiap layar. Paket regresi juga memeriksa ambang pagination, daftar Rekap, peran, tab dan dialog P88.

Uji cepat Chromium 360 lulus 17/17. Dari 390 kasus pada Chromium 360, Chromium 1280 dan WebKit 360, 386 langsung lulus dan satu cek keseragaman dilewati di WebKit sesuai cakupan P9n. Tiga kasus reset Kompensasi tersendat saat fungsi lokal belum dijalankan (dua lulus pada retry dan satu gagal). Ketiganya lulus saat diulang dengan fungsi lokal aktif dalam mode contoh yang dipakai CI. Total 389 kasus lulus dan satu dilewati. CI setelah push dipantau PM.

## Tinjauan lanjutan P88

Galat muat ulang Pembayaran Supplier direproduksi sesudah dua faktur ditandai lunas pada browser lokal. Sebelum perbaikan, faktur tersisa tampil tanpa galat dan tombol Coba lagi. Tes memeriksa satu galat yang dapat dicoba ulang, centang faktur serta supplier yang terkunci, kunci yang bertahan selama Coba lagi, dan subtotal Rp3.000 ketika data segar sudah tersedia.

Paket gabungan pertama lulus 621 kasus pada Chromium 360, Chromium 1280 dan WebKit 360. P8e3 tetap mengukur satu baris pada HP. P76 tetap memakai batas 32 px pada jarak Tangga Kebutuhan Orang. Pengukuran berikutnya menemukan tiga kondisi tambahan. Snapshot versi Jadwal pernah terpotong di HP, catatan aturan Seblak Berkah menghalangi klik kontrol, dan pagination Beranda HRD mencapai dasar wadah dengan jarak 0 px. Riwayat Harga Beli Inventori Stok juga sempat terpotong saat pemilih ukuran berubah pada laptop. Tes tiap kasus mengukur lagi sesudah tata letak diperbaiki. Putaran lanjutan lulus 243 kasus dan menemukan sembilan kegagalan bantalan Beranda. Kesembilan kasus itu lulus pada putaran akhir bersama sembilan tes P86. Beranda terukur 16 px setelah gulir pada ketiga profil. Snapshot Jadwal terukur 16–93 px dan Riwayat Harga Beli 16–24 px. Pada Pengaturan Seblak Berkah, bilah menerima klik dan catatan tetap berada di bawah tabel.

Tes cepat akhir lulus 50/50. Typecheck, lint, unit, build standar, dan build dengan Supabase lokal lulus. Lint menampilkan tiga peringatan yang juga ada sebelum tinjauan. Uji kunci bersamaan P54 lulus pada database lokal bersih.

### Pemakai yang diukur pada tinjauan

| Layar | Peran sintetis | Data uji |
|---|---|---|
| Broadcast, Dokumen, Kategori dokumen, Data Karyawan, Beranda HRD | Owner, Manager, HRD | 25, 26, 117 |
| Jadwal, Riwayat versi, Snapshot versi dan dialog Tambah orang | Owner, Manager, HRD | 25, 26, 117. Pola contoh diperiksa di bawah ambang. |
| Pengaturan Jadwal | Owner, Manager, HRD | Jam kerja dan Butuh per hari 25, 26, 117. Omzet dan Tanggal merah 25, 26, 30 tanggal sah. Denda dan Tangga mengikuti batas maksimal jenjang server. |
| Pengaturan gaji | Owner, Manager, HRD | Per karyawan 25, 26, 117. Tarif umum memakai daftar komponen tetap. |
| Ambil barang | Owner, Manager, Logistik | 25, 26, 117 |
| Atur rute, Laporan CheckPoint, Maintenance | Owner, Manager | 25, 26, 117. Hari rute terbatas tujuh hari. |
| Tugas maintenance | Logistik | 25, 26, 117 |
| Riwayat Karyawan dan Riwayat Akses dari Pengguna | Riwayat Owner, Manager, HRD. Akses Owner dan HRD. | Riwayat 5, 6, 117. Akses 25, 26, 117. |
| Pengaturan Seblak Berkah dan Status Outlet | Owner, Manager, HRD, Finance | 25, 26, 117 |
| Jadwal Outlet, Freelance, Lapor kerusakan, Pengajuan saya | Crew | 25, 26, 117 |
| Panduan dan Pengumuman | Owner, Manager, HRD, Crew | 25, 26, 117 |
| Payslip saya | Owner, Manager, HRD, Finance, Inventory, Purchasing, Logistik, Crew | 25, 26, 117 periode sintetis |
| Riwayat absen | Crew | 25, 26, 30 hari pada satu bulan |
| Purchase Order, Faktur Pembelian, Penjualan, Rencana Produksi, Pergerakan Stok, Riwayat Harga Beli dan Stok Opname | Owner, Manager, Inventory, Purchasing, Finance | 10, 11, 117 item. Satu kelompok barang Opname bisa merender lebih dari satu baris visual. |

[Data ukur per skenario dan profil](qa-screenshot/p88/pagination-tinjauan.csv) memuat 4.455 pengukuran dari 330 kombinasi skenario, peran, dan profil yang lulus. Kolom CSV mencatat tahap, posisi, potongan dan jarak dalam piksel. Urutan nilai tiap kontrol mengikuti pemilih ukuran, halaman pertama, sebelumnya, berikutnya, dan terakhir. Panjang 117 juga diukur setelah memilih 50, menuju akhir dan kembali ke awal. Kartu ringkasan berkomponen TabelKartuRingkas bergulir di dalam kartu. Jumlah bagian Total Kebutuhan Bahan pada Rencana Produksi mengikuti kelompok masak dan packing. Barisnya dapat panjang dengan jumlah kelompok tetap.

| Layar | HP 360×800 | Laptop 1280×720 |
|---|---|---|
| Beranda HRD | [Terang](qa-screenshot/p88/beranda-hrd-pagination-360-terang.png) · [Gelap](qa-screenshot/p88/beranda-hrd-pagination-360-gelap.png) | [Terang](qa-screenshot/p88/beranda-hrd-pagination-1280-terang.png) · [Gelap](qa-screenshot/p88/beranda-hrd-pagination-1280-gelap.png) |
| Snapshot Jadwal | [Terang](qa-screenshot/p88/snapshot-jadwal-pagination-360-terang.png) · [Gelap](qa-screenshot/p88/snapshot-jadwal-pagination-360-gelap.png) | [Terang](qa-screenshot/p88/snapshot-jadwal-pagination-1280-terang.png) · [Gelap](qa-screenshot/p88/snapshot-jadwal-pagination-1280-gelap.png) |
| Pengaturan Seblak Berkah | [Terang](qa-screenshot/p88/pengaturan-seblak-pagination-360-terang.png) · [Gelap](qa-screenshot/p88/pengaturan-seblak-pagination-360-gelap.png) | [Terang](qa-screenshot/p88/pengaturan-seblak-pagination-1280-terang.png) · [Gelap](qa-screenshot/p88/pengaturan-seblak-pagination-1280-gelap.png) |
| Riwayat Harga Beli | [Terang](qa-screenshot/p88/detail-harga-beli-pagination-360-terang.png) · [Gelap](qa-screenshot/p88/detail-harga-beli-pagination-360-gelap.png) | [Terang](qa-screenshot/p88/detail-harga-beli-pagination-1280-terang.png) · [Gelap](qa-screenshot/p88/detail-harga-beli-pagination-1280-gelap.png) |

## Belum terbukti

- Pengukuran memakai respons dan sesi sintetis lokal. Cakupan akun nyata, riwayat produksi, kondisi perangkat fisik dan penempatan hotfix pada lingkungan rilis belum diperiksa.
- Keputusan nominal slip ketika TF 2 sudah dibayar dengan denda atribut dan ada perubahan sah masih menunggu Owner. Uji lokal membuktikan penahanan versi dalam kasus tersebut dan rekonsiliasi nominal TF 1 beku.

### Lingkungan
- Belum ada uji kamera, GPS, iPhone, Google atau akun nyata. Tes lokal memakai data sintetis. Pratinjau cabang dan CI berada di luar putaran uji lokal.
