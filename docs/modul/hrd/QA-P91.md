# QA P91 — Alur 4

Supabase lokal C#3, data sintetis. Chromium 360 px dan 1280 px serta WebKit 360 px. Instalasi migrasi bersih hingga 20261221009107 berhasil. Uji menggunakan akun sintetis per peran.

Uji peningkatan memakai tugas Faktur dari sebelum P91 dan catatan Berangkat dari sebelum migrasi 09107. Empat pemeriksaan lulus. ID dan catatan tugas Faktur tetap sama, Faktur lama bisa dilaporkan lalu diputuskan, dan jam serta status Berangkat lama tetap tersimpan.

| Butir | Bukti |
|---|---|
| 1. Akses Owner | Lulus pada SQL dan browser. SQL membuktikan akses awal Owner ditolak di tiga jalur, lalu 16 pemeriksaan lulus setelah perubahan. Cakupannya meliputi unggah privat, pencatatan Tiba dengan akun asli, konfirmasi, penjadwalan ulang, dan penolakan Manager. Browser menguji Owner memilih outlet, mengunggah foto, lalu melihat laporan pada outlet itu. Alur Crew, Manager dan Logistik diuji di P36. |
| 2. Checkpoint Logistik | Lulus untuk tab, jam per outlet di domain, jam yang tersimpan di server, hari tanpa jadwal dan jadwal berikutnya, alasan GPS, serta antrean yang ditolak, diedit, lalu terkirim. Checkpoint hanya menawarkan Tiba. Antrean Berangkat dari sebelum migrasi terkirim dalam batas 72 jam. Server menolak Berangkat baru. Browser mengirim ulang dua bentuk antrean Berangkat lama, tanpa penanda offline dan dari kiriman online yang tertunda. Laporan dan ringkasannya hanya menampilkan Tiba. |
| 3. Atur rute | Lulus untuk tab Reguler/Khusus, penambahan jadwal khusus, outlet ganda, jam tiba wajib, urutan ketat dan perpindahan pasangan outlet/jam. Form dan daftar memakai jam tiba. Jadwal lama tetap memberi batas tiba. |
| 4. Ambil barang dan PO | Lulus untuk Draf tanpa tugas, Final satu tugas dengan jumlah dari PO, Void, larangan jadwal baru di Faktur, Faktur dari PO baca saja, laporan GPS gagal dengan alasan, lonceng ke PO, konfirmasi Owner, penolakan Purchasing lain, dan Faktur lama. Bukti uji dari layar pada tanggal deterministik ada di bagian revisi. |
| 5. Detail Maintenance dan Tugas | Lulus untuk buka foto, validasi, aksi pelaksana dan pemeriksa, serta riwayat. Foto tidak menyediakan kartu kosong. Skenario browser mencakup Logistik mengirim draf dan hasil, Manager memeriksa, lalu hasil muncul di rincian tunjangan. |
| 6. Status Maintenance | Lulus untuk label status dan verifikasi satu per satu. Browser memastikan tabel tanpa centang. SQL menolak kiriman berisi dua laporan. |
| 7. Jatuh tempo | Lulus untuk validasi memakai tanggal saja, akhir tanggal WIB, dan hitungan tunjangan yang terlambat. Jam kejadian tetap tampil pada laporan dan riwayat. |
| 8. Pemilih jam | Lulus untuk ketik menit 37, pilihan menit per 5, dan Escape hanya menutup pemilih. Skenario jam kerja HRD dan Manager lulus. Pemeriksaan sumber aplikasi menemukan nol input jam bawaan. |
| 9. Perapian | Lulus. Browser memeriksa tombol Kelola kategori bergaris dengan ikon Settings2. Pemeriksaan sumber dan build memastikan pemisah vertikal hanya tersisa pada kelompok Inventori Stok. |

## Hasil otomatis sebelum tinjauan

- Typecheck lulus untuk empat paket. Lint lulus dengan tiga peringatan lama. Unit lulus, termasuk 432 tes Vitest dan 386 tes cakupan domain. Masing-masing pelari domain melewatkan dua fixture sesuai konfigurasi awal. Build ekspor statis lulus.
- pgTAP setelah keputusan 1 C lulus 3.410 pemeriksaan pada 89 berkas.
- Uji upgrade 09106 → 09107 memakai catatan Berangkat lama. Sebelum migrasi, API Checkpoint mengirim jam Berangkat. Setelah migrasi, respons layar tidak memuatnya. Baris, batas waktu, status lama, dan jam reguler lama tetap tersimpan. Uji SQL juga menolak Berangkat online baru dan Berangkat offline yang waktunya setelah peralihan.
- Putaran akhir tes browser terkait lulus 86 skenario. Chromium 360 dan 1280 masing-masing lulus 29, WebKit 360 lulus 28. Satu skenario keseragaman daftar dilewati di WebKit sesuai konfigurasi. Cek keseragaman terhadap Supplier lulus di kedua ukuran Chromium.
- Pada putaran pertama, data uji kartu Telat masih mengandalkan Berangkat. Setelah data uji memakai Tiba telat, uji ulang fokus lulus 39 skenario. Enam uji tambahan lulus setelah perapian lebar kolom Reguler di laptop.
- Empat pemeriksaan SQL tambahan lulus untuk foto wajib pada Sudah diambil, GPS gagal dengan alasan, dan Perlu dicek pada kunjungan di hari khusus Tidak jalan.
- Perbandingan terhadap baseline menemukan tiga larangan akses Owner dan kriteria lama pada tiga berkas pgTAP. Skenario yang sesuai P91 lulus setelah implementasi.

## Pagination

Skenario p91-pagination memakai 25/26/117 baris pada 360×720 dan 1280×720. Untuk setiap daftar, 25 baris menyembunyikan pagination. Di atas 25, tes mengukur posisi tombol terhadap layar, menggulir sampai bawah, memeriksa ruang bawah minimal 15,5 px, mengubah ukuran menjadi 50, dan maju sampai halaman akhir. Tujuh daftar teruji pada kedua lebar, termasuk Jadwal Khusus sebagai daftar yang dapat memuat lebih dari tujuh rute.

## Perbandingan mockup V3

