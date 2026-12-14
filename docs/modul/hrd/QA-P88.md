# QA-P88 · Revisi uji Alur 3

## Hasil per BUG

Judul commit per butir tercatat di [DEV-P88](DEV-P88.md).

| BUG | Status | Bukti |
|---|---|---|
| BUG-38 | Lulus lokal pada cakupan uji | P48 menguji Owner dan HRD lewat RPC, Manager/Crew ditolak, perubahan bukti, periode terkunci, alasan, pengiriman ulang, serta jejak akun asli dan peran pelaku. `p88-foto.spec.ts` menguji putusan tunggal dan massal Owner, Batal, alasan kosong, klik ganda, baris terkunci, serta label Owner di rincian. |
| BUG-39 | Lulus lokal pada cakupan uji | Owner memilih 1 A dan 2 A. P48/P52 memeriksa payload aktif dan nilai lama. P54/P55 serta unit domain menguji nilai atribut nonnol dan enam kejadian, kombinasi denda Telat, TF 1 beku, Banding TF 2 satu kali dan arsip tertutup. P58 menguji versi dan lonceng lokal untuk perubahan atribut saja dan perubahan sah bersamaan, termasuk TF 2 terbayar. Uji peningkatan membandingkan data yang tersimpan sebelum dan sesudah migrasi. |
| BUG-40 | Lulus lokal | `p88-status-foto.spec.ts` membandingkan ikon dan warna filter dengan baris untuk Menunggu HRD, Selesai · OK, Ditolak di Periksa foto, serta ikon segitiga dan warna ungu Perlu dicek di rincian Rekap. Kesamaan warna filter dan baris diperiksa pada tema terang dan gelap. |
| BUG-41 | Lulus lokal pada cakupan aksi yang disetujui | SQL menguji Owner untuk putusan hari tunggal dan massal, isi pulang dan putus shift Freelance, simpan Tunjangan/Penyesuaian, dan dua koreksi alpa. Server memeriksa alasan, kunci periode, status dan bukti yang berlaku serta mencatat akun pelaku. Manager, Finance, dan Crew tetap ditolak pada tindakan yang tidak diberikan kepada perannya. |
| BUG-42 | Lulus lokal pada cakupan uji | `p88-ringkasan-absen.spec.ts` memeriksa Hadir 2, tepat waktu 1, Telat 1 kali dan 10 menit, Alpa/Izin/Sakit masing-masing 1, Total jam 15 j 50 m, dan Libur di tabel. Angka bulan tetap setelah pindah tab. Kasus 30 hari Libur pada BUG-44 memeriksa tampilan saat Hadir nol. |
| BUG-43 | Lulus lokal | `p88-bulan-rekap.spec.ts` memeriksa Januari 2024, 12 tombol 3×4, bulan masa depan nonaktif, pergantian Desember 2026 ke Januari 2027 WIB, URL YYYY-MM-01 lama dan navigasi kembali. Regresi P48 membuka rincian bulan terpilih dan kembali ke daftar. |
| BUG-44 | Lulus untuk skenario terukur | 291 pengujian browser dalam 97 skenario per profil. QA di bawah merinci layar, peran, hasil ukur, dan kasus yang masih terbuka. |

## Paket uji lokal

- `pnpm typecheck`, `pnpm lint`, `pnpm test` dan `pnpm build` lulus. Build browser lokal dengan webpack juga lulus. Unit dan skrip tes paket lulus 831 pemeriksaan dengan dua skip. Lint mencatat tiga peringatan lama tanpa error.
- Instalasi bersih Supabase tanpa seed lulus. Uji peningkatan dari 20261221008601 menerapkan lima migrasi P88 hingga 20261221009001 dan membandingkan empat data sintetis lama. Jejak atribut, TF 1 beku, isi slip, dan arsip tertutup tetap identik pada kolom asal.
- Tes SQL gabungan dari database bersih pada tinjauan kedua lulus 3.479 pemeriksaan dalam 89 berkas. Eksekusi sebelumnya pada basis data yang sudah dipakai browser gagal di empat berkas P15 yang mengharapkan kondisi awal.
- Paket akhir melewati 182 tes regresi dan 291 tes pagination di Chromium 360, Chromium 1280, serta WebKit 360. Sepuluh tes yang dibatasi ke profil tertentu dilewati sesuai konfigurasinya. Tes cepat Chromium 360 lulus 9/9. Putaran Januari sebelumnya mencatat satu kegagalan sementara ketika mengukur posisi kontrol Jadwal P86. Tes itu lulus pada dua pengulangan terpisah dan pada paket akhir.

## Penjadwal slip BUG-39

`SSN_JALUR=1 node tests/p88-penjadwal-slip.mjs` menjalankan rutin yang terdaftar pada cron PostgreSQL lokal. Rutin mengirim permintaan lewat pg_net menuju Edge Function lokal, lalu tes memeriksa HTTP 204 dan membaca kembali versi serta lonceng dari database. Edge Function menolak permintaan tanpa penanda penjadwal. Tes memicu rutin secara langsung agar tidak bergantung pada waktu tunggu cron lima menit.

Dua subjek sintetis memiliki enam kejadian atribut lama dan denda telat nonnol. Siklus pertama membiarkan empat slip versi lama dan jumlah lonceng tetap identik. Setelah satu bonus sah masuk, siklus berikutnya menghasilkan tepat satu revisi dan satu lonceng. Isi versi lama dan arsip tertutup tetap sama. Revisi TF 2 terbayar mempertahankan denda dan bagian historisnya, nominal TF 1 beku serta rinciannya tetap sama. Pengembalian hanya lewat Penyesuaian dan tercatat satu kali. Menjalankan siklus lagi tidak menambah versi atau lonceng.

### Regresi versi campuran

Payload lama tanpa pembanding gagal pada pgTAP sebelum perubahan karena menerbitkan versi baru. Sesudah perubahan, 89 berkas pgTAP dan 3.455 pemeriksaan lulus. Tes mencakup payload lama, lonceng, perubahan sah, penutupan atomik, nominal TF 2 terbayar dengan potongan historis, Penyesuaian satu kali dan arsip lama.

Fixture penjadwal menjalankan Edge dari P86 terhadap database P88, lalu menggantinya dengan Edge dari cabang P88. Cron dan baca pada Edge lama mempertahankan versi serta lonceng, termasuk ketika bonus baru tersimpan. Tutup lama mengembalikan HTTP 409 dan periode tetap terbuka. Dengan Edge baru, bonus sah terbit sekali dan membawa potongan historis. Penyesuaian pengembalian tercatat sekali, lalu revisi berikut hanya membawa selisih sah. Uji penutupan dan pembacaan ulang membandingkan versi, lonceng, TF 1 beku, rincian dan slip tersimpan.

### Tinjauan kedua

- Reproduksi SQL pada 4289a3c0 gagal pada delapan pemeriksaan. TF 2 pengganti tanggal sama masih memakai nominal lama. Tanggal berbeda menyalin isi slip lama. Denda di hari Banding juga terlepas bila tarif pembanding berubah.
- pgTAP sesudah perbaikan memeriksa pembatalan P57, bayar ulang tanggal sama dan berbeda, nominal dan rincian TF 1 beku, pengiriman ulang dan histori. Uji penjadwal memakai data Banding beratribut di atas ambang ganda dengan tarif pembanding berbeda, lalu membaca slip pengganti tanpa denda, menjalankan cron dua kali dan menutup periode. Basis Banding historis yang tidak bisa dibuktikan diuji tetap tertahan dengan pesan pada Tutup.
- Regresi browser baru gagal pada kedua daftar desktop 1280×720. Kelima kontrol keluar dari batas viewport sebesar 153,6 px pada 26 baris. Setelah perbaikan, tabel utama Maintenance dan Tugas maintenance menyisakan ruang untuk kontrol saat ringkasan terlipat. Di 1280×720 pada 26 baris, kelima kontrol utuh dengan jarak 23,6 px ke batas bawah. Setelah kartu dibuka dan halaman digulir sampai bawah, jaraknya 24 px. Saat kartu dibuka, kontrol daftar utama dapat dijangkau dengan gulir dan tabel kartu tetap memakai gulir di dalamnya. Bukti Pilih teman, Verifikasi pengajuan, Pengajuan saya dan rincian Rekap ditambahkan.
- P51 menguji HRD dan Owner mengisi jam pulang manual lalu menolak shift berbeda. Pemeriksaan SQL menyimpan akun pelaku yang benar untuk kedua aksi HRD, terpisah dari skenario Owner.