| Bagian | Tangkapan | Perbedaan |
|---|---|---|
| Checkpoint Catat dan Pantau | cp, pantau | Catat menawarkan Tiba. Progres memakai tabel geser dari kartu bersama. Pantau menampilkan bagian antar dan tabel riwayat dengan filter serta Kolom. |
| Hari kosong dan alasan lokasi | checkpoint-tanpa-jadwal, checkpoint-alasan-lokasi | Keadaan kosong tanpa baris CK. Jadwal berikutnya berasal dari database. Popup memakai aksi Batal/Kirim bersama. |
| Jadwal Reguler, Khusus dan form | rute-reguler, aturRute, rute-form | Form dan daftar menampilkan jam tiba. Baris tujuan berbingkai dan seluruh teks tujuan dapat dibuka di HP. Pada 1280 px, seluruh pasangan outlet dan jam pada contoh empat outlet muat dalam satu baris. |
| Laporan CheckPoint | cpLaporan, cpLaporan-terbuka, cpLaporan-tertutup, cpOffline | Tabel, pilihan bulan, filter, dan ringkasan hanya memuat kedatangan. Layar ini belum menyediakan ekspor. |
| Pemilih jam | pilih-jam | Pilihan jam dan menit memakai tombol komponen bersama. Ada penerapan nilai dan Escape mempertahankan nilai semula. |
| Maintenance, validasi dan verifikasi | mtKartuTutup, mtDet1, mtDet2 | Detail memakai kepala halaman dan BilahAksi aplikasi. Kartu informasi dan hasil berdampingan pada laptop, bertumpuk di HP. |
| Tugas maintenance | mtTugas, mtDet3 | Tindakan pelaksana memakai bilah aplikasi. Status dan riwayat tetap mengikuti data. |
| Purchase Order dan Faktur | po, faktur | Pilihan PO mengikuti transaksi asli. Faktur menampilkan ringkasan dan tautan, tanpa alat simulasi mockup. |
| Ambil barang | pantau | Koordinat direkam tanpa cek radius sesuai keputusan PM. GPS gagal meminta alasan dan menampilkan Perlu dicek. |
| Lapor kerusakan | lapor-owner | Owner mendapat pemilih outlet. Laporan outlet ini menampilkan baris outlet yang dipilih. |
| Komponen | pilih-jam, rute-form, faktur | Panduan pemilih jam, tanggal, pilihan, status, dan garis tabel diperbarui di design hub. |

Tangkapan terang tersedia di [qa-screenshot/p91](qa-screenshot/p91/). Pembandingan memakai ukuran browser, belum pada HP asli.

## Belum diuji

GPS/kamera fisik, login Google sungguhan, dan hasil CI setelah push. P88 dan P89 belum di origin/main saat pekerjaan ini diuji. Setelah keduanya masuk, perlu pengujian ulang komponen bersama dan penggabungan oleh PM.

## Bukti revisi atas tinjauan 3de3ba78

| Butir | Baseline | Sesudah |
|---|---|---|
| 1. Hak bukti | 6 dari 24 tes SQL gagal, termasuk bukti PO melalui Faktur yang pembuatnya berbeda. | 24/24 lulus. Tambahan regresi Draf Faktur lama gagal 1 sebelum perbaikan lanjutan, lalu 27/27 lulus. Cakupan meliputi kedua RPC, hak foto RLS, ringkasan, pembuat yang berbeda, dan akses per peran. |
| 2. Rute | 4 dari 29 tes SQL dan 1 dari 9 tes domain gagal. Browser tidak menampilkan galat baris, dan kedua transaksi bisa menyimpan benturan dalam urutan Khusus lalu Reguler. | SQL 29/29, domain 9/9, 4 browser lulus termasuk dua arah transaksi sungguhan. Dua duplikasi transaksi dilewati di proyek lain. Rute lama tetap memberi jam terakhir. |
| 3. Tugas Owner | 8 dari 77 tes SQL gagal dan tautan langsung gagal di Chromium 360. | SQL 77/77 dan browser 3/3. Draf, selesai, foto berhasil dibuka, pelaku nyata, serta status dan Final diperiksa. |
| 4. Panel dokumen | 2 tes browser gagal. Final belum punya tautan tugas, Void belum memperbarui status. | 6/6 lulus di tiga proyek. Status, tautan dan kontrol Atur ulang mengikuti hasil server dalam detail yang sama. |
| 5. Audit | 11 dari 20 tes SQL gagal, termasuk audit kosong dan pelaku keputusan. | 20/20 lulus. Audit keputusan dan jadwal memakai akun sesi, waktu server, dan akses bukti. |
| 6. Bukti Faktur lama | 3 dari 27 tes SQL gagal. Alasan GPS dapat menggantikan bukti wajib. | 27/27 lulus. Foto saja tetap dapat dipakai untuk laporan gagal Faktur lama. Alasan GPS PO diuji terpisah. |
| 7. Regresi pengambilan dan Checkpoint Owner | Sebelumnya tes bisa melapor melalui RPC saat jadwal berikutnya masih di masa depan. Skenario browser Faktur lama menolak regresi pengecualian GPS yang salah. | SQL 35/35. Browser menjalankan laporan, atur ulang, lonceng, foto, dan keputusan PO/Faktur lama tanpa mengganti aksi dengan RPC. Uji Owner mengirim alasan GPS dan bukti serta memastikan akun dan status tersimpan. |
| 8. Pagination nyata | 14/14 gagal pada pengukuran awal tanpa gulir otomatis. | 32/32 untuk tujuh layar di semua peran terkait pada 360×720 dan 1280×720. Dua pembanding Supplier juga lulus. |
| 9. Aksi tujuan | 9 dari 10 tes SQL gagal dan browser tidak menandai outlet aktif. | SQL 10/10. Browser menguji rincian sesuai izin, semua tercatat, pilihan luar jadwal eksplisit dan rincian antrean lokal. |

Pengujian upgrade 09107 → 09113 mempertahankan keputusan dan total Faktur lama, fallback rute lama, dan baris Berangkat lama. Pemasangan migrasi dari database kosong berhasil, dan pgTAP final lulus 3.509 pemeriksaan pada 92 berkas. Pemuatan contoh lokal P3a setelah reset gagal karena fixture memakai Inventory untuk membuat PO, yang sejak aturan akses Purchasing tidak diizinkan. Uji database dan browser menggunakan fixture sintetis per tes.

## Regresi CI 49242503652

Tiga jenis kegagalan browser tercatat pada CI baseline. Sembilan kejadian direproduksi di build lokal 3de3ba78. Pilihan proyek mengikuti daftar CI dan juga meliputi Chromium 360.

| Pemeriksaan | Temuan baseline | Hasil setelah revisi |
|---|---|---|
| P14z Maintenance | Cacat layar. Bilah validasi 79 px di atas dasar wadah pada Chromium 1280. | Lulus ambang ≤1 px pada Chromium 360 dan 1280. Pengerjaan Tugas maintenance juga lulus. |
| P35 Owner, Manager, Logistik | Ekspektasi menu lama masih meminta Ambil barang dan judul CheckPoint. | Tiga peran lulus di ketiga proyek. Cakupan mencakup sidebar, tautan langsung, pengalihan kedua alamat lama, serta Catat dan Pantau. Empat peran Head Office lain dan tiga jabatan Crew juga diuji. |
| P9t Faktur dari PO | Cacat layar. Pemuatan panel pengambilan tampil sebagai pemuatan dokumen penuh ketika mengganti PO. | Lulus di ketiga proyek dengan pemeriksaan posisi serta tinggi kartu, barang lama selama pemuatan, dan pilihan PO yang dipakai ulang. |

Log CI turunan hanya memuat ketiga kelompok browser tersebut. Job `check` Linux gagal dengan HTTP 403 saat pemasangan dependensi. Pemeriksaan lokal memakai dependensi sesuai lockfile. Dua kasus tambahan di database kosong, Penjualan dan Rencana Produksi, semula berhenti karena pemilih tombol ambigu. Uji ulang di dua ukuran lulus 4/4. Dari tiga berkas CI lengkap, 120 skenario lulus setelah uji ulang dan 36 dilewati sesuai cakupan proyek.

## Pembandingan V3 pada dua tema

Ukuran 360 px dan 1280 px pada Chromium. Cek Hub untuk kartu gradasi bersama, tombol dasar/outline, status berikon, dan tabel gulir. WebKit 360 dipakai untuk regresi interaksi. V3 menjadi acuan bagian dan perilaku. Warna tema gelap diambil dari token aplikasi aktif.

| V3 | Bukti revisi | Beda yang dicatat |
|---|---|---|
| 01 Catat | alur4-cp, checkpoint-semua-tercatat, checkpoint-rincian | Tata letak HP menaruh formulir di atas. Daftar tujuan tampil sebagai tabel kartu bersama. Nama yang diketuk mengisi pilihan atau membuka rincian. State akhir menyediakan aksi luar jadwal bila masih ada pilihan. |
| 02 Pantau | pantau, cpLaporan-terbuka, cpLaporan-tertutup | Ringkasan dan tabel bersama, dengan filter serta ikon aksi. Bukti antrean perangkat dibuka terpisah dari catatan server. |
| 03 Hari tanpa jadwal | alur4-checkpoint-tanpa-jadwal | Tanggal dan jumlah jadwal berikutnya dari server. Daftar pengambilan tetap mengikuti tugas yang tersedia. |
| 04 Alasan lokasi | alur4-checkpoint-alasan-lokasi, konfirmasi-po | Dialog bersama dengan Batal/Kirim. Ambil barang dari PO hanya merekam GPS, sesuai keputusan PM. |
| 05 Reguler dan 06 form rute | alur4-rute-reguler, aturRute, alur4-rute-form | Tabel bersama menggantikan peraga V3. Galat muncul pada baris penyebab, termasuk konflik Khusus dan Reguler. |
| 07 Pemilih jam | alur4-pilih-jam | Pilihan per 5 menit lewat tombol dan menit bebas lewat ketikan. Escape hanya menutup popup. |
| 08 Maintenance | mtKartuTutup, mtKartuValidasi, status-maintenance | Kartu mengikuti Hub. Empat status tampil dengan ikon masing-masing. |
| 09 Validasi dan 10 Verifikasi | mtDet1, mtDet2 | Informasi dan hasil/validasi berdampingan di laptop. Riwayat berada di bawah. Bilah aksi selalu berada di dasar area halaman. |
| 11 Tugas | mtTugas, mtDet3, mtDet4 | Owner dan Logistik memakai bilah pelaksana. Hasil yang menunggu verifikasi tampil baca saja. |
| 12 PO dan 13 Faktur | po, faktur, konfirmasi-po | Panel Faktur dari PO baca saja. Pemuatan panel mendapat pesan khusus dan posisi kartu barang tetap. |
| 14 Lapor kerusakan | alur4-lapor-owner | Owner memilih outlet, Crew memakai outlet akunnya. Pagination memberi ruang di atas bilah Simpan. |
| 15 Komponen | alur4-pilih-jam, alur4-rute-form, status-maintenance, kelola-kategori | Hub memuat pemilih, status, aksi tujuan, dan pagination. Kelola kategori memakai outline dengan Settings2. |

Sebanyak 108 tangkapan V3 berpasangan dengan warna terhitung untuk teks, latar, dan garis tepi pada judul, tombol, tautan, status, dan kartu. Ikon dicatat dari SVG. Tangkapan dialog dan beberapa detail pada HP mengikuti posisi gulir saat aksi diuji. Uji warna menonaktifkan transisi CSS agar pembacaan dilakukan setelah tema berubah. [Tangkapan V3 dan warna terhitung](qa-screenshot/p91/revisi/v3/)

### Angka pagination revisi

Ukur semua tombol yang tampil dan pemilih ukuran sebelum interaksi otomatis, setelah pengguna menggulir mentok, setelah ukuran berubah, dan pada halaman terakhir. Setiap kontrol dibandingkan dengan viewport dan setiap wadah yang dapat memotongnya. Dasar diukur langsung dari bingkai area gulir, dengan bilah Simpan sebagai tepi area yang tersedia di Lapor kerusakan.

Pada baseline Ambil barang 26 baris, tepi bawah kontrol mencapai y=1.035 px di HP dan y=1.034 px pada 1280, melewati viewport 720 px. Setelah perbaikan, tidak ada kontrol terpotong di 384 pengukuran. Pada posisi mentok, jarak ke dasar area terukur 16,00–16,44 px. [Data ukuran dan tangkapan pagination](qa-screenshot/p91/revisi/pagination/)

## Hasil browser dan build revisi

Tes terkait P91 lulus 94 skenario setelah uji ulang pengukuran warna. Dua duplikasi transaksi dilewati. Putaran terakhir pada tiga proyek lulus 27/27, termasuk pembukaan foto Checkpoint asli dari dialog rincian lewat tautan bertanda tangan. Pagination lulus 34/34, termasuk 2 pembanding seluruh daftar CK terhadap Supplier. Typecheck, lint, unit, dan build lulus. Lint mencatat tiga peringatan lama.

CI cabang setelah push, perangkat fisik, dan login Google sungguhan masih perlu diverifikasi. Integrasi P88 dan P89 menunggu kabar PM.

## CI 49254411227 dan pembanding main

Build lokal `b6da5ad9` dan `8ab92b66` memakai database sintetis C#3 dan skenario yang sama pada Chromium 360 dan 1280. Tabel mencatat hasil per skenario yang terdaftar di CI. Urutan ukuran dalam setiap sel adalah 360 / 1280.

| Skenario | Main b6da5ad9 | P91 8ab92b66 | Penyebab |
|---|---|---|---|
| P46 pilih teman | Lulus / lulus | Gagal / gagal | Pagination bergeser dari kaki tabel. |
| P48 Rekap dan Periksa foto | Lulus / lulus | Gagal / gagal | Dasar daftar bergeser relatif terhadap Supplier. |
| P51 daftar Freelance | Lulus / lulus | Gagal / lulus | Selisih dasar terhadap Supplier. |
| P52 Pengaturan gaji | Lulus / lulus | Gagal / lulus | Perbandingan posisi terhadap Supplier. |
| P55 Penyesuaian gaji | Lulus / lulus | Gagal / lulus | Perbandingan posisi terhadap Supplier. |
| P56 Seblak Berkah | Lulus / lulus | Gagal / lulus | Perbandingan posisi terhadap Supplier. |
| P84 Inventori Stok dan Supplier | Lulus / lulus | Gagal / lulus | Selisih ruang bawah Supplier. |
| P8e3 Bahan Baku | Lulus / lulus | Gagal / lulus | Kontrol mulai di atas akhir tabel. |
| P8e3 Supplier | Lulus / lulus | Gagal / lulus | Kontrol mulai di atas akhir tabel. |
| P8e3 Acuan Packing | Lulus / lulus | Gagal / lulus | Kontrol mulai di atas akhir tabel. |
| P8e3 Rencana Produksi | Lulus / lulus | Gagal / lulus | Kontrol mulai di atas akhir tabel. |
| P8e3 Log Produksi | Lulus / lulus | Gagal / gagal | Kontrol memotong tabel atau baris terakhir. |
| P8e3 Contoh komponen | Lulus / lulus | Gagal / lulus | Kontrol mulai di atas akhir tabel. |
| Isian angka, Jumlah kemasan | Gagal / gagal | Gagal / lulus | Dua tombol Buat Rencana muncul ketika daftar kosong. |
| P51 fokus galat duplikat | Lulus / lulus | Lulus / lulus | CI gagal sekali lalu lulus pada retry. |