Putaran tinjauan dan lanjutan memeriksa 396 kasus browser yang lulus dan tiga dilewati sesuai konfigurasi. Delapan kasus WebKit terkait pemuatan layar sempat gagal ketika build lokal berganti dan lulus pada putaran terpisah. Tes CI lama `isian-angka-semua-menu` dan `p8e3-isian-beranda` untuk Opname lulus lokal dengan bahan sintetis. P8e3 pagination lama dan Jadwal P76/P86 juga lulus. Typecheck, lint, unit dan build lulus. Lint mencatat tiga peringatan lama.

### Banding setelah slip terbit

Pada baseline `c7c980c4`, HRD berhasil menyetujui Banding sintetis setelah slip dan TF 2 tercatat, tetapi Tutup mengembalikan HTTP 409. Skenario yang sama setelah perbaikan menutup periode dan menerbitkan satu revisi serta satu lonceng. Nilai yang berubah berasal dari hitungan hari dan koreksi Banding baru. Tarif atribut pembanding sengaja berbeda. Potongan historis, rincian TF 1 beku, transaksi pembayaran, dan slip pertama dibandingkan sebelum dan sesudah.

Tes Edge lokal juga menambahkan putusan baru pada hari yang sudah masuk koreksi historis dan memeriksa selisihnya saat Tutup. pgTAP menguji Tutup sukses dengan slip beratribut, Tutup ulang, dan pesan yang memuat ID karyawan bila pembanding mengacu ke versi yang berbeda. Upgrade lima migrasi dari P86 dan instalasi bersih lulus. Empat rekam historis sintetis tetap identik dan seluruh 3.485 pemeriksaan dalam 89 berkas pgTAP lulus. Tiga skenario Edge, uji kunci penutupan P54, dan 15 tes Chromium 360 lulus. Satu tes browser yang memerlukan Edge mode contoh dilewati sesuai konfigurasi. Typecheck, lint, unit, dan build lulus.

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

### Regresi dialog Atur Barang pada CI lama

CI 49192670019 pada 4289a3c0 gagal di Chromium dan WebKit 360. Reproduksi lokal dengan 26 bahan sintetis dan ukuran CI 360×900 gagal di kedua browser. Tepi bawah `table-container` mencapai 835,5 px dalam dialog setinggi 765 px. Tombol Terapkan mulai di 780,5 px dan titik tengahnya mengenai tabel. Sesudah tabel pemilih bisa menyusut, tepi bawah tabel di kedua browser berada sekitar 696,5–696,7 px, 62 px di atas tombol. Klik normal berhasil saat memilih dari halaman awal dan akhir. Pemilih bersama juga diuji di Stok Terbuang. Untuk kedua layar, 10 baris tanpa pagination, 11 dan 117 baris dengan pagination, serta klik Terapkan lulus di Chromium 360, Chromium 1280 dan WebKit 360. [Data kotak dan lapisan klik](qa-screenshot/p88/dialog-atur-barang.csv).

### Pemakai yang diukur pada tinjauan