Ketujuh menu P8e3 lain juga lulus pada kedua build. Hasil main 44 lulus dan 2 gagal. Hasil P91 awal 29 lulus dan 17 gagal pada skenario yang sama.

Setelah cakupan pagination diperbaiki, semua skenario tata letak di tabel pembanding lulus. Paket terpilih lulus 112, dengan 2 dilewati sesuai profil WebKit. P8e3 mencakup 13 menu pada ketiga proyek. Pemeriksaan judul, bilah cari, tabel, dan kaki daftar terhadap Supplier lulus pada kedua ukuran Chromium.

Ketujuh daftar P91 tetap lulus dengan 25/26/117 baris untuk setiap peran yang tercakup. Pada 384 pengukuran Chromium, tidak ada tombol atau pemilih terpotong. Jarak bawah saat mentok 16,00–16,44 px. Tangkapan akhir 360×720 dan 1280×720 tetap memperlihatkan tabel bersama, kontrol yang bisa dijangkau, dan bilah Simpan terpisah pada Lapor kerusakan. [Angka dan tangkapan tujuh daftar](qa-screenshot/p91/ci-49254411227/)

Isian angka Rencana Produksi lulus 4/4, meliputi Batch produk dan Jumlah kemasan pada kedua ukuran Chromium. Asersi format dan penolakan masukan tetap sama.

P51 fokus duplikat lulus 15/15 tanpa retry, lima kali pada masing-masing profil Chromium 360, Chromium 1280, dan WebKit 360. Kegagalan sesaat dari CI tidak muncul saat membandingkan kedua build lokal.

Paket 112 tes pagination juga mencakup sepuluh kasus yang gagal di shard WebKit CI, yaitu P46, P55, P56, P84, dan enam menu P8e3. Semuanya lulus. Dua skenario yang dilewati sesuai profil WebKit adalah pembanding seluruh sidebar CK dan P48.

Regresi V3 terakhir lulus 51/51, 17 di tiap profil. Cakupan meliputi dua tema, ikon dan warna terhitung, tujuan serta bukti Checkpoint, pemilih jam dan rute, panel Final/Void, pekerjaan Maintenance Owner, serta pengambilan PO dan Faktur lama. Tangkapan per bagian V3 dan data pagination tetap tersedia di bagian sebelumnya.

Typecheck, lint, unit, dan build terakhir lulus. Lint mencatat tiga peringatan lama. CI setelah push, perangkat fisik dan login Google sungguhan belum diperiksa.

## Tindak lanjut peninjau kedua

1. **Tanggal benturan Reguler.** Skema lama gagal 5/33 pemeriksaan. Outlet dan jam Tambah rute lampau masih mengunci simpan, dan tiga penolakan hari ini atau mendatang belum menyebut tanggal. Skema baru lulus 33/33. Ketiga profil browser menerima simpan dengan outlet dan jam yang hanya dipakai Khusus lampau serta menampilkan tanggal benturan pada barisnya. Uji transaksi masih menolak benturan untuk kedua urutan penyimpanan. Instalasi bersih sampai 09114 berhasil dan peningkatan mempertahankan isi baris Jadwal Khusus.

2. **Aturan PO.** Lulus 41/41 pgTAP, termasuk penolakan Purchasing bukan pembuat, Inventory, tanggal lampau, alamat lain kosong, dan tujuan tak dikenal. Rencana Draf pembuat tetap utuh setelah dua penolakan akses. Lima penolakan baru di tes juga lulus pada skema sebelumnya karena aturan server sudah berlaku.

3. **Nama outlet panjang.** Sebelum perubahan, tepi kanan status mencapai x=601,91 px pada HP 360. Setelah perubahan, nama tampil satu baris dengan elipsis pada lebar 128 px dan pil Status selesai di x=298,84, di dalam tepi area tabel x=326 tanpa gulir samping. Formulir berakhir di x=344. Chromium dan WebKit 360 lulus, begitu juga pemeriksaan batas formulir di Chromium 1280. Tabel laptop menyediakan gulir mendatar untuk melihat sisa kolom pada contoh nama panjang ini. [Ukuran](qa-screenshot/p91/tinjauan-kedua/ukuran-checkpoint.json) · [Tangkapan terang dan gelap](qa-screenshot/p91/tinjauan-kedua/)

4. **Dialog Maintenance.** Chromium 360 gagal pada build lama yang masih mencantumkan “laporan terpilih”. Alur P36 lulus pada tiga profil setelah pembaruan, termasuk memastikan laporan berubah menjadi Terverifikasi. [Tangkapan dialog terang dan gelap](qa-screenshot/p91/tinjauan-kedua/)

Putaran akhir lulus 3.519 pgTAP dalam 92 berkas dan 31 skenario browser. Dua pengulangan transaksi dilewati sesuai profil. Typecheck, lint, unit, dan build juga lulus. Lint mencatat tiga peringatan lama. CI setelah push, perangkat fisik, dan login Google belum diverifikasi.

## Regresi setelah main P88

- Baseline P91 `0b1c02b7` hijau di CI #49291144266. Upgrade lokal dari main `3bed22e0` menerapkan 14 migrasi P91. Jam, batas dan status Berangkat lama tetap tersimpan. Keputusan dan total Faktur lama, fallback batas rute, arsip gaji, dan slip resmi sintetis tetap utuh. Instalasi bersih hingga 09114 dan 3.617 pgTAP dalam 92 berkas lulus.
- Paket pagination lulus 89 skenario. Satu pembanding Supplier dilewati sesuai profil WebKit. Paket mencakup 13 menu P8e3 dan perbandingan judul, bilah cari, tabel, serta kaki daftar sidebar CK terhadap Supplier pada dua ukuran Chromium.
- Ketujuh daftar P91 diuji per peran dengan 25, 26, dan 117 baris. Seluruh 384 pengukuran Chromium memuat pemilih dan empat tombol tanpa kontrol terpotong. Jarak bawah saat mentok 15,56–16,00 px. [Hasil ukur dan tangkapan 360×720 serta 1280×720](qa-screenshot/p91/integrasi-p88/)
- Uji alur lulus 70 skenario, dengan dua duplikasi uji transaksi dilewati. Owner dapat memutus Foto dan Rekap sesuai P88. Foto, audit, periode tertutup, dan hak Manager diperiksa. Alur P91 menguji Owner melapor dan mengerjakan tugas, Manager memeriksa satu laporan, serta rute, Checkpoint, panel PO/Faktur, dan status V3. [Tangkapan kartu terbuka, detail verifikasi, Tugas maintenance, dan warna terhitung pada kedua tema](qa-screenshot/p91/integrasi-p88/)
- Paket akhir berkas konflik lulus 71 skenario di tiga profil. Empat skenario dilewati sesuai profil WebKit. Paket mencakup angka Batch produk dan Jumlah kemasan, bilah Maintenance, serta pagination P88 di bagian Alur 4 termasuk saat kartu berisi 117 baris dibuka. Putaran pertama gagal sekali pada pengukuran detail Rencana Produksi untuk Purchasing di Chromium 1280. Kasus itu lulus 12 kali pada uji terpisah dan lulus dalam uji ulang seluruh paket. Penyebab kegagalan sesaat belum terkonfirmasi.
- Total putaran akhir 230 browser lulus, 7 skip sesuai profil. Typecheck, lint, unit, dan build lulus. Lint mencatat tiga peringatan lama di berkas dokumentasi. CI hasil merge, perangkat fisik, dan login Google belum diverifikasi.

## Tindak lanjut rute offline dan nama tujuan

1. **Rute efektif dan RPC lintas hari.** Baseline gagal 7 dari 15 pemeriksaan. Data Khusus 15.00 tampil 09.00 dan Tiba offline 14.00 ditolak karena tidak ada sebab telat. Kasus sebaliknya memasukkan Tiba 14.00 sebagai Tepat dengan Reguler 16.00, padahal Khusus 13.00. Setelah migrasi, tes lulus 15/15. Kiriman pertama menyimpan batas 15.00 dan penilaian waktu Tepat pada tanggal kemarin WIB. Kiriman kedua meminta sebab dan menyimpan batas 13.00 serta penilaian Telat setelah sebab terisi. Keduanya tetap berstatus Perlu dicek karena offline. Tes juga memeriksa pengiriman ulang, penolakan duplikat dan antrean lewat 72 jam, fallback tanpa jam, benturan hari ini dan mendatang, serta catatan lama yang sudah disimpan.

   Peningkatan 09114 ke 09115 mempertahankan isi semua baris Checkpoint dan Jadwal Khusus pada database sintetis. Instalasi bersih lulus 3.632 pgTAP dalam 93 berkas.

2. **Nama tujuan lengkap.** Build lama gagal di Chromium 360 setelah pilihan dan batas tiba berubah karena nama lengkap belum tampil. Build baru lulus di Chromium 360, Chromium 1280, dan WebKit 360. Dua nama outlet berawalan sama dibuka satu per satu. Tes mengukur semua bagian teks pada tooltip terhadap kotaknya dan viewport, memeriksa Status utuh saat tertutup, lalu mengetuk ulang outlet aktif dan memeriksa draf keterangan. Pemilihan langsung ke outlet lain dan Escape juga lulus. Aksi rincian server serta bukti antrean perangkat tetap teruji. [Tangkapan 360 dan 1280 terang/gelap serta ukuran Status](qa-screenshot/p91/rute-offline-nama/)

Regresi akhir lulus 43 browser, dengan 2 duplikasi uji transaksi dilewati. Tes nama panjang lulus 12 kali tambahan. Typecheck, lint, unit, serta build lulus. Lint memuat tiga peringatan dokumentasi lama. CI setelah push, perangkat fisik, dan login Google belum diverifikasi.

## Regresi setelah main P89

- Instalasi bersih lokal C#3 menerapkan 09001 P88, 09002 P89, lalu 15 migrasi P91 dari 09100 sampai 09115. Isi migrasi main diperiksa dengan Git. Sebanyak 3.663 pgTAP pada 94 berkas lulus, termasuk 31 pemeriksaan rincian Beranda P89 dan 15 pemeriksaan batas rute historis P91.
- Peningkatan dari skema main `40285b30` lulus dengan data sintetis Berangkat, Faktur lama beserta keputusan dan total, rute lama tanpa jam khusus, arsip gaji, dan slip resmi. Definisi fungsi Beranda dan sumber gaji P89 sama sebelum dan sesudah peningkatan.
- Typecheck, lint, unit, dan build lulus. Lint mencatat tiga peringatan lama pada berkas dokumentasi.
- Paket Alur 4 lulus 61 skenario di Chromium 360, Chromium 1280, dan WebKit 360. Dua duplikasi transaksi dilewati. Cakupan meliputi nama tujuan lengkap dan ketuk ulang, bukti offline dan server, Owner, rute historis, PO/Faktur, Maintenance, serta Laporan Checkpoint dengan data sintetis melalui P90.
- Paket pagination lulus 89 skenario dengan satu pembanding Supplier dilewati sesuai profil WebKit. Pada 384 pengukuran Chromium, pemilih dan empat tombol terlihat tanpa terpotong. Jarak bawah saat mentok 15,56–16,00 px. [Ukuran tujuh daftar dan tangkapan Laporan Checkpoint 360/1280](qa-screenshot/p91/integrasi-p89/)
- Kalender bulan lulus 117 skenario, termasuk 105 kombinasi layar dan peran pada matriks P89. Owner dan Manager diuji saat memilih bulan Laporan Checkpoint pada ketiga profil. Paket pagination P88 terpilih lulus 75 skenario, termasuk kartu Maintenance terbuka, Beranda, Seblak Berkah, Pengajuan saya, dan halaman gaji.
- Uji komponen bersama mencakup rincian Beranda HRD, kartu Temuan periode, nama di formulir dan menu akun, dialog keputusan, jam kerja, Freelance, serta Banding. Satu uji resize Jadwal sempat membaca kotak kontrol yang sudah berubah dan gagal. Pengukuran diperbaiki dengan ambang yang sama. Uji fokus akhir lulus 82 skenario dengan 8 pengulangan dilewati sesuai profil. Uji resize lulus 12 pengulangan tambahan.
- Hasil akhir per tes dan profil adalah 452 lulus dan 13 dilewati. [Kalender Laporan Checkpoint terang/gelap pada HP dan laptop](qa-screenshot/p91/integrasi-p89/). CI hasil merge, perangkat fisik, dan login Google belum diverifikasi.

## Tindak lanjut peninjau integrasi P89

### Jam kerja

Uji awal gagal di tiga profil karena dua input jam setinggi 36 px dan kedua isian toleransi 32 px. Setelah penyesuaian, keempat input berukuran 36 px. Tepi atas dan bawah sejajar di tiap baris, kedua kolom sejajar, dan seluruh isian serta tombol jam berada di dalam area yang terlihat. Uji lulus di Chromium 360×800, Chromium 1280×720, dan WebKit 360×800.

Simulasi sementara menggeser isian Jam pulang 12 px ke bawah. Kedua Chromium gagal pada pemeriksaan keselarasan dan posisi tombol di dalam isian. [Data ukuran](qa-screenshot/p91/tinjauan-integrasi/ukuran-jam-kerja.json) · [Tangkapan HP dan laptop pada kedua tema](qa-screenshot/p91/tinjauan-integrasi/)