| Layar | Peran sintetis | Data uji |
|---|---|---|
| Broadcast, Dokumen, Kategori dokumen, Data Karyawan, Beranda HRD | Owner, Manager, HRD | 25, 26, 117 |
| Jadwal, Riwayat versi, Snapshot versi dan dialog Tambah orang | Owner, Manager, HRD | 25, 26, 117. Pola contoh diperiksa di bawah ambang. |
| Pengaturan Jadwal | Owner, Manager, HRD | Jam kerja dan Butuh per hari 25, 26, 117. Omzet dan Tanggal merah 25, 26, 30 tanggal sah. Denda dan Tangga mengikuti batas maksimal jenjang server. |
| Pengaturan gaji | Owner, Manager, HRD | Per karyawan 25, 26, 117. Tarif umum memakai daftar komponen tetap. |
| Ambil barang | Owner, Manager, Logistik | 25, 26, 117 |
| Atur rute, Laporan CheckPoint, Maintenance | Owner, Manager | 25, 26, 117. Hari rute terbatas tujuh hari. |
| Tugas maintenance | Logistik | 25, 26, 117. Kartu terbuka diuji pada 117 baris. |
| Dialog Atur Barang pada Stok Opname dan Stok Terbuang | Inventory | 10, 11, 117. Uji klik normal di tiga profil. |
| Riwayat Karyawan dan Riwayat Akses dari Pengguna | Riwayat Owner, Manager, HRD. Akses Owner dan HRD. | Riwayat 5, 6, 117. Akses 25, 26, 117. |
| Pengaturan Seblak Berkah dan Status Outlet | Owner, Manager, HRD, Finance | 25, 26, 117 |
| Jadwal Outlet, Freelance, Lapor kerusakan, Pilih teman, Pengajuan saya | Crew | 25, 26, 117 |
| Verifikasi pengajuan | Owner, Manager, HRD | 25, 26, 117 |
| Panduan dan Pengumuman | Owner, Manager, HRD, Crew | 25, 26, 117 |
| Payslip saya | Owner, Manager, HRD, Finance, Inventory, Purchasing, Logistik, Crew | 25, 26, 117 periode sintetis |
| Riwayat absen | Crew | 25, 26, 30 hari pada satu bulan |
| Purchase Order, Faktur Pembelian, Penjualan, Rencana Produksi, Pergerakan Stok, Riwayat Harga Beli dan Stok Opname | Owner, Manager, Inventory, Purchasing, Finance | 10, 11, 117 item. Satu kelompok barang Opname bisa merender lebih dari satu baris visual. |

[Data ukur per skenario dan profil](qa-screenshot/p88/pagination-tinjauan.csv) memuat 4.407 pengukuran dari 357 kombinasi skenario, peran, dan profil yang lulus. Kolom CSV mencatat tahap, posisi, potongan dan jarak dalam piksel. Urutan nilai tiap kontrol mengikuti pemilih ukuran, halaman pertama, sebelumnya, berikutnya, dan terakhir. Panjang 117 juga diukur setelah memilih 50, menuju akhir dan kembali ke awal. Kartu ringkasan berkomponen TabelKartuRingkas bergulir di dalam kartu. Jumlah bagian Total Kebutuhan Bahan pada Rencana Produksi mengikuti kelompok masak dan packing. Barisnya dapat panjang dengan jumlah kelompok tetap.