### Pemetaan asersi P38 lama

Pembandingnya `tests/p38-pengambilan-faktur.spec.ts` pada `42e43c86`. Nomor baris mengacu ke [brief P91](../../brief/P91-revisi-uji-alur4.md#L81).

| Asersi atau langkah pembuktian lama | Cakupan sekarang |
|---|---|
| RPC baca PO sukses, judul PO terlihat, panel belum ada pada dokumen tanpa jadwal | Dipulihkan di P38, sebelum mengubah Draf PO. Panel kemudian muncul di form PO sesuai baris 84. |
| Sakelar awal mati, tanggal lampau dan tanpa rute ditolak dengan pesan spesifik, tanggal hari rute diterima tanpa pesan | Dipulihkan pada PO di P38. Sakelar untuk membuat jadwal Faktur gugur sesuai baris 84 dan 88. P38 menguji Faktur dari PO tetap baca saja dan menautkan tugas. P38 pgTAP menolak pengiriman jadwal baru lewat RPC Faktur. |
| Pilih Alamat lain, isi alamat serta catatan, halaman tetap selebar viewport, simpan tanpa alamat menampilkan satu peringatan | Dipulihkan pada PO di P38 sesuai baris 84 dan 116. |
| Pengaturan rute sedang dimuat menahan Simpan Draf, pesan hanya sekali, alamat tetap ada sesudah pemuatan | Dipulihkan pada PO di P38. Respons RPC ditahan ketika halaman kembali terlihat, lalu alamat diperiksa setelah respons dilepas. |
| Isi jumlah Diterima di tabel Faktur dari PO dan lampirkan nota sebelum menyimpan | Cakupan Faktur dari PO ada di `p14a-peran-purchasing.spec.ts` pada alur Inventory dan `p14b-nota-cek-harga.spec.ts` pada alur nota, jumlah diterima, dan stok. `p9t-konfirmasi-di-daftar.spec.ts` menjaga pemuatan tabel penerimaan. Perilaku ini tetap berlaku sesuai baris 90. |
| Simpan Draf sukses, respons berstatus Draf, payload pengambilan berisi jenis tujuan dan alamat, alamat terlihat dalam detail, tugas belum ada | Dipulihkan di P38 pada PO, dengan pemeriksaan tambahan tanggal dan catatan. Siklus Draf mengikuti baris 84–85. |
| Batal mengubah alamat memerlukan dialog Buang lalu menampilkan alamat tersimpan | Dipulihkan di P38 pada PO. |
| Simpan Final sukses dengan ID dan nomor yang sama, payload tidak mengirim pengambilan ulang, detail alamat tetap terlihat | Dipulihkan di P38 pada PO, dengan status Menunggu dan satu tugas berisi jumlah PO sesuai baris 85–86. Status Diterima Faktur tetap teruji di skenario Faktur lama. Penyegaran tanpa navigasi dan Void diuji di `p91-panel-pengambilan.spec.ts`. |
| Daftar Ambil barang menampilkan Status di kolom kedua, tujuan dan Menunggu terlihat, Status HP berada sebelum Aksi | Status dan tujuan diuji di P38 pada tab Catat setelah pengalihan alamat lama. Tugas lampau yang masih boleh dilaporkan tampil Tidak terambil sesuai cakupan baris 83. Menunggu diperiksa pada tugas baru sebelum tanggal fixture dimundurkan. Geometri Status dan Aksi mengikuti baris 116. |
| Laporan alasan Barang belum siap, keterangan dan foto, konfirmasi di luar jadwal, tombol Kirim aktif, RPC laporan sukses, status Menunggu konfirmasi | P38 memeriksa Keterangan, foto, konfirmasi di luar jadwal, tombol, RPC dan status pada alur PO. Alasan Barang belum siap dan penolakan laporan tanpa bukti tetap diuji pada Faktur lama sesuai baris 89. |
| Lonceng membuka dokumen sumber dan dialog memuat supplier, barang, alasan, keterangan serta tautan foto | Dipulihkan di P38 untuk PO dan Faktur lama. Tujuan lonceng mengikuti baris 87 dan 89. Kedua alur juga membuka tautan foto. Pembaca Faktur yang bukan pembuat tidak mendapat aksi konfirmasi. Pembatasan rincian bukti server diuji di `p91_bukti_pengambilan.test.sql`. |
| Terima menampilkan satu pesan saat pemuatan ditahan, aksi konfirmasi hilang, alamat tetap terlihat, status tersimpan Dikecualikan | Dipulihkan di P38 pada PO. P38 browser memeriksa Tolak pada Faktur lama. `p38_pengambilan_faktur.test.sql` menguji kedua sumber, penutupan 72 jam, penolakan telat, dan total Faktur. |
| Owner membuka dialog Koreksi lewat nomor dokumen | Dipulihkan di P38 dari tab Pantau menurut baris 83. Dampak simpan koreksi diuji di `p38_ambil_barang.test.sql`. |
| Faktur lama tetap bisa disimpan Final oleh Inventory setelah rute dibatalkan. Pesan perlu atur ulang terlihat, RPC atur ulang sukses, satu pesan hasil, peringatan hilang, nomor tetap, pengecualian uji dibersihkan | Dipulihkan di P38 melalui fixture Draf Faktur lama sesuai baris 89. P38 juga menguji atur ulang PO serta penolakan tanggal lampau pada keduanya. `p38_pengambilan_faktur.test.sql` memeriksa hasil tersimpan dan penolakan lintas peran. |

Tangkapan pemilih alamat di form Faktur gugur sesuai baris 84 dan 88. Bukti panel PO, Faktur baca saja, Pantau dan konfirmasi mengikuti skenario P38 serta [tangkapan V3](qa-screenshot/p91/revisi/v3/).

Kedua alur P38 lulus di tiga profil. [Dialog Koreksi dari Pantau pada kedua ukuran dan tema](qa-screenshot/p91/tinjauan-integrasi/)

### Freelance

Enam skenario lulus untuk HRD dan Owner di Chromium 360, Chromium 1280, dan WebKit 360. Label persis “Jam pulang (WIB)” menemukan satu isian yang dapat diisi. Tombol pemilih memiliki nama sendiri. Tes mengisi 07:50 lewat label dan memeriksa penolakan sebelum jam masuk, lalu menyimpan 16:00 dan memeriksa status Manual pada baris.

## Tinjauan mockup sebelum gabung

**CI 49340616174.** Selasa 15 Des WIB memuat outlet 01–04 pada jadwal lokal. Tes lama bisa lulus bila tombol luar jadwal belum muncul saat diperiksa. Dengan menunggu tombol tampil lalu mengambil cabang lama, Chromium 360 gagal pada opsi ^01- seperti CI. Opsi itu memang dikeluarkan dari mode luar jadwal. Fixture jadwal browser menghilangkan ketergantungan pada tanggal dan waktu render. P38 lulus 3/3 dengan laporan dan sinkronisasi nyata pada C#3.

1. Build awal gagal pada label yang hilang dan posisi pemilih PO berbeda 24 px di laptop. Build baru lulus 8/8. Label dapat dibaca di Catat, Atur rute, PO dan Lapor kerusakan. Kartu PO punya bingkai dan kedua input sejajar. [Tangkapan](qa-screenshot/p91/tinjauan-v3/)

2. Build awal laptop memotong Loceret 12 px dan Warujayeng 42 px. Setelah penyesuaian lebar, 4/4 lulus termasuk ukuran nama pada HP dan laptop. [Tangkapan](qa-screenshot/p91/tinjauan-v3/)

3. Tes urutan judul gagal pada build awal di kedua ukuran. Setelah panel dipindah, 6/6 lulus, termasuk panel Final/Void dan kartu barang saat mengganti PO. [Tangkapan](qa-screenshot/p91/tinjauan-v3/)

4. Lulus 2 skenario Chromium 360/1280. Kartu mengisi lebar area, ikon terpusat dengan warna primary, jadwal berikutnya dan aksi luar jadwal tetap tersedia. [Tangkapan](qa-screenshot/p91/tinjauan-v3/)

5. Lulus 2 skenario Chromium 360/1280. Aksi Tambah jadwal reguler memakai varian utama pada HP dan laptop. Form tetap membuka dan memvalidasi baris. [Tangkapan](qa-screenshot/p91/tinjauan-v3/)

6. Lulus 4 skenario Chromium 360/1280. Judul menampilkan Selasa, 15 Des 2026 · Jam server 07.46 WIB. Catat menampilkan Dalam waktu dan Perlu dicek sesuai fixture. Pantau menampilkan Periode. [Tangkapan](qa-screenshot/p91/tinjauan-v3/)

7. Lulus 4 skenario Chromium 360/1280. Detail validasi dan verifikasi memakai nomor dan nama aset. Mulai dan Selesai berada di Hasil. Alur validasi, pengerjaan, serta verifikasi tetap lulus. [Tangkapan](qa-screenshot/p91/tinjauan-v3/)

8. Lulus 2 skenario Chromium 360/1280. Jam 21 dan menit 55 tersorot dan utuh ketika popup dibuka. Terapkan jam, ketik menit bebas dan Escape tetap berfungsi. [Tangkapan](qa-screenshot/p91/tinjauan-v3/)

9. Lulus 27 skenario di tiga profil. Catat dan Pantau menampilkan nomor, status dan batas masing-masing, centang catatan server, serta antrean offline terpisah. Nama panjang terbaca dan Status utuh. Pemilihan, ketuk ulang, rincian, bukti dan pengiriman lokal tetap lulus. [Tangkapan](qa-screenshot/p91/tinjauan-v3/)

10. Lulus 6 skenario di tiga profil. Empat pasangan outlet dan batas Selasa terukur pada empat posisi vertikal di HP. Pada laptop daftar tetap ringkas dan form masih lulus aturan jam serta outlet. [Tangkapan](qa-screenshot/p91/tinjauan-v3/)

11. Lulus 12 skenario di tiga profil. Ketikan menit bebas, pilihan 21:55, tombol Terapkan jam, dan Escape diverifikasi di butir 8 serta dijalankan ulang. [Tangkapan](qa-screenshot/p91/tinjauan-v3/)

### Regresi akhir tinjauan V3

P38 dan panel PO/Faktur lulus 12/12 di tiga profil. Setelah Terima, Pantau dimuat ulang dan Koreksi diuji pada status Dikecualikan. Validasi tanggal non-rute memakai jadwal dari respons form yang sama. [Tangkapan panel Faktur dan Koreksi](qa-screenshot/p91/tinjauan-v3/)

Pagination lintas menu lulus 60 skenario Chromium di lebar 360 dan 1280, termasuk pembanding daftar CK terhadap Supplier dan lanjutan P8e3. Pada 384 pengukuran P91 dengan 25/26/117 baris, semua tombol dan pemilih utuh. Jarak bawah saat mentok 15.56–16.00 px. [Data ukuran](qa-screenshot/p91/tinjauan-v3/ukuran-pagination.csv)

Typecheck, lint, unit, dan build lulus. Unit mencatat 401 lulus dan 2 dilewati. Lint mencatat tiga peringatan lama di dokumentasi. Seluruh uji memakai data sintetis lokal C#3. CI setelah push, perangkat fisik, dan login Google belum diverifikasi.

## Tindak lanjut tinjauan 15 Des

### Keadaan luar jadwal dan antrean

Pada build lama `842b93b4`, tes baru gagal karena kartu Di luar jadwal hari ini tidak muncul dan Checkpoint masih menampilkan Rute hari ini 0 dari 0. Setelah perbaikan, paket Checkpoint lulus 39 skenario di Chromium 360, Chromium 1280, dan WebKit 360.

- Hari tanpa jadwal yang memiliki catatan server menampilkan kartu Di luar jadwal hari ini di Catat dan Pantau, nama tujuan, waktu dicatat, Status Perlu dicek, ikon centang, serta aksi Catat di luar jadwal dan Atur rute sesuai peran. Tidak ada angka 0 dari 0. Tes memeriksa Owner, Logistik, dan Manager.
- Antrean saja menampilkan ikon WifiOff, tulisan Di perangkat, dan Status Dalam antrean tanpa dianggap catatan server. Setelah tersambung, antrean dikirim dengan `jam_hp` jam perangkat, lalu baris berubah menjadi catatan server dengan centang dan waktu server.
- Campuran terjadwal dan luar jadwal tetap memakai Rute hari ini dengan hitungan outlet terjadwal; catatan luar jadwal tampil di daftar dengan status Perlu dicek. Hari tanpa rute dan tanpa catatan tetap menampilkan keadaan kosong.
- `p91-alur4.spec.ts` menyimpan catatan luar jadwal melalui akun Owner di Supabase lokal, memuat ulang, lalu memeriksa catatan yang sama di Catat dan Pantau. Regresi P38 untuk sinkronisasi dan pemeriksaan catatan juga lulus.
- Checkpoint nama panjang kembali memeriksa tepi kanan pemilih Outlet tujuan terhadap kartu dan kartu terhadap viewport. Asersi ini lulus pada build lama dan build baru; penambahannya memulihkan penjagaan regresi tata letak HP.

### Jam perangkat dan server

Build lama `842b93b4` gagal pada uji jam perangkat: saat perangkat offline pukul 21.15 WIB dengan server 08.46 WIB, header masih menampilkan `Jam server 08.46 WIB`. Build baru menampilkan `Jam perangkat 21.15 WIB` saat offline dan kembali ke `Jam server 08.46 WIB` setelah tersambung. Uji juga memastikan `jam_hp` yang dikirim adalah waktu aktual perangkat dan waktu catatan server tetap sesuai nilai resmi.

Tangkapan sintetis 360 dan 1280 pada kedua tema tersedia di [tinjauan-luar](qa-screenshot/p91/tinjauan-luar/). Uji memakai Supabase lokal C#3 tanpa data nyata; CI, perangkat fisik, dan login Google belum diverifikasi.

Typecheck, lint, unit, dan build lulus pada revisi ini. Unit mencatat 401 lulus dan 2 dilewati. Lint mencatat tiga peringatan lama pada dokumentasi.

## Susulan CI 49476046879

| Uji lokal C#3 | Sebelum | Sesudah |
|---|---|---|
| P90 data contoh | Asersi judul lama pada Validasi gagal di Chromium 360, Chromium 1280, dan WebKit 360. Dengan asersi Validasi diperbarui, asersi judul lama pada Verifikasi juga gagal di Chromium 360. | Lulus 3/3 pada ketiga profil. Judul lengkap diperiksa pada empat laporan sintetis. Seluruh cek tanpa foto, putusan Maintenance, dan persetujuan serta penolakan Checkpoint lulus. |
| P55, simpan sekali dengan catatan | CI sempat gagal di Chromium 360. | Lulus 12/12 pengulangan tanpa retry di Chromium 360 dengan tes yang sama. Kaitan dengan P91 belum terbukti. |

Percobaan memakai aplikasi dari `9b75d94f`. Layar detail Maintenance dan tes P90 identik dengan `842b93b4` sebelum pembaruan asersi. Seluruh data uji sintetis di Supabase lokal C#3. CI susulan belum diverifikasi.

Typecheck, lint, unit, build, dan `git diff --check` lulus. Lint mencatat tiga peringatan lama pada dokumentasi.


## Tindak lanjut tinjauan 836c4690

Pada build lama, catatan server dan antrean dengan ID berbeda hanya menghasilkan satu baris di Chromium 360/1280. Kartu tanpa formulir menyisakan **582 px** di kanan laptop, sehingga tidak selebar penuh. Setelah perbaikan, keduanya lulus di Chromium 360, Chromium 1280, dan WebKit 360.

- Dua baris tampil di Catat dan Pantau, tanpa jadwal maupun terjadwal, untuk ID berbeda. Baris server bercentang dan Dicatat; baris perangkat berikon WifiOff dan Di perangkat. Hitungan tetap 1 dari 2 outlet tercatat. Antrean milik akun lain dan salinan dengan ID sama tidak dibuka. Muat ulang tetap menampilkan dua baris.
- Dua pelaku uji: Owner menyimpan dua Tiba offline, Logistik menyimpan Tiba resmi pada outlet yang sama. Sinkronisasi lewat RPC lokal berhasil untuk outlet lain; outlet bentrok ditolak dengan pesan server, antreannya tetap satu dan pesan tampil sesudah muat ulang. Foto server terverifikasi tersimpan; Logistik lain tidak mendapat bukti atau keterangan rahasia. Hari tanpa rute diuji dengan data pengecualian sementara di C#3, tanpa override RPC.
- Kartu tanpa formulir selebar wadah pada 360 dan 1280. Setelah Catat di luar jadwal, formulir tampil di kanan kartu pada laptop dan di atas kartu pada HP. Atur rute tetap tersedia. 36 tangkapan sintetis terang/gelap 360/1280 tersedia di docs/modul/hrd/qa-screenshot/p91/tinjauan-antrean.


Putaran akhir paket Checkpoint lulus 48 skenario di Chromium 360, Chromium 1280, dan WebKit 360. Uji RPC dua pelaku diulang 3/3 setelah asersi retensi antrean ditambahkan. Typecheck, lint, unit, dan build lulus. Unit mencatat 401 lulus dan 2 dilewati. Lint mencatat tiga peringatan lama pada dokumentasi. CI setelah push, perangkat fisik, dan login Google belum diverifikasi.

## Temuan peninjau kedua pada ef040b98 (A sampai F)

Semua diuji lokal di Supabase jalur 3 dengan data sintetis. Tiap tes gagal pada kode `ef040b98` lalu lulus sesudah perbaikan (tes SQL: 6 dari 7 gagal sebelum migrasi 009116 dan 009117, 7 dari 7 lulus sesudahnya).

| Butir | Tes | Sebelum | Sesudah |
|---|---|---|---|
| A | `tests/p91-checkpoint-aman.spec.ts` (unggah gagal; kompresi telat setelah pindah tujuan) | Gagal: keterangan outlet A tampil di outlet B; peringatan foto tidak muncul | Lulus: outlet B kosong, bukti A tetap di antrean dan bisa dilihat |
| B | sama (alasan aman saat antrean lama sinkron dan simpan lokal gagal; kiriman baru saat antrean dikirim) | Gagal | Lulus: alasan dan keterangan tetap, kirim ulang terkirim sekali, antrean lama terkirim sekali |
| C | sama (penolakan duplikat menyegarkan data) | Gagal: hanya 1 pembacaan data hari | Lulus: pembacaan data bertambah tanpa muat ulang |
| D | `tests/p91-rute-koreksi.spec.ts` dan `supabase/tests/p91_jam_rute_efektif.test.sql` | Jam tampil "—"; `tiba_efektif` kosong | Jam 09.00 dan 12.30 di daftar dan editor |
| E | `supabase/tests/p91_jam_rute_efektif.test.sql` | Detik 09:00:10 dan 09:00:45 diterima; benturan menit lolos | Ditolak dengan pesan menit penuh; benturan per menit terdeteksi |
| F | `tests/p91-rute-koreksi.spec.ts` (Owner, Manager, Logistik) | Koreksi tampil di Catat untuk Owner dan Manager | Koreksi hanya di Pantau untuk Owner dan Manager; Logistik tidak pernah |

Hasil akhir lokal: 9 dari 9 skenario lulus di Chromium 360 dan Chromium 1280 (`p91-checkpoint-aman`, `p91-rute-koreksi`). Regresi: 251 lulus pada tes Atur rute, Checkpoint, pagination, dan menu (dua yang gagal adalah tes F sebelum perbaikan); 25 lulus pada tes pengambilan dan Checkpoint lain setelah perbaikan F. Satu kegagalan sesaat `p14z-bilah-penjaga` di Data Pembeli muncul pada run besar yang kena batas waktu dan lulus saat diulang sendiri; tidak terkait perubahan ini. Tes SQL rute lain (`p38_rute`, `p38_checkpoint`, `p91_checkpoint_rute_lampau`, dan lainnya) lulus. Typecheck, lint (0 galat, 3 peringatan lama), unit (435 lulus, 2 dilewati) dan build lulus.

Tangkapan 360 dan 1280, terang dan gelap, ada di [revisi-c3](qa-screenshot/p91/revisi-c3/). Di HP 360 jam Jadwal Khusus berada di kolom paling kanan tabel yang digeser (aturan tabel melebar), jadi tidak terlihat tanpa digeser; teksnya diverifikasi oleh tes.

Belum terbukti: tinggi laptop 1280×720 (proyek Chromium 1280 memakai tinggi 900); perangkat fisik; login Google sungguhan; CI GitHub pada commit ini; migrasi pada database kosong lewat reset penuh (migrasi diterapkan berurutan pada database jalur 3 yang sudah di 009115); bukti pagination lintas menu untuk 25/26/117 baris tidak diulang karena komponen tabel dan pagination tidak diubah.