| Layar | HP 360×800 | Laptop 1280×720 |
|---|---|---|
| Beranda HRD | [Terang](qa-screenshot/p88/beranda-hrd-pagination-360-terang.png) · [Gelap](qa-screenshot/p88/beranda-hrd-pagination-360-gelap.png) | [Terang](qa-screenshot/p88/beranda-hrd-pagination-1280-terang.png) · [Gelap](qa-screenshot/p88/beranda-hrd-pagination-1280-gelap.png) |
| Snapshot Jadwal | [Terang](qa-screenshot/p88/snapshot-jadwal-pagination-360-terang.png) · [Gelap](qa-screenshot/p88/snapshot-jadwal-pagination-360-gelap.png) | [Terang](qa-screenshot/p88/snapshot-jadwal-pagination-1280-terang.png) · [Gelap](qa-screenshot/p88/snapshot-jadwal-pagination-1280-gelap.png) |
| Pengaturan Seblak Berkah | [Terang](qa-screenshot/p88/pengaturan-seblak-pagination-360-terang.png) · [Gelap](qa-screenshot/p88/pengaturan-seblak-pagination-360-gelap.png) | [Terang](qa-screenshot/p88/pengaturan-seblak-pagination-1280-terang.png) · [Gelap](qa-screenshot/p88/pengaturan-seblak-pagination-1280-gelap.png) |
| Riwayat Harga Beli | [Terang](qa-screenshot/p88/detail-harga-beli-pagination-360-terang.png) · [Gelap](qa-screenshot/p88/detail-harga-beli-pagination-360-gelap.png) | [Terang](qa-screenshot/p88/detail-harga-beli-pagination-1280-terang.png) · [Gelap](qa-screenshot/p88/detail-harga-beli-pagination-1280-gelap.png) |
| Maintenance, kartu terbuka | [Terang](qa-screenshot/p88/maintenance-kartu-terbuka-360-terang.png) · [Gelap](qa-screenshot/p88/maintenance-kartu-terbuka-360-gelap.png) | [Terang](qa-screenshot/p88/maintenance-kartu-terbuka-1280-terang.png) · [Gelap](qa-screenshot/p88/maintenance-kartu-terbuka-1280-gelap.png) |
| Tugas maintenance, kartu terbuka | [Terang](qa-screenshot/p88/tugas-maintenance-kartu-terbuka-360-terang.png) · [Gelap](qa-screenshot/p88/tugas-maintenance-kartu-terbuka-360-gelap.png) | [Terang](qa-screenshot/p88/tugas-maintenance-kartu-terbuka-1280-terang.png) · [Gelap](qa-screenshot/p88/tugas-maintenance-kartu-terbuka-1280-gelap.png) |
| Pilih teman | [Terang](qa-screenshot/p88/pilih-teman-pagination-360-terang.png) · [Gelap](qa-screenshot/p88/pilih-teman-pagination-360-gelap.png) | [Terang](qa-screenshot/p88/pilih-teman-pagination-1280-terang.png) · [Gelap](qa-screenshot/p88/pilih-teman-pagination-1280-gelap.png) |
| Verifikasi pengajuan | [Terang](qa-screenshot/p88/verifikasi-pengajuan-pagination-360-terang.png) · [Gelap](qa-screenshot/p88/verifikasi-pengajuan-pagination-360-gelap.png) | [Terang](qa-screenshot/p88/verifikasi-pengajuan-pagination-1280-terang.png) · [Gelap](qa-screenshot/p88/verifikasi-pengajuan-pagination-1280-gelap.png) |
| Pengajuan saya | [Terang](qa-screenshot/p88/pengajuan-saya-pagination-360-terang.png) · [Gelap](qa-screenshot/p88/pengajuan-saya-pagination-360-gelap.png) | [Terang](qa-screenshot/p88/pengajuan-saya-pagination-1280-terang.png) · [Gelap](qa-screenshot/p88/pengajuan-saya-pagination-1280-gelap.png) |

### CI 49224637073 · Chromium dan WebKit

Chromium 1280 gagal di tes Jumlah kemasan ketika dua tombol Buat Rencana tampil. Menunggu panel kosong tampil penuh mereproduksi kegagalan pemilih tombol pada dua tes Rencana Produksi. Pemilih tes sekarang mengarah ke tombol di kepala daftar. WebKit (2/3) berhenti pada pemasangan dependensi Linux setelah repositori paket Microsoft mengembalikan HTTP 403.

Sesudah perbaikan, dua tes pada daftar kosong lulus tiga kali di Chromium 1280. Tes cepat lulus 3/3, dan paket Chromium 1280 serta WebKit 360 lulus 9 dengan 3 dilewati sesuai konfigurasi. Paket memeriksa Rencana Produksi dan dialog Atur Barang. Typecheck, lint, unit dan build lulus.

## Belum terbukti

- Slip lama dengan rekam hari yang hilang atau komponen pokok yang tetap berbeda setelah direkonstruksi belum dapat diverifikasi. Pesan Tutup menyebut ID karyawan yang menahan. Pemeriksaan data tersebut memerlukan rekam dari Orchestrator.

- Pengukuran memakai respons dan sesi sintetis lokal. Cakupan akun nyata, riwayat produksi, kondisi perangkat fisik dan penempatan hotfix pada lingkungan rilis belum diperiksa.

### Lingkungan
- Belum ada uji kamera, GPS, iPhone, Google atau akun nyata. Tes lokal memakai data sintetis. Pratinjau cabang dan CI berada di luar putaran uji lokal.

### BUG-39 · Pindah Outlet dan CK
`tests/p88-penjadwal-slip.mjs --pindah-outlet` mereproduksi HTTP 500 pada baca periode dengan Edge awal. Setelah perbaikan, slip Outlet yang telah dibayar dengan denda atribut dan Banding terverifikasi saat karyawan pindah ke CK. Slip CK asli juga bisa direvisi saat pindah ke Outlet. Jam historis sintetis yang tidak cocok menahan slip satu karyawan, sementara baca dan cron menerbitkan bonus karyawan lain. Pengujian memeriksa TF 1 beku, denda historis, riwayat, nominal transfer, lonceng dan Tutup periode.

### BUG-39 · Jalur SQL, Edge dan CI
Empat skenario skrip penjadwal lulus di jalur lokal. Tiga tes handler juga lulus. Instalasi bersih hingga migrasi 09001 dan pgTAP lulus, 3.491 pemeriksaan dalam 89 berkas, termasuk kesamaan masukan hari dengan Banding TF 2 dan empat kombinasi peran/fungsi yang harus ditolak. Typecheck, lint, unit, build dan Chromium 360 untuk `p58-layar.spec.ts` lulus (7 tes layar). YAML CI memuat keempat skenario. Eksekusi CI GitHub mengikuti push.

### BUG-39 · Tutup periode 60 Crew

Fixture lokal yang sama dengan P89 berisi 60 Crew, 6 Outlet, 31 hari, 3.720 kejadian dan 360 temuan. Masing-masing Crew memiliki 25 hari sah. Varian dengan slip menambah satu slip resmi, TF 1 beku, TF 2 terbayar dan bonus yang harus masuk versi kedua. Ukuran di bawah memakai dua sampel SQL dan tujuh sampel HTTP per baris, sesudah pemanasan. HTTP Tutup mencakup baca sumber awal, RPC Tutup dan baca arsip internal. Kolom alur utuh juga mensyaratkan Baca awal dan Baca arsip terpisah berhasil.

| Versi | Panggilan `p54_masukan` per SQL Tutup | Median SQL (detik) | Median HTTP Tutup (detik) | HTTP 200 | Alur utuh |
| --- | ---: | ---: | ---: | ---: | ---: |
| Main `b6da5ad9` · tanpa slip | 1 | 6,90 | 8,07 | 3/7 | 2/7 |
| P88 `89d6a138` · tanpa slip | 2 | 19,94 | 12,53 | 0/7 | 0/7 |
| P88 `bba2bf46` · tanpa slip | 1 | 5,01 | 11,03 | 7/7 | 7/7 |
| P88 `89d6a138` · dengan slip | 2 | 13,74 | 12,66 | 0/7 | 0/7 |
| P88 `bba2bf46` · dengan slip | 1 | 6,53 | 9,94 | 7/7 | 7/7 |

Main mengalami timeout pada Baca. Tiga sampel Tutup yang mencapai RPC selesai, termasuk satu yang memakai tanda dari SQL setelah Baca terpisah gagal. Pada P88 awal tanpa slip, lima sampel dibatalkan di RPC Tutup dan dua dibatalkan saat baca sumber internal. Ketujuh sampel dengan slip gagal tanpa menyimpan perubahan parsial. Pada revisi, waktu maksimum RPC Tutup di PostgreSQL adalah 6,60 detik tanpa slip dan 6,65 detik dengan slip. Batas per pernyataan PostgreSQL tetap 8 detik.

Dengan tanda dan payload yang sama, Tutup P88 awal dan revisi menghasilkan JSON arsip, sumber, slip, TF beku dan transfer yang identik pada kedua varian, dengan waktu terbit dan waktu tutup dikecualikan. Pengujian menjalankan kedua implementasi pada fixture yang sama dalam transaksi terpisah yang di-rollback. Dua tes pencacah pgTAP mendeteksi dua pembacaan pada P88 awal. Revisi lulus 3.502 pemeriksaan pgTAP, dua skenario konkurensi P54, empat skenario Edge P88, tiga tes handler, serta 15 tes Chromium 360. Typecheck, lint, unit dan build lulus. Lint mencatat tiga peringatan dokumentasi. CI GitHub menunggu push.
