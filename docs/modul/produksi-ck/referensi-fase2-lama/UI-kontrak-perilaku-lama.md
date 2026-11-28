# UI - Produksi CK - D1 - keputusan 54-63

> Kontrak desain untuk target **v48 (fase 1)**. Acuan review PM: PRD repo utama pada commit **bd21cc6** (PRD disetujui owner), termasuk keputusan 54-63 dan US-1.1, US-1.2, US-1.8, US-1.9. D2 menargetkan v49; tidak dikerjakan pada tugas ini.
> **Catatan PM (17 Nov 2026):** PNG laptop sekarang memakai navbar versi **Opsi A** (tombol collapse di kiri breadcrumb; maskot saat diperkecil) dan berada di `../redesign-ui/screenshot/nav-final/` (nama frame di `../redesign-ui/manifest/nav-final-manifest.json`); PNG HP 360 dan Tablet 768 tetap di `screenshot/`. PNG laptop lama ada di `screenshot/arsip-laptop-1364-navbar-lama/` dan `screenshot/arsip-laptop-1100/` dan **bukan acuan**. Aturan breadcrumb: shadcn Basic (induk abu-abu dan bisa diklik, halaman aktif lebih gelap, menu `…` untuk jalur panjang, tidak ada di HP). Cakupan redesign seluruh SSN diatur di `docs/modul/redesign-ui/PRD.md`. Berkas bertanda "tidak ada di repo" (flow klik, skrip uji, direktori) berada di `/private/tmp` dan tidak ikut git. Helper JavaScript mockup adalah simulasi, bukan kode produksi. Yang mengikat dev: kontrak teks dan PNG.


Dibuat di salinan kerja Design-Codex (`/private/tmp/ssn-pck-d1`, sementara dan **bukan bagian repo**). PRD yang dibaca adalah [PRD](PRD.md); PRD salinan tidak diubah. Tidak menulis src/, PRD.md, CLAUDE.md, AGENTS.md, atau STATUS.md dan tidak melakukan commit/push/deploy. Frame SSN.pen hanya diakses lewat MCP sesuai izin owner.

## Sumber aktif dan tautan review

- **PCK-01 sampai PCK-51**, 51 tampilan/keadaan x HP 360, Tablet 768, Laptop 1364 = **153 frame native** dan **153 PNG layar**. PCK-47-51 baru setelah review PM; PCK-01-46 diperbarui pada bagian yang terdampak, termasuk penyebutan peran. Frame bertanda ARSIP bukan acuan D1.
- Flow end-to-end terbaru (`mockup/SSN-flow-end-to-end.html`, **tidak ada di repo**) memakai ekspor native terbaru. Tombol perangkat dan pemilih peran di panel luar aplikasi adalah alat review, bukan menu produk yang akan diimplementasikan.
- Direktori seluruh URL (`direktori-mockup.html`, **tidak ada di repo**), [peta alur D1](screenshot/MULAI%20-%20D1%20Produksi%20CK%20-%20Alur%20dan%20review.png), dan indeks canvas `atnLI`. Link flow aktif tersedia pada indeks canvas.
- Hasil uji fungsi pembuat (`mockup/flow/verification-results.json`, **tidak ada di repo**), pemeriksaan tautan dan asal frame (`mockup/flow/link-check-results.json`, **tidak ada di repo**), daftar frame sumber (`mockup/flow/native-frame-meta.json`, **tidak ada di repo**).
- Produk, bahan, tanggal, ID dan angka biaya dalam desain adalah **fiktif**. Contoh identitas memakai PERAN, tanpa nama orang atau kode akses asli.

## Keputusan yang sudah ditetapkan

Pertanyaan lama nomor 1-7 dihapus dari daftar terbuka karena sudah dijawab. Berikut penggantinya, bukan rekomendasi baru.

| Keputusan | Kontrak D1 yang diterapkan |
|---|---|
| 56 - nomor rilis | Produksi CK **v48 fase 1**, **v49 fase 2**. Nomor rilis tidak lagi menjadi pertanyaan desain. |
| 57 - kunci Rencana | **Per baris produk**, hanya Log **Tersimpan** yang mengunci batch, PIC, dan prioritas. Log Draf tidak mengunci. Baris produk lain yang belum terkunci tetap dapat diubah. Contoh semua baris terkunci: PCK-13; ada Draf dan masih editable: PCK-48. |
| 58 - isi minimum Draf | Produk, tanggal, dan jumlah batch wajib. Hasil, QC, catatan dan isian hasil lain boleh belum lengkap. Validasi hasil/QC/status dan catatan bersyarat dilakukan saat Simpan final. Berlaku pada Log olah, **Lanjutan packing**, dan **produk di luar rencana**. |
| 59 - harga bahan | Simpan Draf resep tetap boleh saat harga belum lengkap. **Aktifkan ditolak**, pesan menyebut bahan tanpa harga: contoh **Bahan Contoh A**. Jangan membekukan harga yang hilang sebagai 0. |
| 60 - konversi produk baru | Produk baru boleh Aktif walau takaran per porsi/konversi kemasan kosong. HPP per batch tersedia; HPP per porsi, per kemasan, dan margin **tampil —** sampai data master dilengkapi. Contoh: PCK-51. |
| 61 - pola Log | Daftar hari produksi -> **halaman detail satu produk**, sama pada HP/tablet/laptop. Tidak menggunakan panel samping. |
| 62 - buka ulang Log | Satu Log olah per **ID_Rencana + ID_Produk + Tipe_Log=Olah**. Kartu belum ada Log: **Catat hasil**; Draf: **Lanjutkan**; Tersimpan: **Ubah log**. Mode ubah memakai **ID yang sama**, tombol **Simpan perubahan**, dan tidak membuat Log kedua. |

Tidak ada pertanyaan desain D1 lama yang masih terbuka. Implementasi transaksi, penguncian server, koreksi stok, dan hitungan riil adalah pekerjaan dev/QA menurut PRD, bukan keputusan baru di mockup.

## Peran dan akses

| Peran yang ditampilkan | Kelompok akses | Acuan Baru | HPP standar dan Aktifkan |
|---|---|---|---|
| PPIC | Pemegang kode CK biasa / pencatat | Tidak ada tombol; akses paksa ditolak | Tidak tersedia |
| Manager CK | Pemegang kode CK biasa / pencatat | Tidak ada tombol; akses paksa ditolak | Tidak tersedia |
| Inventory | Peran contoh PIC/pencatat sesuai daftar yang dikonfigurasi | Mengikuti hak dari kode, tidak dari pilihan PIC | Mengikuti hak dari kode |
| Owner | owner | Tersedia | Hanya dalam menu Acuan |
| Manager | mgr | Tersedia | Hanya dalam menu Acuan |

**Manager CK berbeda dari Manager (`mgr`).** Memilih PIC atau peran pencatat tidak menaikkan izin. Daftar Log/detail serta Rencana/Log tidak menampilkan angka HPP, margin, atau harga untuk peran mana pun. Respons API pencatat tidak boleh membawa data biaya; menyembunyikan tombol di browser saja tidak cukup.

## Kontrak perilaku lintas layar

1. **Masuk:** kode -> pilih pencatat -> menu Produksi CK (PCK-03), kemudian pilih modul. Menu yang dipilih sebelum login tidak menyebabkan tombol Masuk melompat ke halaman lain. Validasi kode/peran tetap milik server. Pesan kode belum diatur: **Kode Produksi CK belum diatur. Hubungi admin.** Salah 8 kali mengunci 10 menit sesuai PRD.
2. **Acuan dan versi:** Cari mencakup produk/bahan; tampil ringkasan bahan, versi Aktif, hasil standar, Ada Draf dan pensil. Pensil membuka Draf yang sama atau salinan Aktif; maksimal satu Draf. Aktif/Diganti tidak diedit langsung. + Acuan Baru hanya owner/mgr, membuat produk Produksi + Draf v1 dan langsung Edit resep. Nama kembar ditolak tanpa kehilangan isian. Alasan perubahan wajib saat Aktifkan; harga seluruh bahan harus lengkap. Produk baru dengan konversi kosong tetap boleh Aktif, nilai turunan tampil —.
3. **Rencana dinamis:** hasil centang Atur produk menghasilkan satu kelompok **batch/PIC/prioritas per produk**, tanpa batas A/B/C. Tidak ada nama produk yang diketik bebas. Setiap produk wajib memiliki baris lengkap; jumlah batch minimal 1 dan tanggal tidak lampau. Simpan ditolak bila ada baris kosong, dengan pesan yang menyebut produk. Produk keempat dan seterusnya menggunakan pola yang sama. Daftar bahan hanya-baca menyesuaikan BOM dan batch; tidak memotong stok saat Simpan Rencana. Versi resep/harga sesuai snapshot rencana, tidak berganti diam-diam saat acuan aktif berubah.
4. **Kunci per produk:** hanya Log Tersimpan yang mengunci baris rencana produk itu. Log Draf mengikuti batch rencana yang diperbarui; bila membuka Draf setelah batch berubah, tampil batch rencana terbaru. Mengubah produk lain yang belum terkunci tetap boleh. Penghapusan produk/baris terkunci ditolak; pembatalan memakai Void, bukan hapus.
5. **Kartu Log:** dibentuk dari seluruh produk rencana hari yang dipilih. Produk baru menampilkan Catat hasil; Draf menampilkan Lanjutkan; Tersimpan menampilkan Ubah log. Meta memuat batch, resep/PIC, serta ID Log bila sudah ada. Tidak ada kartu produk terpilih yang hilang karena barisnya tidak diikat UI.
6. **Draf olah:** hanya produk/tanggal/batch wajib; hasil/QC/catatan boleh kosong. Nilai kosong tampil kosong atau **Belum diisi**, tidak menjadi angka 0. Simpan Draf tidak memotong stok, menulis HPP_Aktual/Margin_Aktual, masuk baseline, atau mengunci Rencana. Draf dapat dilanjutkan dari kartu dan Daftar Log, dengan isian/ID tetap sama.
7. **Simpan final:** hasil wajib angka 0 atau lebih; status/QC/Sesuai resep wajib dipilih pada Log olah. Catatan wajib bila Sesuai resep = Tidak atau QC = Tidak Lolos. Galat mempertahankan isian. Draf menjadi Tersimpan pada ID yang sama; efek server dijalankan satu kali.
8. **Mode ubah Tersimpan (PCK-47):** tampil status Tersimpan dan ID yang sama serta penanda mode ubah. Tombol **Simpan perubahan** memperbarui Log itu. Form ini tidak mengubah Tersimpan menjadi Draf. Pencatatan Diubah_Oleh dan koreksi stok/biaya melalui selisih/baris Koreksi mengikuti US-2.2; jangan membuat Log olah kedua. Snapshot versi resep Log lama dipertahankan.
9. **Lanjutan packing (PCK-17/49):** produk/batch dari Log olah asal, tanggal packing wajib; hasil/QC/catatan boleh kosong saat Simpan Draf. Draf tidak masuk total packing dan tidak mengubah status selesai. Lanjutkan dari Daftar Log membuka Draf packing yang sama. Simpan final memvalidasi hasil/QC/status dan catatan bersyarat, mengubah Draf itu menjadi baris packing Tersimpan satu kali. Total packing berasal dari seluruh packing Tersimpan; Log hari olah tetap ada. Tidak menampilkan Sesuai resep.
10. **Di luar rencana (PCK-18/50):** pilih produk dari daftar, tanggal dan batch wajib; prioritas awal Urgent. Draf boleh belum memiliki hasil/QC/catatan. Lanjutkan membuka pasangan rencana/log yang sama. Final memvalidasi hasil, status, QC, Sesuai resep dan catatan bersyarat. Tidak menggandakan pasangan rencana/log saat Draf diselesaikan.
11. **Waste:** hasil real tetap satu isian. Waste terhadap kebiasaan dan Selisih terhadap standar diberi label berbeda; nilai positif artinya berbeda. Chip hijau/kuning/biru disertai kata. Tanpa pembanding tampil —, bukan blokir Simpan. Perhitungan berasal dari server setelah Simpan, bukan rumus produksi kedua di browser.
12. **Daftar Log:** filter bulan berjalan/rentang tanggal, Cari produk/ID/catatan, 10/25/50 baris, halaman, Tampilkan Void awalnya mati. Ikon mata membuka detail hanya-baca; tombol Lanjutkan hanya untuk Draf non-Void. Tidak ada Ekspor dan tidak ada angka biaya di daftar maupun detail. Tanggal filter terlihat **01 Nov 2026 / 30 Nov 2026**, konsisten dengan tabel **17 Nov 2026**; nilai data tanggal boleh ISO. Kolom Aksi laptop **154 px**, tombol Lanjutkan **102 px**, tidak membungkus menjadi dua baris.
13. **Kembali:** menuju induk/asal yang benar dengan filter, halaman, isian dan posisi gulir dipertahankan. Penanda reset storyboard bukan bagian data halaman sehingga tidak menghapus filter saat kembali dari detail.

## Visual dan perangkat

- Tema terang saja; font **IBM Plex Sans**, token warna SSN terang (`pck-*` di Pen), radius kontrol 10 px. Header 76 px tablet/laptop dan 80 px HP pada prototipe; kontrol/tombol utama 48 px, target ketuk minimal 44 px. Tidak ada mode gelap.
- **HP 360:** satu kolom, hamburger/logo; workspace hanya dalam menu geser. Tanpa menu bawah dan tanpa breadcrumb.
- **Tablet 768:** hamburger dan menu geser; tombol tutup di kanan logo dalam panel. **Laptop 1364:** sidebar terlihat langsung, 264 px saat terbuka dan 80 px saat diperkecil; tombol di kiri breadcrumb pada header konten, lalu pemisah 1×20. Logo ringkas memakai kepala maskot asli. Area konten awal tetap 1100 px. Workspace di sidebar dan breadcrumb hierarkis. Contoh: Central Kitchen > Produksi > Log Produksi > Ubah log. Menu utama tiga kartu sejajar; HP bertumpuk.
- Tabel Acuan/Log menjadi entri berlabel pada HP/tablet; laptop memakai kolom yang cukup lebar. PNG memanjangkan layar agar seluruh isi terlihat; tinggi PNG bukan tinggi viewport aplikasi.
- Kunci Rencana ditampilkan dengan teks/status dan kontrol nonaktif per baris; warna bukan satu-satunya penanda. Draf dan Tersimpan berbeda dari status Olah/Menunggu/Packing/QC/Selesai.

## Kelas CSS dan komponen untuk dev

Nama kelas berikut adalah kontrak implementasi, bukan klaim sudah ditulis di src/.

| Dipakai ulang | Pemakaian |
|---|---|
| `.hdr`, `.logo`, `.back` | Header, logo dan kembali 44 px; workspace hanya dalam sidebar. |
| `.ttl`, `.lede`, `.grp`, `.note` | Judul, penjelasan, kelompok form dan bantuan. |
| `.grid`, `.card` | Menu modul CK; tiga kolom tablet/laptop, satu kolom HP. |
| `label`, `input`, `select`, `textarea`, `.row2` | Isian, pilihan peran/PIC dan susunan form responsif. |
| `.btn`, `.btn.sec`, `.mini`, `.linkbtn` | Simpan, Simpan Draf, Simpan perubahan, Lanjutkan, aksi ikon. |
| `.err`, `.ferr`, `.spin`, `.chip`, `.chip.g`, `.chip.w`, `.chip.r` | Galat/memuat/status dengan teks; chip info biru memakai token info. |

| Kelas baru yang dipakai ulang | Komponen Pen / lingkup |
|---|---|
| `.app-breadcrumb`, `.breadcrumb-separator`, `.breadcrumb-current`, `.breadcrumb-more`, `.breadcrumb-menu` | Breadcrumb shadcn Basic bersama di header tablet/desktop; menu overflow menyimpan induk tersembunyi. |
| `.pck-module-grid`, `.pck-module-card`, `.pck-workspace-drawer` | Menu CK dan PCK/Sidebar D1; nav tiga perangkat. |
| `.pck-acuan-table`, `.pck-acuan-toolbar`, `.pck-icon-action` | Daftar Acuan, pencarian, pensil/mata 44 px. |
| `.pck-recipe-form`, `.pck-recipe-bom` | Form resep, baris bahan, HPP hanya owner/mgr. |
| `.pck-plan-products`, `.pck-plan-row`, `.pck-plan-summary`, `.pck-plan-row-locked` | Kelompok produk dinamis, ringkasan dan kunci per baris. Prototipe menandai baris dengan data-pck-plan-product. |
| `.pck-log-card`, `.pck-log-edit-notice`, `.pck-draft-notice`, `.pck-document-status` | Kartu Catat hasil/Lanjutkan/Ubah log dan status dokumen. |
| `.pck-log-filters`, `.pck-log-table`, `.pck-log-pagination`, `.pck-log-actions` | Tanggal berformat tertulis, daftar/paging dan kolom Aksi laptop. |
| `.pck-detail-grid`, `.pck-detail-field` | Detail Log hanya-baca; bukan input edit yang sekadar disabled. |

Tombol memakai ulang komponen PCK/Tombol utama `Nze4M`, sekunder `zT3zE`, nonaktif `b1k2b`; ikon pensil `B9qO80`, mata `S0utQ`. Komponen baru tetap berawalan PCK/. Frame tambahan dibuat dari frame yang ada, bukan menghapus/membangun ulang seluruh canvas. Navbar atas yang disetujui memakai varian sidebar `wsuWa`; 51 frame desktop diperlebar ke 1364 px agar sidebar 264 px dan konten 1100 px tetap proporsional. Komponen `p3L8W` menunjuk varian aktif yang sama.

## Riwayat navbar flow aktif sebelum Opsi A; kontrak terbaru di bawah

- Berlaku pada **309 rute aktif** dalam 48 storyboard, meliputi Outlet, Central Kitchen, Head Office dan beranda umum. Menu/izin per area tetap mengikuti kontrak sebelumnya.
- **Desktop (diperbarui Opsi A, 17 Nov):** sidebar menetap, logo di kiri atas; tombol panel kiri 44×44 di kiri breadcrumb pada header konten, disusul pemisah 1×20. Klik mengecilkan 264 px menjadi 80 px; klik lagi membuka. Keadaan dipertahankan ketika pindah halaman. Menu grup dalam mode ikon dibuka melalui flyout berlabel. Tidak ada tombol collapse di footer/separator bawah, dan hanya satu pemicu panel di header desktop.
- **HP/tablet:** hamburger tetap membuka panel geser. Di dalam panel, logo dan tombol tutup berada pada baris atas yang sama. Klik tombol kanan-logo atau backdrop menutup panel; fokus/konten kembali ke halaman. Workspace tetap hanya di dalam sidebar.
- **Breadcrumb disetujui owner 16 Nov 2026: shadcn Basic.** Mendatar, pemisah teks **›**, satu baris. Font IBM Plex Sans 14 px/20 px, jarak 8 px. Induk abu-abu **#71717A** berupa tautan; halaman aktif **#18181B**, bobot 500, berupa teks tanpa tautan/aksi. Target tautan 44 px; hover lebih gelap, fokus keyboard terlihat. CSS bersama dimuat sebelum cabang desktop/drawer. HP tidak memiliki breadcrumb maupun menu overflow; tombol Kembali tetap dipertahankan.
- **Jalur panjang:** ukur ruang header; pertahankan awal dan dua tingkat terakhir bila muat, ringkas tingkat tengah ke tombol **…**. Bila masih sempit, ringkas dari awal agar induk terdekat dan halaman aktif tetap terbaca; paling sempit tampil **… › halaman aktif**. Label aktif yang sangat panjang dipotong dengan ellipsis dan judul lengkap tersedia melalui title. Semua induk tersembunyi tersedia dalam menu **Halaman induk**, mengikuti urutan hierarki. Dropdown dibuka lewat klik/Enter/ArrowDown, ditutup lewat Escape/klik luar/Tab; Escape mengembalikan fokus ke tombol … . Menu dijaga di dalam viewport. Tidak memakai gulir horizontal atau baris kedua.
- **Cakupan:** komponen runtime bersama `side_navigation.js` berlaku pada 309 rute Outlet, Central Kitchen, Head Office, dan beranda. Isi layar non-CK tidak didesain ulang. Frame native/PNG diperbarui pada 102 frame CK tablet/laptop, 21 header frame sumber area lama, dan 2 contoh navbar; HP tidak disentuh. Daftar ID dan nama persis: breadcrumb-frames.json (`mockup/flow/breadcrumb-frames.json`, **tidak ada di repo**). PNG tambahan: `screenshot/breadcrumb-basic/<ID>.png`; 102 PNG CK pada lokasi standar juga diganti dengan ekspor terbaru.
- **Batas frame native:** setiap induk diberi metadata route/target pada node teks; PNG adalah gambar statis. Perilaku klik dan menu overflow yang dapat dimainkan berada di HTML flow bersama. Tidak mengklaim interaksi klik canvas Pen sudah diuji. Struktur/frame layar lama dipertahankan; hanya elemen header breadcrumb yang diselaraskan.
- Sidebar menggunakan pencarian, dropdown grup, workspace switcher dan target menu dari sumber bersama `shared-final-nav.js` dan `side_navigation.js`; tidak menyalin navbar terpisah ke setiap HTML halaman. Batas akses tidak diperluas.
- 51 frame desktop PCK-01-51 dan PNG-nya diperbarui, tetap mempertahankan isi konten 1100 px; nama layar sekarang Laptop 1364. HP 360 dan Tablet 768 mempertahankan viewport dan kontennya. Contoh panel terbuka: [HP](screenshot/navbar-applied/RFiF0.png) / [Tablet](screenshot/navbar-applied/p5oGV.png), frame `RFiF0` dan `p5oGV`.
- Contoh satu halaman yang disetujui (`mockup/navbar-collapse-atas.html`, **tidak ada di repo**) dipertahankan sebagai referensi. Status: disetujui dan diterapkan pada seluruh flow aktif. Arsip desain lama tetap arsip.

## Keadaan data

Kosong/memuat/galat umum memakai PCK-24/25/26; Daftar Log memiliki PCK-43/44/45 dengan filter dipertahankan. Kode belum diatur/salah/terkunci memakai PCK-21/22/23. Harga belum lengkap PCK-28, aktivasi dibatasi PCK-29, Acuan Baru ditolak PCK-36. Berhasil memakai PCK-27 dengan judul/pesan sesuai aksi. Log Draf kosong PCK-38, galat final PCK-39, Draf packing PCK-49, Draf di luar rencana PCK-50. Peran pencatat tidak mendapat angka biaya melalui rute Owner yang dipaksa.

## Uji fungsi pembuat dan batasnya

Chrome headless lokal, data fiktif, jaringan dinonaktifkan. Dijalankan melalui `mockup/flow/verify_e2e.py`. Hasil aktual: **225/225 pemeriksaan dasar + 134 pemeriksaan revisi PM + 661/661 pemeriksaan navbar + 1286/1286 pemeriksaan breadcrumb = 2306/2306 lolos**, 0 gagal. Skrip baru berada dalam check_e2e.js (`mockup/flow/check_e2e.js`, **tidak ada di repo**), termasuk penangkapan galat iframe. SHA-256 HTML yang diuji: `4d025a55e33c66358d091d41e88e08bbdbbdb662535ee8d5093cf4437368574a`.

**Regresi breadcrumb terbaru:** 1020/1020 pemeriksaan sebelumnya + 1286/1286 pemeriksaan breadcrumb baru = 2306/2306. Bukti mencakup klik setiap induk pada seluruh rute tablet/desktop, halaman aktif noninteraktif, warna/font/garis mendatar, HP tanpa breadcrumb, serta overflow dan keyboard pada Outlet/CK/HO.

| Cakupan tambahan | Hasil aktual |
|---|---|
| Pilih A/B/C: tiga baris Batch/PIC/prioritas; C kosong ditolak; tiga kartu Log | Lolos pada HP/tablet/laptop |
| Produk keempat D: empat baris dan empat kartu, tanpa batas dua/tiga produk | Lolos pada HP/tablet/laptop |
| Log A final -> kartu Ubah log -> frame 47 -> simpan pada ID sama, tetap satu Log olah | Lolos pada HP/tablet/laptop |
| Draf hasil/QC/status kosong berhasil, final tanpa hasil atau QC ditolak | Lolos untuk olah, packing, dan di luar rencana pada tiga perangkat |
| Batch A boleh berubah saat Log Draf; setelah Tersimpan perubahan A ditolak, B yang belum terkunci tetap boleh diubah | Lolos pada HP/tablet/laptop |
| Owner/Manager: harga bahan hilang ditolak dengan nama bahan, Simpan Draf tetap boleh | Lolos pada tiga perangkat |
| Owner/Manager: Acuan Baru aktif tanpa konversi, nilai turunan — pada frame 51 | Lolos pada tiga perangkat |
| Filter tanggal tertulis; Lanjutkan laptop satu baris | Lolos; kolom Aksi 154 px dan tombol 102 px |
| Storyboard | 39 lama + 9 revisi PM memuat seluruh langkah |

Alur Masuk sampai Log tersimpan pada Pencatat/Owner/Manager di tiga perangkat tetap termasuk 225 pemeriksaan lama. Uji klik memakai kontrol DOM dan memeriksa data simulasi; uji storyboard memeriksa pemuatan langkah, bukan transaksi server.

**Belum review independen:** ini uji fungsi oleh pembuat sesuai instruksi owner. PM/agent qa tetap memeriksa desain/kontrak. Belum diuji di Web App DEV, API/Sheets, perangkat fisik, sentuhan nyata, aksesibilitas penuh, jaringan lambat, LockService/konkurensi, penyaringan data respons server, atau koreksi stok/HPP riil. Tidak ada klaim rilis siap PROD.

Browser Pen berhasil memuat flow revisi. Pembacaan DOM tambahan pada browser terintegrasi tertahan pesan **A capture is already running**; uji fungsi akhir dijalankan pada Chrome headless lokal, sedangkan pemeriksaan visual native memakai tangkapan layar MCP.

**Batas simulasi:** kode contoh hanya diperiksa tidak kosong; peran dipilih lewat panel review. HTML offline memuat varian Owner dan angka biaya fiktif. Data hilang bila halaman dimuat ulang. Hitungan biaya/waste adalah contoh visual, bukan pengganti rumus server. Perhitungan/otorisasi nyata dan keunikan Log pada penyimpanan serentak harus dibuktikan dev/QA. Font sistem menjadi cadangan bila IBM Plex Sans tidak terpasang.

Sisa masalah lama Produk C dan pembukaan ulang Log sudah diperbaiki; tidak lagi dicatat sebagai pertanyaan terbuka. Keputusan bisnis 56-62 tidak menunggu jawaban tambahan. Batas pengujian server di atas tetap belum pasti.

## Kontrak per layar

Urutan di bawah dari atas ke bawah, memakai label persis dari katalog desain. Nilai adalah contoh fiktif. Header/hamburger/logo selalu pertama; breadcrumb hanya tablet/laptop; tombol Kembali berada di awal isi. Kelas CSS pada tabel komponen di atas dipakai ulang pada semua frame terkait.

### PCK-01 - Masuk Produksi CK / Normal

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `ck`. Kelas: .grp / .note / .btn / .btn.sec.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Masuk Produksi CK** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`. Aktif **Masuk Produksi CK** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Central Kitchen**.
4. Judul **Masuk Produksi CK**, penjelasan: Masukkan kode akses. Hak akses dikenali dari kode.
5. Isian **Kode akses Produksi CK** (`password`); contoh **kosong**.
6. Aksi: **Periksa kode** -> `login` (primary).
7. Pesan info: **Kode Owner atau Manager juga dapat digunakan.**

Frame dan PNG:

- `PF0CT` - **PCK-01 Masuk Produksi CK / Normal Pencatat / HP 360** - [PNG](screenshot/PCK-01%20Masuk%20Produksi%20CK%20-%20Normal%20Pencatat%20-%20HP%20360.png).
- `g3Y0x` - **PCK-01 Masuk Produksi CK / Normal Pencatat / Tablet 768** - [PNG](screenshot/PCK-01%20Masuk%20Produksi%20CK%20-%20Normal%20Pencatat%20-%20Tablet%20768.png).
- `ja9Vw` - **PCK-01 Masuk Produksi CK / Normal Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/ja9Vw.png).

### PCK-02 - Pilih pencatat / Normal

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `ckgate`. Kelas: .grp / .note / .btn / .btn.sec.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Pilih pencatat** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`. Aktif **Pilih pencatat** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke kode akses**.
4. Judul **Pilih pencatat**, penjelasan: Nama ini dicatat pada rencana dan log. Nama tidak mengubah hak akses.
5. Isian **Nama pencatat** (`select`); contoh **PPIC**; pilihan: PPIC / Manager CK / Inventory.
6. Aksi: **Masuk Produksi CK** -> `enter` (primary).

Frame dan PNG:

- `bJXBn` - **PCK-02 Pilih pencatat / Normal Pencatat / HP 360** - [PNG](screenshot/PCK-02%20Pilih%20pencatat%20-%20Normal%20Pencatat%20-%20HP%20360.png).
- `FXhj2` - **PCK-02 Pilih pencatat / Normal Pencatat / Tablet 768** - [PNG](screenshot/PCK-02%20Pilih%20pencatat%20-%20Normal%20Pencatat%20-%20Tablet%20768.png).
- `iGM4s` - **PCK-02 Pilih pencatat / Normal Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/iGM4s.png).

### PCK-03 - Produksi CK / Normal

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `ck`. Kelas: .grp / .note / .btn / .btn.sec.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`. Aktif **Produksi** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Central Kitchen**.
4. Judul **Produksi CK**, penjelasan: Acuan resep, rencana kerja, dan hasil produksi.
5. Entri **Acuan Produksi** - Resep, hasil standar, dan riwayat versi.; ; **Buka acuan →** -> `acuan`.
6. Entri **Rencana Produksi** - Pilih produk, batch, PIC, dan prioritas.; ; **Susun rencana →** -> `plan`.
7. Entri **Log Produksi** - Catat hasil real, status, QC, dan packing.; ; **Catat produksi →** -> `logs`.
8. Teks: PPIC · data contoh
9. Aksi: **Daftar Log →** -> `logHistory` (link).

Frame dan PNG:

- `zR2R1` - **PCK-03 Produksi CK / Normal Pencatat / HP 360** - [PNG](screenshot/PCK-03%20Produksi%20CK%20-%20Normal%20Pencatat%20-%20HP%20360.png).
- `exVkk` - **PCK-03 Produksi CK / Normal Pencatat / Tablet 768** - [PNG](screenshot/PCK-03%20Produksi%20CK%20-%20Normal%20Pencatat%20-%20Tablet%20768.png).
- `wTkl4` - **PCK-03 Produksi CK / Normal Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/wTkl4.png).

### PCK-04 - Acuan Produksi / Normal

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `ckwork`. Kelas: .pck-recipe-form / .pck-recipe-bom.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Acuan Produksi** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`. Aktif **Acuan Produksi** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Produksi CK**.
4. Judul **Acuan Produksi**, penjelasan: Cari produk atau bahan untuk melihat dan memperbarui acuan produksi.
5. Isian **Cari produk atau bahan** (`search`); contoh **kosong**.
6. Tabel Acuan: **Produk | Ringkasan bahan | Versi aktif | Hasil standar | Draf | Aksi**. A memiliki Draf; B belum memiliki Draf dan pensil membuat salinan; kemasan menunjuk induk hanya-baca.
7. Teks: Pensil membuka Draf yang ada atau membuat salinan versi Aktif. Kemasan ulang mengikuti acuan induk.

Frame dan PNG:

- `qswly` - **PCK-04 Acuan Produksi / Normal Pencatat / HP 360** - [PNG](screenshot/PCK-04%20Acuan%20Produksi%20-%20Normal%20Pencatat%20-%20HP%20360.png).
- `aQMBH` - **PCK-04 Acuan Produksi / Normal Pencatat / Tablet 768** - [PNG](screenshot/PCK-04%20Acuan%20Produksi%20-%20Normal%20Pencatat%20-%20Tablet%20768.png).
- `mQKTT` - **PCK-04 Acuan Produksi / Normal Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/mQKTT.png).

### PCK-05 - Produk Contoh A / Normal

TETAP; peran diselaraskan. Peran/akses contoh: Owner. Induk: `acuan`. Kelas: .pck-recipe-form / .pck-recipe-bom.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Acuan Produksi › Produk Contoh A** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Acuan Produksi** → Tablet `t.acuan` / Laptop `d.acuan`. Aktif **Produk Contoh A** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Acuan Produksi**.
4. Judul **Produk Contoh A**, penjelasan: Versi 2 · Draf · semua angka adalah contoh.
5. Isian **Hasil standar per batch** (`number`); contoh **110**.
6. Isian **Satuan hasil** (`text`, hanya-baca); contoh **pcs**; pilihan: pcs / g / ml.
7. Isian **Biaya tambahan (%)** (`number`); contoh **4**.
8. Teks: Takaran per porsi: 1 pcs · isi per kemasan: 10 pcs. Hanya baca; perubahan lewat data master.
9. Bagian **Bahan dan sub-resep**.
10. Aksi: **Atur bahan** -> `materials` (secondary).
11. Tabel: **Bahan / sub-resep | Takaran | Satuan | Jenis**; takaran bisa diedit.
12. Baris contoh: Bahan Contoh A | 800 | g | Baku.
13. Baris contoh: Kemasan Contoh A | 12 | pcs | Kemasan.
14. Baris contoh: Adonan Contoh | 400 | g | Sub-resep.
15. Bagian **Susut proses · Bahan Contoh A**.
16. Isian **Bahan ditimbang proses** (`select`); contoh **Ya**; pilihan: Ya / Tidak.
17. Isian **Berat sebelum proses (g)** (`number`); contoh **1000**.
18. Isian **Berat sesudah proses (g)** (`number`); contoh **860**.
19. Teks: Faktor hasil bersih 86% · diukur 16 Nov 2026. Pengukuran ini dilakukan di Acuan, tidak di Log.
20. Isian **Tanggal pengukuran** (`date`); contoh **2026-11-16**.
21. Bagian **HPP standar · contoh**.
22. Nilai berlabel: **Per batch**: Rp 83.600; **Per porsi**: Rp 760; **Per kemasan**: Rp 7.600.
23. Teks: −2,1% terhadap versi aktif · hasil perhitungan setelah draf disimpan.
24. Aksi: **Simpan Draf** -> `saveRecipe` (primary); **Aktifkan versi** -> `activate` (secondary); **Riwayat versi** -> `history` (secondary).

Frame dan PNG:

- `IhDHl` - **PCK-05 Produk Contoh A / Normal Owner / HP 360** - [PNG](screenshot/PCK-05%20Produk%20Contoh%20A%20-%20Normal%20Owner%20-%20HP%20360.png).
- `YYC8Y` - **PCK-05 Produk Contoh A / Normal Owner / Tablet 768** - [PNG](screenshot/PCK-05%20Produk%20Contoh%20A%20-%20Normal%20Owner%20-%20Tablet%20768.png).
- `kpkdj` - **PCK-05 Produk Contoh A / Normal Owner / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/kpkdj.png).

### PCK-06 - Produk Contoh A / Normal

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `acuan`. Kelas: .pck-recipe-form / .pck-recipe-bom.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Acuan Produksi › Produk Contoh A** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Acuan Produksi** → Tablet `t.acuan` / Laptop `d.acuan`. Aktif **Produk Contoh A** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Acuan Produksi**.
4. Judul **Produk Contoh A**, penjelasan: Versi 2 · Draf · hak akses Pencatat.
5. Isian **Hasil standar per batch** (`number`); contoh **110**.
6. Isian **Satuan hasil** (`text`, hanya-baca); contoh **pcs**; pilihan: pcs / g / ml.
7. Teks: Takaran per porsi: 1 pcs · isi per kemasan: 10 pcs. Hanya baca.
8. Bagian **Bahan dan sub-resep**.
9. Aksi: **Atur bahan** -> `materials` (secondary).
10. Tabel: **Bahan / sub-resep | Takaran | Satuan | Jenis**; takaran bisa diedit.
11. Baris contoh: Bahan Contoh A | 800 | g | Baku.
12. Baris contoh: Kemasan Contoh A | 12 | pcs | Kemasan.
13. Baris contoh: Adonan Contoh | 400 | g | Sub-resep.
14. Bagian **Susut proses · Bahan Contoh A**.
15. Isian **Bahan ditimbang proses** (`select`, hanya-baca); contoh **Ya**; pilihan: Ya / Tidak.
16. Isian **Berat sebelum proses (g)** (`number`, hanya-baca); contoh **1000**.
17. Isian **Berat sesudah proses (g)** (`number`, hanya-baca); contoh **860**.
18. Teks: Faktor hasil bersih 86% · diukur 16 Nov 2026. Pengukuran ini dilakukan di Acuan, tidak di Log.
19. Isian **Tanggal pengukuran** (`date`, hanya-baca); contoh **2026-11-16**.
20. Pesan info: **Anda dapat menyusun draf. Angka biaya dan aktivasi versi hanya tersedia untuk Owner/Manager.**
21. Aksi: **Simpan Draf** -> `saveRecipe` (primary); **Riwayat versi** -> `history` (secondary).

Frame dan PNG:

- `joHch` - **PCK-06 Produk Contoh A / Normal Pencatat / HP 360** - [PNG](screenshot/PCK-06%20Produk%20Contoh%20A%20-%20Normal%20Pencatat%20-%20HP%20360.png).
- `My2eE` - **PCK-06 Produk Contoh A / Normal Pencatat / Tablet 768** - [PNG](screenshot/PCK-06%20Produk%20Contoh%20A%20-%20Normal%20Pencatat%20-%20Tablet%20768.png).
- `ueRMn` - **PCK-06 Produk Contoh A / Normal Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/ueRMn.png).

### PCK-07 - Produk Contoh A / Normal

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `acuan`. Kelas: .pck-recipe-form / .pck-recipe-bom.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Acuan Produksi › Produk Contoh A** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Acuan Produksi** → Tablet `t.acuan` / Laptop `d.acuan`. Aktif **Produk Contoh A** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Acuan Produksi**.
4. Judul **Produk Contoh A**, penjelasan: Versi 1 · Aktif · berlaku sejak 12 Nov 2026.
5. Pesan info: **Versi Aktif hanya bisa dibaca. Untuk perubahan, buat draf dari salinan.**
6. Nilai berlabel: **Hasil standar per batch**: 110 pcs; **Takaran per porsi**: 1 pcs; **Isi per kemasan**: 10 pcs.
7. Bagian **Bahan dan sub-resep**.
8. Tabel: **Bahan / sub-resep | Takaran | Satuan | Jenis**; hanya-baca.
9. Baris contoh: Bahan Contoh A | 800 | g | Baku.
10. Baris contoh: Kemasan Contoh A | 12 | pcs | Kemasan.
11. Baris contoh: Adonan Contoh | 400 | g | Sub-resep.
12. Teks: Bahan Contoh A · faktor hasil bersih 86% · diukur 16 Nov 2026. Pengukuran pada versi ini hanya baca.
13. Aksi: **Buat draf dari salinan** -> `copyRecipe` (primary); **Riwayat versi** -> `history` (secondary).

Frame dan PNG:

- `jcn1d` - **PCK-07 Produk Contoh A / Normal Pencatat / HP 360** - [PNG](screenshot/PCK-07%20Produk%20Contoh%20A%20-%20Normal%20Pencatat%20-%20HP%20360.png).
- `o1K55` - **PCK-07 Produk Contoh A / Normal Pencatat / Tablet 768** - [PNG](screenshot/PCK-07%20Produk%20Contoh%20A%20-%20Normal%20Pencatat%20-%20Tablet%20768.png).
- `C503p8` - **PCK-07 Produk Contoh A / Normal Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/C503p8.png).

### PCK-08 - Riwayat versi / Normal

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `acuan`. Kelas: .pck-recipe-form / .pck-recipe-bom.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Acuan Produksi › Riwayat versi** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Acuan Produksi** → Tablet `t.acuan` / Laptop `d.acuan`. Aktif **Riwayat versi** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Acuan Produksi**.
4. Judul **Riwayat versi**, penjelasan: Produk Contoh A · versi lama tetap tersimpan.
5. Entri **Versi 2** - Dibuat PPIC · 16 Nov 2026.; Draf; **Buka draf** -> `edit`.
6. Entri **Versi 1** - Aktif 12 Nov 2026 · diaktifkan Pengelola Contoh.; Aktif; **Lihat versi** -> `read`.
7. Entri **Versi 0** - Berlaku 1–11 Nov 2026 · penyesuaian takaran.; Diganti; **Lihat versi** -> `oldRecipe`.
8. Teks: Versi Aktif dan Diganti hanya bisa dibaca. Aktivasi baru tidak mengubah Rencana dan Log lama.

Frame dan PNG:

- `ZMrD7` - **PCK-08 Riwayat versi / Normal Pencatat / HP 360** - [PNG](screenshot/PCK-08%20Riwayat%20versi%20-%20Normal%20Pencatat%20-%20HP%20360.png).
- `Tyyr7` - **PCK-08 Riwayat versi / Normal Pencatat / Tablet 768** - [PNG](screenshot/PCK-08%20Riwayat%20versi%20-%20Normal%20Pencatat%20-%20Tablet%20768.png).
- `N9Ell3` - **PCK-08 Riwayat versi / Normal Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/N9Ell3.png).

### PCK-09 - Aktifkan versi 2? / Normal

TETAP; peran diselaraskan. Peran/akses contoh: Owner. Induk: `acuanEdit`. Kelas: .pck-recipe-form / .pck-recipe-bom.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Acuan Produksi › Aktifkan versi 2?** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Acuan Produksi** → Tablet `t.acuan` / Laptop `d.acuan`. Aktif **Aktifkan versi 2?** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke draf resep**.
4. Judul **Aktifkan versi 2?**, penjelasan: Produk Contoh A · versi 1 akan menjadi Diganti.
5. Pesan info: **Hanya satu versi aktif per produk. HPP standar versi ini akan dibekukan saat diaktifkan.**
6. Isian **Alasan perubahan** (`textarea`); contoh **kosong**.
7. Teks: Rencana dan Log yang sudah ada tetap memakai versi semula.
8. Aksi: **Aktifkan versi** -> `confirmActivate` (primary); **Kembali ke draf** -> `edit` (secondary).

Frame dan PNG:

- `E2tQoq` - **PCK-09 Aktifkan versi 2? / Normal Owner / HP 360** - [PNG](screenshot/PCK-09%20Aktifkan%20versi%202-%20-%20Normal%20Owner%20-%20HP%20360.png).
- `u1Osb` - **PCK-09 Aktifkan versi 2? / Normal Owner / Tablet 768** - [PNG](screenshot/PCK-09%20Aktifkan%20versi%202-%20-%20Normal%20Owner%20-%20Tablet%20768.png).
- `O82cx` - **PCK-09 Aktifkan versi 2? / Normal Owner / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/O82cx.png).

### PCK-10 - Atur bahan dan sub-resep / Normal

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `acuanEdit`. Kelas: .grp / .note / .btn / .btn.sec.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Acuan Produksi › Atur bahan dan sub-resep** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Acuan Produksi** → Tablet `t.acuan` / Laptop `d.acuan`. Aktif **Atur bahan dan sub-resep** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke draf resep**.
4. Judul **Atur bahan dan sub-resep**, penjelasan: Centang item, lalu isi takaran di resep.
5. Isian **Jenis pilihan** (`select`); contoh **Bahan**; pilihan: Bahan / Sub-resep.
6. Isian **Cari bahan** (`search`); contoh **kosong**.
7. Pilihan centang **Bahan Contoh A · baku · g** (dicentang).
8. Pilihan centang **Kemasan Contoh A · kemasan · pcs** (dicentang).
9. Pilihan centang **Bahan Contoh B · baku · g** (tidak dicentang).
10. Aksi: **Tambahkan ke resep** -> `addMaterials` (primary); **Kembali ke draf** -> `edit` (secondary).

Frame dan PNG:

- `wJj9h` - **PCK-10 Atur bahan dan sub-resep / Normal Pencatat / HP 360** - [PNG](screenshot/PCK-10%20Atur%20bahan%20dan%20sub-resep%20-%20Normal%20Pencatat%20-%20HP%20360.png).
- `IquJA` - **PCK-10 Atur bahan dan sub-resep / Normal Pencatat / Tablet 768** - [PNG](screenshot/PCK-10%20Atur%20bahan%20dan%20sub-resep%20-%20Normal%20Pencatat%20-%20Tablet%20768.png).
- `GKYjS` - **PCK-10 Atur bahan dan sub-resep / Normal Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/GKYjS.png).

### PCK-11 - Rencana Produksi / Normal

DIPERBARUI. Peran/akses contoh: Pencatat. Induk: `ckwork`. Kelas: .pck-plan-products / .pck-plan-row / .pck-plan-summary.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Rencana Produksi** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`. Aktif **Rencana Produksi** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Produksi CK**.
4. Judul **Rencana Produksi**, penjelasan: Susun produk untuk tanggal produksi. Setiap produk memiliki PIC dan prioritas sendiri.
5. Isian **Tanggal produksi** (`date`); contoh **2026-11-17**.
6. Aksi: **Atur produk** -> `picker` (secondary).
7. Bagian **Produk dipilih**.
8. Isian **Batch Produk Contoh A** (`number`); contoh **2**.
9. Isian **PIC Produk Contoh A** (`select`); contoh **PPIC**; pilihan: Belum diisi / PPIC / Manager CK / Inventory.
10. Isian **Prioritas Produk Contoh A** (`select`); contoh **Normal**; pilihan: Belum diisi / Normal / Urgent.
11. Teks: Produk Contoh A · resep v1 · standar 110 pcs/batch · rencana 220 pcs.
12. Isian **Batch Produk Contoh B** (`number`); contoh **1**.
13. Isian **PIC Produk Contoh B** (`select`); contoh **Manager CK**; pilihan: Belum diisi / PPIC / Manager CK / Inventory.
14. Isian **Prioritas Produk Contoh B** (`select`); contoh **Urgent**; pilihan: Belum diisi / Normal / Urgent.
15. Teks: Produk Contoh B · resep v3 · standar 300 g/batch.
16. Isian **Batch Produk Contoh C** (`number`); contoh **1**.
17. Isian **PIC Produk Contoh C** (`select`); contoh **Manager CK**; pilihan: Belum diisi / PPIC / Manager CK / Inventory.
18. Isian **Prioritas Produk Contoh C** (`select`); contoh **Normal**; pilihan: Belum diisi / Normal / Urgent.
19. Teks: Produk Contoh C · resep v1 · standar 90 pcs/batch.
20. Bagian **Kebutuhan bahan · hanya baca**.
21. Tabel: **Bahan | Siapkan mentah | Perkiraan bersih**; hanya-baca.
22. Baris contoh: Bahan Contoh A | 1.600 g | 1.376 g.
23. Baris contoh: Adonan Contoh | 800 g | 800 g.
24. Baris contoh: Kemasan Contoh A | 24 pcs | 24 pcs.
25. Teks: Faktor susut berasal dari Acuan. Simpan rencana tidak memotong stok.
26. Aksi: **Simpan rencana** -> `savePlan` (primary); **Simpan Draf** -> `draftPlan` (secondary).
27. Kelompok di atas adalah contoh A/B/C; implementasi membentuk kelompok untuk seluruh produk terpilih, bukan tiga kelompok tetap. Saat C baru dicentang di mockup, barisnya kosong dan wajib dilengkapi sebelum Simpan.

Frame dan PNG:

- `hjFxl` - **PCK-11 Rencana Produksi / Normal Pencatat / HP 360** - [PNG](screenshot/PCK-11%20Rencana%20Produksi%20-%20Normal%20Pencatat%20-%20HP%20360.png).
- `rj2uK` - **PCK-11 Rencana Produksi / Normal Pencatat / Tablet 768** - [PNG](screenshot/PCK-11%20Rencana%20Produksi%20-%20Normal%20Pencatat%20-%20Tablet%20768.png).
- `mXhMT` - **PCK-11 Rencana Produksi / Normal Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/mXhMT.png).

### PCK-12 - Atur produk / Normal

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `plan`. Kelas: .grp / .note / .btn / .btn.sec.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Rencana Produksi › Atur produk** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Rencana Produksi** → Tablet `t.plan` / Laptop `d.plan`. Aktif **Atur produk** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Rencana Produksi**.
4. Judul **Atur produk**, penjelasan: Hanya produk berjenis Produksi yang tersedia.
5. Isian **Cari produk** (`search`); contoh **kosong**.
6. Pilihan centang **Produk Contoh A · 110 pcs/batch** (dicentang).
7. Pilihan centang **Produk Contoh B · 300 g/batch** (dicentang).
8. Pilihan centang **Produk Contoh C · 90 pcs/batch** (tidak dicentang).
9. Teks: Produk dagang, kemasan ulang, dan yang belum diklasifikasi tidak masuk pilihan.
10. Aksi: **Tambahkan produk** -> `addProducts` (primary); **Kembali ke rencana** -> `plan` (secondary).

Frame dan PNG:

- `w5NloZ` - **PCK-12 Atur produk / Normal Pencatat / HP 360** - [PNG](screenshot/PCK-12%20Atur%20produk%20-%20Normal%20Pencatat%20-%20HP%20360.png).
- `WBIHJ` - **PCK-12 Atur produk / Normal Pencatat / Tablet 768** - [PNG](screenshot/PCK-12%20Atur%20produk%20-%20Normal%20Pencatat%20-%20Tablet%20768.png).
- `aIlqk` - **PCK-12 Atur produk / Normal Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/aIlqk.png).

### PCK-13 - Rencana Produksi / Terkunci

DIPERBARUI. Peran/akses contoh: Pencatat. Induk: `ckwork`. Kelas: .pck-plan-row-locked.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Rencana Produksi** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`. Aktif **Rencana Produksi** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Produksi CK**.
4. Judul **Rencana Produksi**, penjelasan: 17 Nov 2026 · Aktif · RP-CONTOH-01
5. Pesan warn: **Rencana memiliki Log Tersimpan. Baris produk yang sudah tersimpan tidak dapat diubah; gunakan Void bila perlu membuat rencana baru.**
6. Tabel: **Produk | Batch | Versi resep | PIC**; hanya-baca.
7. Baris contoh: Produk Contoh A | 2 | v1 | PPIC.
8. Baris contoh: Produk Contoh B | 1 | v3 | Manager CK.
9. Bagian **Kebutuhan bahan · hanya baca**.
10. Tabel: **Bahan | Siapkan mentah | Perkiraan bersih**; hanya-baca.
11. Baris contoh: Bahan Contoh A | 1.600 g | 1.376 g.
12. Baris contoh: Adonan Contoh | 800 g | 800 g.
13. Baris contoh: Kemasan Contoh A | 24 pcs | 24 pcs.
14. Teks: Faktor susut berasal dari Acuan. Simpan rencana tidak memotong stok.
15. Aksi: **Buka Log Produksi** -> `logs` (primary); **Void rencana** -> `planVoid` (secondary).

Frame dan PNG:

- `jrUh4` - **PCK-13 Rencana Produksi / Terkunci Pencatat / HP 360** - [PNG](screenshot/PCK-13%20Rencana%20Produksi%20-%20Terkunci%20Pencatat%20-%20HP%20360.png).
- `ts7I7` - **PCK-13 Rencana Produksi / Terkunci Pencatat / Tablet 768** - [PNG](screenshot/PCK-13%20Rencana%20Produksi%20-%20Terkunci%20Pencatat%20-%20Tablet%20768.png).
- `bURCs` - **PCK-13 Rencana Produksi / Terkunci Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/bURCs.png).

### PCK-14 - Void rencana ini? / Konfirmasi Void

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `planLocked`. Kelas: .grp / .note / .btn / .btn.sec.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Rencana Produksi › Void rencana ini?** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Rencana Produksi** → Tablet `t.plan` / Laptop `d.plan`. Aktif **Void rencana ini?** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke rencana**.
4. Judul **Void rencana ini?**, penjelasan: RP-CONTOH-01 · 17 Nov 2026
5. Pesan warn: **Rencana ditandai Void. Riwayat tetap ada dan nomor rencana tidak digunakan ulang.**
6. Teks: Periksa kembali produk dan tanggal sebelum membatalkan.
7. Aksi: **Void rencana** -> `confirmVoidPlan` (primary); **Kembali ke rencana** -> `planLocked` (secondary).

Frame dan PNG:

- `t5sUe` - **PCK-14 Void rencana ini? / Konfirmasi Void Pencatat / HP 360** - [PNG](screenshot/PCK-14%20Void%20rencana%20ini-%20-%20Konfirmasi%20Void%20Pencatat%20-%20HP%20360.png).
- `N3nuX` - **PCK-14 Void rencana ini? / Konfirmasi Void Pencatat / Tablet 768** - [PNG](screenshot/PCK-14%20Void%20rencana%20ini-%20-%20Konfirmasi%20Void%20Pencatat%20-%20Tablet%20768.png).
- `GHiW3` - **PCK-14 Void rencana ini? / Konfirmasi Void Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/GHiW3.png).

### PCK-15 - Log Produksi / Normal

DIPERBARUI. Peran/akses contoh: Pencatat. Induk: `ckwork`. Kelas: .pck-log-card.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Log Produksi** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`. Aktif **Log Produksi** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Produksi CK**.
4. Judul **Log Produksi**, penjelasan: Hasil hari ini dan lanjutan dari hari produksi sebelumnya.
5. Isian **Tanggal** (`date`); contoh **2026-11-17**.
6. Bagian **Produksi hari ini**.
7. Entri **Produk Contoh A** - 2 batch · resep v1 · PPIC.; Draf · belum mengikat; **Lanjutkan** -> `log`.
8. Entri **Produk Contoh B** - 1 batch · resep v3 · Manager CK.; Tersimpan · QC Lolos; **Ubah log** -> `logB`.
9. Entri **Produk Contoh C** - 1 batch · resep v1 · Manager CK.; Belum diisi; **Catat hasil** -> `logC`.
10. Bagian **Lanjutan dari hari produksi sebelumnya**.
11. Entri **Produk Contoh A · hari olah 14 Nov** - Hasil olah 230 pcs · 2 packing · total 170 pcs.; Packing belum selesai; **Lanjutkan packing** -> `continuation`.
12. Aksi: **Produk di luar rencana** -> `urgent` (secondary); **Daftar Log** -> `logHistory` (secondary).

Frame dan PNG:

- `se72W` - **PCK-15 Log Produksi / Normal Pencatat / HP 360** - [PNG](screenshot/PCK-15%20Log%20Produksi%20-%20Normal%20Pencatat%20-%20HP%20360.png).
- `OvRKR` - **PCK-15 Log Produksi / Normal Pencatat / Tablet 768** - [PNG](screenshot/PCK-15%20Log%20Produksi%20-%20Normal%20Pencatat%20-%20Tablet%20768.png).
- `Y2ocWG` - **PCK-15 Log Produksi / Normal Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/Y2ocWG.png).

### PCK-16 - Produk Contoh A / Normal

DIPERBARUI. Peran/akses contoh: Pencatat. Induk: `logs`. Kelas: .grp / .note / .btn / .btn.sec.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Log Produksi › Produk Contoh A** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Log Produksi** → Tablet `t.logs` / Laptop `d.logs`. Aktif **Produk Contoh A** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Log Produksi**.
4. Judul **Produk Contoh A**, penjelasan: 17 Nov 2026 · 2 batch · resep v1 · PPIC.
5. Isian **Hasil real (pcs)** (`number`); contoh **230**.
6. Isian **Status produksi** (`select`); contoh **QC**; pilihan: Belum diisi / Olah / Menunggu / Packing / QC / Selesai.
7. Isian **Sesuai resep** (`select`); contoh **Ya**; pilihan: Belum diisi / Ya / Tidak.
8. Isian **QC** (`select`); contoh **Lolos**; pilihan: Belum diisi / Lolos / Tidak Lolos.
9. Isian **Catatan** (`textarea`); contoh **kosong**.
10. Bagian **Hasil perhitungan terakhir**.
11. Nilai berlabel: **Waste terhadap kebiasaan**: 10 pcs · 4,17% - Dalam ambang; **Selisih terhadap standar**: +10 pcs - Hasil lebih banyak dari standar.
12. Teks: Pembanding kebiasaan: 240 pcs · tren 5 batch memenuhi syarat. Hasil standar: 220 pcs.
13. Teks: Perhitungan diperbarui setelah Simpan log. Status boleh mundur.
14. Aksi: **Simpan log** -> `saveLog` (primary); **Simpan Draf** -> `draftLog` (secondary).

Frame dan PNG:

- `XMQ8g` - **PCK-16 Produk Contoh A / Normal Pencatat / HP 360** - [PNG](screenshot/PCK-16%20Produk%20Contoh%20A%20-%20Normal%20Pencatat%20-%20HP%20360.png).
- `fO8Ky` - **PCK-16 Produk Contoh A / Normal Pencatat / Tablet 768** - [PNG](screenshot/PCK-16%20Produk%20Contoh%20A%20-%20Normal%20Pencatat%20-%20Tablet%20768.png).
- `Y4L0b` - **PCK-16 Produk Contoh A / Normal Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/Y4L0b.png).

### PCK-17 - Lanjutan packing / Normal

DIPERBARUI. Peran/akses contoh: Pencatat. Induk: `logs`. Kelas: .grp / .note / .btn / .btn.sec.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Log Produksi › Lanjutan packing** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Log Produksi** → Tablet `t.logs` / Laptop `d.logs`. Aktif **Lanjutan packing** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Log Produksi**.
4. Judul **Lanjutan packing**, penjelasan: Produk Contoh A · hari olah 14 Nov 2026 · hasil olah 230 pcs. · 2 batch.
5. Bagian **Packing yang sudah tercatat**.
6. Tabel: **Tanggal | Hasil packing | Status**; hanya-baca.
7. Baris contoh: 15 Nov | 90 pcs | Packing.
8. Baris contoh: 16 Nov | 80 pcs | QC.
9. Teks: Total packing sebelumnya: 170 pcs. Log hari olah tetap tersimpan.
10. Nilai berlabel: **Waste packing kumulatif**: 60 pcs · 26,09% - Sementara · total packing 170 dari hasil olah 230 pcs.
11. Bagian **Packing hari ini**.
12. Isian **Tanggal packing** (`date`); contoh **2026-11-17**.
13. Isian **Hasil packing hari ini (pcs)** (`number`); contoh **50**.
14. Isian **Status** (`select`); contoh **Packing**; pilihan: Belum diisi / Olah / Menunggu / Packing / QC / Selesai.
15. Isian **QC** (`select`); contoh **Lolos**; pilihan: Belum diisi / Lolos / Tidak Lolos.
16. Isian **Catatan** (`textarea`); contoh **kosong**.
17. Pesan info: **Satu produksi dapat dipacking beberapa kali. Produk berhenti muncul di Lanjutan setelah status terakhir Selesai.**
18. Aksi: **Simpan lanjutan packing** -> `savePacking` (primary); **Simpan Draf** -> `draftPacking` (secondary).

Frame dan PNG:

- `S5UsS3` - **PCK-17 Lanjutan packing / Normal Pencatat / HP 360** - [PNG](screenshot/PCK-17%20Lanjutan%20packing%20-%20Normal%20Pencatat%20-%20HP%20360.png).
- `B6wrVx` - **PCK-17 Lanjutan packing / Normal Pencatat / Tablet 768** - [PNG](screenshot/PCK-17%20Lanjutan%20packing%20-%20Normal%20Pencatat%20-%20Tablet%20768.png).
- `rmhXr` - **PCK-17 Lanjutan packing / Normal Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/rmhXr.png).

### PCK-18 - Produk di luar rencana / Normal

DIPERBARUI. Peran/akses contoh: Pencatat. Induk: `logs`. Kelas: .grp / .note / .btn / .btn.sec.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Log Produksi › Produk di luar rencana** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Log Produksi** → Tablet `t.logs` / Laptop `d.logs`. Aktif **Produk di luar rencana** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Log Produksi**.
4. Judul **Produk di luar rencana**, penjelasan: Satu penyimpanan membuat rencana dan log sekaligus.
5. Isian **Tanggal produksi** (`date`); contoh **2026-11-17**.
6. Isian **Produk** (`select`); contoh **Produk Contoh A**; pilihan: Produk Contoh A / Produk Contoh B / Produk Contoh C.
7. Isian **Jumlah batch** (`number`); contoh **1**.
8. Isian **PIC** (`select`); contoh **PPIC**; pilihan: PPIC / Manager CK.
9. Isian **Prioritas** (`select`); contoh **Urgent**; pilihan: Normal / Urgent.
10. Isian **Hasil real (pcs)** (`number`); contoh **115**.
11. Isian **Status produksi** (`select`); contoh **Olah**; pilihan: Belum diisi / Olah / Menunggu / Packing / QC / Selesai.
12. Isian **Sesuai resep** (`select`); contoh **Ya**; pilihan: Belum diisi / Ya / Tidak.
13. Isian **QC** (`select`); contoh **Lolos**; pilihan: Belum diisi / Lolos / Tidak Lolos.
14. Isian **Catatan** (`textarea`); contoh **kosong**.
15. Aksi: **Simpan produksi di luar rencana** -> `saveUrgent` (primary); **Simpan Draf** -> `draftUrgent` (secondary).

Frame dan PNG:

- `cBDpj` - **PCK-18 Produk di luar rencana / Normal Pencatat / HP 360** - [PNG](screenshot/PCK-18%20Produk%20di%20luar%20rencana%20-%20Normal%20Pencatat%20-%20HP%20360.png).
- `G2t2N` - **PCK-18 Produk di luar rencana / Normal Pencatat / Tablet 768** - [PNG](screenshot/PCK-18%20Produk%20di%20luar%20rencana%20-%20Normal%20Pencatat%20-%20Tablet%20768.png).
- `d1PBsl` - **PCK-18 Produk di luar rencana / Normal Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/d1PBsl.png).

### PCK-19 - Produk Contoh A / Waste negatif

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `logs`. Kelas: .grp / .note / .btn / .btn.sec.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Log Produksi › Produk Contoh A** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Log Produksi** → Tablet `t.logs` / Laptop `d.logs`. Aktif **Produk Contoh A** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Log Produksi**.
4. Judul **Produk Contoh A**, penjelasan: 2 batch · resep v1 · hasil lebih banyak dari kebiasaan.
5. Isian **Hasil real (pcs)** (`number`); contoh **250**.
6. Nilai berlabel: **Waste terhadap kebiasaan**: −10 pcs · −4,17% - Lebih dari kebiasaan; **Selisih terhadap standar**: +30 pcs - Hasil lebih banyak dari standar.
7. Teks: Kebiasaan 240 pcs · hasil standar 220 pcs. Hasil lebih banyak tetap dapat disimpan.
8. Aksi: **Simpan log** -> `saveLog` (primary); **Simpan Draf** -> `draftLog` (secondary).

Frame dan PNG:

- `sUgSh` - **PCK-19 Produk Contoh A / Waste negatif Pencatat / HP 360** - [PNG](screenshot/PCK-19%20Produk%20Contoh%20A%20-%20Waste%20negatif%20Pencatat%20-%20HP%20360.png).
- `u4GplQ` - **PCK-19 Produk Contoh A / Waste negatif Pencatat / Tablet 768** - [PNG](screenshot/PCK-19%20Produk%20Contoh%20A%20-%20Waste%20negatif%20Pencatat%20-%20Tablet%20768.png).
- `s94ZGW` - **PCK-19 Produk Contoh A / Waste negatif Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/s94ZGW.png).

### PCK-20 - Produk Contoh C / Tanpa pembanding

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `logs`. Kelas: .grp / .note / .btn / .btn.sec.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Log Produksi › Produk Contoh C** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Log Produksi** → Tablet `t.logs` / Laptop `d.logs`. Aktif **Produk Contoh C** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Log Produksi**.
4. Judul **Produk Contoh C**, penjelasan: Pembanding belum lengkap.
5. Isian **Hasil real (pcs)** (`number`); contoh **90**.
6. Pesan warn: **Acuan belum real. Hasil standar dan angka real awal belum tersedia. Log tetap dapat disimpan.**
7. Nilai berlabel: **Waste terhadap kebiasaan**: —; **Selisih terhadap standar**: —.
8. Aksi: **Simpan log** -> `saveLog` (primary); **Simpan Draf** -> `draftLog` (secondary).

Frame dan PNG:

- `pZ2Rk` - **PCK-20 Produk Contoh C / Tanpa pembanding Pencatat / HP 360** - [PNG](screenshot/PCK-20%20Produk%20Contoh%20C%20-%20Tanpa%20pembanding%20Pencatat%20-%20HP%20360.png).
- `KoR4I` - **PCK-20 Produk Contoh C / Tanpa pembanding Pencatat / Tablet 768** - [PNG](screenshot/PCK-20%20Produk%20Contoh%20C%20-%20Tanpa%20pembanding%20Pencatat%20-%20Tablet%20768.png).
- `GKCSJ` - **PCK-20 Produk Contoh C / Tanpa pembanding Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/GKCSJ.png).

### PCK-21 - Masuk Produksi CK / Belum diatur

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `ck`. Kelas: .grp / .note / .btn / .btn.sec.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Masuk Produksi CK** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`. Aktif **Masuk Produksi CK** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Central Kitchen**.
4. Judul **Masuk Produksi CK**, penjelasan: Kode akses belum tersedia.
5. Pesan warn: **Kode Produksi CK belum diatur. Hubungi admin.**
6. Aksi: **Kembali ke Central Kitchen** -> `ck` (secondary).

Frame dan PNG:

- `kmC3y` - **PCK-21 Masuk Produksi CK / Belum diatur Pencatat / HP 360** - [PNG](screenshot/PCK-21%20Masuk%20Produksi%20CK%20-%20Belum%20diatur%20Pencatat%20-%20HP%20360.png).
- `YoEYw` - **PCK-21 Masuk Produksi CK / Belum diatur Pencatat / Tablet 768** - [PNG](screenshot/PCK-21%20Masuk%20Produksi%20CK%20-%20Belum%20diatur%20Pencatat%20-%20Tablet%20768.png).
- `awkOi` - **PCK-21 Masuk Produksi CK / Belum diatur Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/awkOi.png).

### PCK-22 - Masuk Produksi CK / Kode salah

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `ck`. Kelas: .grp / .note / .btn / .btn.sec.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Masuk Produksi CK** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`. Aktif **Masuk Produksi CK** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Central Kitchen**.
4. Judul **Masuk Produksi CK**, penjelasan: Periksa kode akses yang dimasukkan.
5. Isian **Kode akses Produksi CK** (`password`); contoh **kosong**.
6. Pesan bad: **Kode tidak sesuai. Silakan periksa dan coba lagi.**
7. Aksi: **Periksa kode** -> `login` (primary).

Frame dan PNG:

- `urTkL` - **PCK-22 Masuk Produksi CK / Kode salah Pencatat / HP 360** - [PNG](screenshot/PCK-22%20Masuk%20Produksi%20CK%20-%20Kode%20salah%20Pencatat%20-%20HP%20360.png).
- `vrSAx` - **PCK-22 Masuk Produksi CK / Kode salah Pencatat / Tablet 768** - [PNG](screenshot/PCK-22%20Masuk%20Produksi%20CK%20-%20Kode%20salah%20Pencatat%20-%20Tablet%20768.png).
- `k4GYI` - **PCK-22 Masuk Produksi CK / Kode salah Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/k4GYI.png).

### PCK-23 - Akses sementara terkunci / Terkunci

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `ck`. Kelas: .grp / .note / .btn / .btn.sec.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Akses sementara terkunci** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`. Aktif **Akses sementara terkunci** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Central Kitchen**.
4. Judul **Akses sementara terkunci**, penjelasan: Terlalu banyak kode salah.
5. Pesan warn: **8 kali kode salah. Coba lagi setelah 10 menit.**
6. Teks: Hubungi pengelola bila membutuhkan bantuan.
7. Aksi: **Kembali ke Central Kitchen** -> `ck` (secondary).

Frame dan PNG:

- `H1zsJ` - **PCK-23 Akses sementara terkunci / Terkunci Pencatat / HP 360** - [PNG](screenshot/PCK-23%20Akses%20sementara%20terkunci%20-%20Terkunci%20Pencatat%20-%20HP%20360.png).
- `a2J4MX` - **PCK-23 Akses sementara terkunci / Terkunci Pencatat / Tablet 768** - [PNG](screenshot/PCK-23%20Akses%20sementara%20terkunci%20-%20Terkunci%20Pencatat%20-%20Tablet%20768.png).
- `B9VSBF` - **PCK-23 Akses sementara terkunci / Terkunci Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/B9VSBF.png).

### PCK-24 - Belum ada data / Kosong

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `ckwork`. Kelas: .grp / .note / .btn / .btn.sec.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Belum ada data** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`. Aktif **Belum ada data** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Produksi CK**.
4. Judul **Belum ada data**, penjelasan: Tidak ada data untuk pilihan ini.
5. Pesan info: **Ubah tanggal atau kata pencarian. Data yang sudah tersimpan tetap aman.**
6. Aksi: **Kembali ke daftar** -> `acuan` (secondary).

Frame dan PNG:

- `UY6hQ` - **PCK-24 Belum ada data / Kosong Pencatat / HP 360** - [PNG](screenshot/PCK-24%20Belum%20ada%20data%20-%20Kosong%20Pencatat%20-%20HP%20360.png).
- `R7Bow` - **PCK-24 Belum ada data / Kosong Pencatat / Tablet 768** - [PNG](screenshot/PCK-24%20Belum%20ada%20data%20-%20Kosong%20Pencatat%20-%20Tablet%20768.png).
- `V27YME` - **PCK-24 Belum ada data / Kosong Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/V27YME.png).

### PCK-25 - Memuat data / Memuat

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `ckwork`. Kelas: .grp / .note / .btn / .btn.sec.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Memuat data** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`. Aktif **Memuat data** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Produksi CK**.
4. Judul **Memuat data**, penjelasan: Sedang mengambil data. Mohon tunggu.
5. Placeholder memuat data, ukuran area/filter dipertahankan.

Frame dan PNG:

- `Syolf` - **PCK-25 Memuat data / Memuat Pencatat / HP 360** - [PNG](screenshot/PCK-25%20Memuat%20data%20-%20Memuat%20Pencatat%20-%20HP%20360.png).
- `uk7EO` - **PCK-25 Memuat data / Memuat Pencatat / Tablet 768** - [PNG](screenshot/PCK-25%20Memuat%20data%20-%20Memuat%20Pencatat%20-%20Tablet%20768.png).
- `Q0Xcnw` - **PCK-25 Memuat data / Memuat Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/Q0Xcnw.png).

### PCK-26 - Data belum termuat / Galat

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `ckwork`. Kelas: .grp / .note / .btn / .btn.sec.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Data belum termuat** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`. Aktif **Data belum termuat** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Produksi CK**.
4. Judul **Data belum termuat**, penjelasan: Periksa koneksi lalu coba lagi.
5. Pesan bad: **Tidak ada perubahan yang tersimpan. Isian dipertahankan.**
6. Aksi: **Coba lagi** -> `retry` (primary); **Kembali ke daftar** -> `acuan` (secondary).

Frame dan PNG:

- `E7AqS` - **PCK-26 Data belum termuat / Galat Pencatat / HP 360** - [PNG](screenshot/PCK-26%20Data%20belum%20termuat%20-%20Galat%20Pencatat%20-%20HP%20360.png).
- `Gyl8m` - **PCK-26 Data belum termuat / Galat Pencatat / Tablet 768** - [PNG](screenshot/PCK-26%20Data%20belum%20termuat%20-%20Galat%20Pencatat%20-%20Tablet%20768.png).
- `qzxKk` - **PCK-26 Data belum termuat / Galat Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/qzxKk.png).

### PCK-27 - Perubahan tersimpan / Berhasil

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `ckwork`. Kelas: .grp / .note / .btn / .btn.sec.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Perubahan tersimpan** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`. Aktif **Perubahan tersimpan** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Produksi CK**.
4. Judul **Perubahan tersimpan**, penjelasan: Data contoh berhasil dicatat.
5. Pesan ok: **Selesai. Anda dapat melanjutkan pekerjaan berikutnya.**
6. Aksi: **Kembali ke daftar** -> `return` (primary).

Frame dan PNG:

- `VahZn` - **PCK-27 Perubahan tersimpan / Berhasil Pencatat / HP 360** - [PNG](screenshot/PCK-27%20Perubahan%20tersimpan%20-%20Berhasil%20Pencatat%20-%20HP%20360.png).
- `FMFw7` - **PCK-27 Perubahan tersimpan / Berhasil Pencatat / Tablet 768** - [PNG](screenshot/PCK-27%20Perubahan%20tersimpan%20-%20Berhasil%20Pencatat%20-%20Tablet%20768.png).
- `fa3j7` - **PCK-27 Perubahan tersimpan / Berhasil Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/fa3j7.png).

### PCK-28 - Produk Contoh A / Harga belum lengkap

DIPERBARUI. Peran/akses contoh: Owner. Induk: `acuan`. Kelas: .pck-recipe-form / .pck-recipe-bom.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Acuan Produksi › Produk Contoh A** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Acuan Produksi** → Tablet `t.acuan` / Laptop `d.acuan`. Aktif **Produk Contoh A** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Acuan Produksi**.
4. Judul **Produk Contoh A**, penjelasan: Versi 2 · Draf · harga bahan belum lengkap.
5. Pesan bad: **Aktivasi ditolak: harga Bahan Contoh A belum tersedia. Lengkapi harga bahan sebelum mengaktifkan versi.**
6. Isian **Hasil standar per batch** (`number`); contoh **110**.
7. Isian **Satuan hasil** (`text`, hanya-baca); contoh **pcs**; pilihan: pcs / g / ml.
8. Isian **Biaya tambahan (%)** (`number`); contoh **4**.
9. Bagian **Bahan dan sub-resep**.
10. Tabel: **Bahan / sub-resep | Takaran | Satuan | Jenis**; takaran bisa diedit.
11. Baris contoh: Bahan Contoh A | 800 | g | Baku.
12. Baris contoh: Kemasan Contoh A | 12 | pcs | Kemasan.
13. Baris contoh: Adonan Contoh | 400 | g | Sub-resep.
14. Pesan warn: **HPP standar belum lengkap: harga Bahan Contoh A belum tersedia. Angka yang belum tersedia ditampilkan “—”, bukan 0.**
15. Nilai berlabel: **HPP standar per batch**: —; **HPP standar per porsi**: —; **HPP standar per kemasan**: —.
16. Aksi: **Simpan Draf** -> `saveRecipe` (primary); **Aktifkan versi** -> `activate` (secondary).

Frame dan PNG:

- `y9IWcF` - **PCK-28 Produk Contoh A / Harga belum lengkap Owner / HP 360** - [PNG](screenshot/PCK-28%20Produk%20Contoh%20A%20-%20Harga%20belum%20lengkap%20Owner%20-%20HP%20360.png).
- `t4kGEQ` - **PCK-28 Produk Contoh A / Harga belum lengkap Owner / Tablet 768** - [PNG](screenshot/PCK-28%20Produk%20Contoh%20A%20-%20Harga%20belum%20lengkap%20Owner%20-%20Tablet%20768.png).
- `qWS4k` - **PCK-28 Produk Contoh A / Harga belum lengkap Owner / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/qWS4k.png).

### PCK-29 - Akses aktivasi dibatasi / Dibatasi

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `acuanEdit`. Kelas: .pck-recipe-form / .pck-recipe-bom.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Acuan Produksi › Akses aktivasi dibatasi** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Acuan Produksi** → Tablet `t.acuan` / Laptop `d.acuan`. Aktif **Akses aktivasi dibatasi** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke draf resep**.
4. Judul **Akses aktivasi dibatasi**, penjelasan: Versi resep dapat disiapkan sebagai draf.
5. Pesan info: **Hanya Owner/Manager yang dapat mengaktifkan versi dan melihat HPP standar.**
6. Aksi: **Kembali ke draf** -> `edit` (primary).

Frame dan PNG:

- `d6JayP` - **PCK-29 Akses aktivasi dibatasi / Dibatasi Pencatat / HP 360** - [PNG](screenshot/PCK-29%20Akses%20aktivasi%20dibatasi%20-%20Dibatasi%20Pencatat%20-%20HP%20360.png).
- `u7TWk` - **PCK-29 Akses aktivasi dibatasi / Dibatasi Pencatat / Tablet 768** - [PNG](screenshot/PCK-29%20Akses%20aktivasi%20dibatasi%20-%20Dibatasi%20Pencatat%20-%20Tablet%20768.png).
- `zRWqR` - **PCK-29 Akses aktivasi dibatasi / Dibatasi Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/zRWqR.png).

### PCK-30 - Central Kitchen / Normal

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `home`. Kelas: .grp / .note / .btn / .btn.sec.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen** hanya tablet/laptop.
2. Tautan breadcrumb: Tidak ada induk pada halaman akar. Aktif **Central Kitchen** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Beranda**.
4. Judul **Central Kitchen**, penjelasan: Produksi dan layanan untuk tim Central Kitchen.
5. Bagian **Produksi CK**.
6. Entri **Acuan Produksi** - Resep, hasil standar, dan riwayat versi.; ; **Buka acuan →** -> `acuan`.
7. Entri **Rencana Produksi** - Susun produk dan batch.; ; **Susun rencana →** -> `plan`.
8. Entri **Log Produksi** - Catat hasil real dan packing.; ; **Catat produksi →** -> `logs`.
9. Aksi: **Daftar Log →** -> `logHistory` (link).
10. Bagian **Tim Central Kitchen**.
11. Entri **Absensi** - Masuk dan pulang tim CK.; ; **Buka absensi →** -> `roster`.
12. Entri **Pengajuan & data tim** - Perizinan, Banding, Kompensasi, dan Data Karyawan.; ; **Layanan tim →** -> `team`.

Frame dan PNG:

- `sUDOd` - **PCK-30 Central Kitchen / Normal Pencatat / HP 360** - [PNG](screenshot/PCK-30%20Central%20Kitchen%20-%20Normal%20Pencatat%20-%20HP%20360.png).
- `NHSTs` - **PCK-30 Central Kitchen / Normal Pencatat / Tablet 768** - [PNG](screenshot/PCK-30%20Central%20Kitchen%20-%20Normal%20Pencatat%20-%20Tablet%20768.png).
- `hRmjt` - **PCK-30 Central Kitchen / Normal Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/hRmjt.png).

### PCK-31 - Kemasan Contoh A / Normal

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `acuan`. Kelas: .pck-recipe-form / .pck-recipe-bom.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Acuan Produksi › Kemasan Contoh A** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Acuan Produksi** → Tablet `t.acuan` / Laptop `d.acuan`. Aktif **Kemasan Contoh A** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Acuan Produksi**.
4. Judul **Kemasan Contoh A**, penjelasan: Kemasan ulang · hanya baca · mengikuti resep induk.
5. Pesan info: **Acuan kemasan ulang mengikuti Produk Contoh A. Perubahan resep dilakukan pada produk induk.**
6. Entri **Produk Contoh A** - Produk induk · hasil standar 110 pcs per batch.; Resep v1 Aktif; **Lihat acuan induk** -> `read`.

Frame dan PNG:

- `PDD8a` - **PCK-31 Kemasan Contoh A / Normal Pencatat / HP 360** - [PNG](screenshot/PCK-31%20Kemasan%20Contoh%20A%20-%20Normal%20Pencatat%20-%20HP%20360.png).
- `GP21t` - **PCK-31 Kemasan Contoh A / Normal Pencatat / Tablet 768** - [PNG](screenshot/PCK-31%20Kemasan%20Contoh%20A%20-%20Normal%20Pencatat%20-%20Tablet%20768.png).
- `vWoJc` - **PCK-31 Kemasan Contoh A / Normal Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/vWoJc.png).

### PCK-32 - Produk Contoh A / Normal

TETAP; peran diselaraskan. Peran/akses contoh: Owner. Induk: `acuan`. Kelas: .pck-recipe-form / .pck-recipe-bom.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Acuan Produksi › Produk Contoh A** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Acuan Produksi** → Tablet `t.acuan` / Laptop `d.acuan`. Aktif **Produk Contoh A** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Acuan Produksi**.
4. Judul **Produk Contoh A**, penjelasan: Versi 1 · Aktif · hanya baca · HPP standar dibekukan saat aktivasi.
5. Pesan info: **Versi Aktif hanya bisa dibaca. Untuk perubahan, buat draf dari salinan.**
6. Nilai berlabel: **Hasil standar per batch**: 110 pcs; **Takaran per porsi**: 1 pcs; **Isi per kemasan**: 10 pcs.
7. Bagian **Bahan dan sub-resep**.
8. Tabel: **Bahan / sub-resep | Takaran | Satuan | Jenis**; hanya-baca.
9. Baris contoh: Bahan Contoh A | 800 | g | Baku.
10. Baris contoh: Kemasan Contoh A | 12 | pcs | Kemasan.
11. Baris contoh: Adonan Contoh | 400 | g | Sub-resep.
12. Teks: Bahan Contoh A · faktor hasil bersih 86% · diukur 16 Nov 2026. Pengukuran pada versi ini hanya baca.
13. Bagian **HPP standar · contoh**.
14. Nilai berlabel: **Per batch**: Rp 83.600; **Per porsi**: Rp 760; **Per kemasan**: Rp 7.600.
15. Teks: HPP standar versi ini memakai snapshot harga saat aktivasi; perubahan harga master tidak mengubah versi lama.
16. Aksi: **Buat draf dari salinan** -> `copyRecipe` (primary); **Riwayat versi** -> `history` (secondary).

Frame dan PNG:

- `t7Lsc` - **PCK-32 Produk Contoh A / Normal Owner / HP 360** - [PNG](screenshot/PCK-32%20Produk%20Contoh%20A%20-%20Normal%20Owner%20-%20HP%20360.png).
- `x0Y7f` - **PCK-32 Produk Contoh A / Normal Owner / Tablet 768** - [PNG](screenshot/PCK-32%20Produk%20Contoh%20A%20-%20Normal%20Owner%20-%20Tablet%20768.png).
- `P1qJdk` - **PCK-32 Produk Contoh A / Normal Owner / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/P1qJdk.png).

### PCK-33 - Acuan Produksi / Normal

TETAP; peran diselaraskan. Peran/akses contoh: Owner. Induk: `ckwork`. Kelas: .pck-recipe-form / .pck-recipe-bom.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Acuan Produksi** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`. Aktif **Acuan Produksi** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Produksi CK**.
4. Judul **Acuan Produksi**, penjelasan: Cari produk atau bahan untuk melihat dan memperbarui acuan produksi.
5. Kotak **Cari produk atau bahan** dan **+ Acuan Baru** hanya Owner/Manager. Pencatat tidak mendapat tombol baru.
6. Tabel Acuan: **Produk | Ringkasan bahan | Versi aktif | Hasil standar | Draf | Aksi**. A memiliki Draf; B belum memiliki Draf dan pensil membuat salinan; kemasan menunjuk induk hanya-baca.
7. Teks: Pensil membuka Draf yang ada atau membuat salinan dari versi Aktif.

Frame dan PNG:

- `CJfA3` - **PCK-33 Acuan Produksi / Normal Owner / HP 360** - [PNG](screenshot/PCK-33%20Acuan%20Produksi%20-%20Normal%20Owner%20-%20HP%20360.png).
- `T607G7` - **PCK-33 Acuan Produksi / Normal Owner / Tablet 768** - [PNG](screenshot/PCK-33%20Acuan%20Produksi%20-%20Normal%20Owner%20-%20Tablet%20768.png).
- `P41vH` - **PCK-33 Acuan Produksi / Normal Owner / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/P41vH.png).

### PCK-34 - Acuan Baru / Normal

TETAP; peran diselaraskan. Peran/akses contoh: Owner. Induk: `acuan`. Kelas: .pck-recipe-form / .pck-recipe-bom.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Acuan Produksi › Acuan Baru** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Acuan Produksi** → Tablet `t.acuan` / Laptop `d.acuan`. Aktif **Acuan Baru** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Acuan Produksi**.
4. Judul **Acuan Baru**, penjelasan: Isi informasi dasar produk, lalu lengkapi resepnya.
5. Bagian **Informasi acuan**.
6. Isian **Nama produk** (`text`); contoh **kosong**.
7. Isian **Satuan hasil** (`select`); contoh **pcs**; pilihan: pcs / g / ml.
8. Isian **Hasil standar per batch** (`number`); contoh **kosong**.
9. Aksi: **Simpan & edit resep** -> `createRecipe` (primary); **Batal** -> `acuan` (secondary).

Frame dan PNG:

- `PVNcK` - **PCK-34 Acuan Baru / Normal Owner / HP 360** - [PNG](screenshot/PCK-34%20Acuan%20Baru%20-%20Normal%20Owner%20-%20HP%20360.png).
- `WXHUN` - **PCK-34 Acuan Baru / Normal Owner / Tablet 768** - [PNG](screenshot/PCK-34%20Acuan%20Baru%20-%20Normal%20Owner%20-%20Tablet%20768.png).
- `zDXLg` - **PCK-34 Acuan Baru / Normal Owner / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/zDXLg.png).

### PCK-35 - Acuan Baru / Nama sudah ada

TETAP; peran diselaraskan. Peran/akses contoh: Owner. Induk: `acuan`. Kelas: .pck-recipe-form / .pck-recipe-bom.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Acuan Produksi › Acuan Baru** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Acuan Produksi** → Tablet `t.acuan` / Laptop `d.acuan`. Aktif **Acuan Baru** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Acuan Produksi**.
4. Judul **Acuan Baru**, penjelasan: Periksa nama produk sebelum menyimpan.
5. Pesan bad: **Nama produk sudah digunakan. Buka acuan yang ada atau gunakan nama lain.**
6. Bagian **Informasi acuan**.
7. Isian **Nama produk** (`text`); contoh **Produk Contoh A**.
8. Isian **Satuan hasil** (`select`); contoh **pcs**; pilihan: pcs / g / ml.
9. Isian **Hasil standar per batch** (`number`); contoh **kosong**.
10. Aksi: **Simpan & edit resep** -> `createRecipe` (primary); **Batal** -> `acuan` (secondary).

Frame dan PNG:

- `f7da0P` - **PCK-35 Acuan Baru / Nama sudah ada Owner / HP 360** - [PNG](screenshot/PCK-35%20Acuan%20Baru%20-%20Nama%20sudah%20ada%20Owner%20-%20HP%20360.png).
- `oyzwe` - **PCK-35 Acuan Baru / Nama sudah ada Owner / Tablet 768** - [PNG](screenshot/PCK-35%20Acuan%20Baru%20-%20Nama%20sudah%20ada%20Owner%20-%20Tablet%20768.png).
- `hnbWy` - **PCK-35 Acuan Baru / Nama sudah ada Owner / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/hnbWy.png).

### PCK-36 - Akses Acuan Baru dibatasi / Dibatasi

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `acuan`. Kelas: .pck-recipe-form / .pck-recipe-bom.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Acuan Produksi › Akses dibatasi** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Acuan Produksi** → Tablet `t.acuan` / Laptop `d.acuan`. Aktif **Akses dibatasi** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Acuan Produksi**.
4. Judul **Akses Acuan Baru dibatasi**, penjelasan: Pembuatan produk baru tersedia untuk Owner/Manager.
5. Pesan info: **Anda tetap dapat menyusun Draf untuk produk yang sudah ada.**
6. Aksi: **Kembali ke Acuan Produksi** -> `acuan` (primary).

Frame dan PNG:

- `m9WgP` - **PCK-36 Akses Acuan Baru dibatasi / Dibatasi Pencatat / HP 360** - [PNG](screenshot/PCK-36%20Akses%20Acuan%20Baru%20dibatasi%20-%20Dibatasi%20Pencatat%20-%20HP%20360.png).
- `lBAGk` - **PCK-36 Akses Acuan Baru dibatasi / Dibatasi Pencatat / Tablet 768** - [PNG](screenshot/PCK-36%20Akses%20Acuan%20Baru%20dibatasi%20-%20Dibatasi%20Pencatat%20-%20Tablet%20768.png).
- `cY4sl` - **PCK-36 Akses Acuan Baru dibatasi / Dibatasi Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/cY4sl.png).

### PCK-37 - Produk Contoh Baru / Draf versi 1

DIPERBARUI. Peran/akses contoh: Owner. Induk: `acuan`. Kelas: .pck-recipe-form / .pck-recipe-bom.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Acuan Produksi › Draf versi 1** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Acuan Produksi** → Tablet `t.acuan` / Laptop `d.acuan`. Aktif **Draf versi 1** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Acuan Produksi**.
4. Judul **Produk Contoh Baru**, penjelasan: Versi 1 · Draf · produk baru dibuat.
5. Pesan ok: **Acuan baru tersimpan. Tambahkan bahan untuk melengkapi resep.**
6. Isian **Hasil standar per batch** (`number`); contoh **120**.
7. Isian **Satuan hasil** (`text`, hanya-baca); contoh **pcs**.
8. Isian **Biaya tambahan (%)** (`number`); contoh **0**.
9. Bagian **Bahan dan sub-resep**.
10. Teks: Belum ada bahan dalam resep.
11. Aksi: **Atur bahan** -> `materials` (secondary).
12. Bagian **HPP standar · contoh**.
13. Teks: — · lengkapi bahan dan Simpan Draf untuk melihat HPP standar.
14. Aksi: **Simpan Draf** -> `saveRecipe` (primary); **Aktifkan versi** -> `activate` (secondary).

Frame dan PNG:

- `gprqP` - **PCK-37 Produk Contoh Baru / Draf versi 1 Owner / HP 360** - [PNG](screenshot/PCK-37%20Produk%20Contoh%20Baru%20-%20Draf%20versi%201%20Owner%20-%20HP%20360.png).
- `qvrFe` - **PCK-37 Produk Contoh Baru / Draf versi 1 Owner / Tablet 768** - [PNG](screenshot/PCK-37%20Produk%20Contoh%20Baru%20-%20Draf%20versi%201%20Owner%20-%20Tablet%20768.png).
- `ZBAYv` - **PCK-37 Produk Contoh Baru / Draf versi 1 Owner / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/ZBAYv.png).

### PCK-38 - Produk Contoh A / Draf

DIPERBARUI. Peran/akses contoh: Pencatat. Induk: `logs`. Kelas: .grp / .note / .btn / .btn.sec.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Log Produksi › Draf** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Log Produksi** → Tablet `t.logs` / Laptop `d.logs`. Aktif **Draf** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Log Produksi**.
4. Judul **Produk Contoh A**, penjelasan: 17 November 2026 · 2 batch · resep v1 · LP-CONTOH-003.
5. Pesan warn: **Draf · belum mengikat. Hasil real, QC, dan catatan boleh diisi nanti.**
6. Isian **Hasil real (pcs)** (`number`); contoh **kosong**.
7. Isian **Status produksi** (`select`); contoh **QC**; pilihan: Belum diisi / Olah / Menunggu / Packing / QC / Selesai.
8. Isian **Sesuai resep** (`select`); contoh **kosong**; pilihan: Belum diisi / Ya / Tidak.
9. Isian **QC** (`select`); contoh **kosong**; pilihan: Belum diisi / Lolos / Tidak Lolos.
10. Isian **Catatan** (`textarea`); contoh **kosong**.
11. Bagian **Hasil perhitungan terakhir**.
12. Teks: Hasil perhitungan ditampilkan setelah Simpan log.
13. Teks: Perhitungan diperbarui setelah Simpan log. Status boleh mundur.
14. Aksi: **Simpan log** -> `saveLog` (primary); **Simpan Draf** -> `draftLog` (secondary).

Frame dan PNG:

- `fbZMV` - **PCK-38 Produk Contoh A / Draf Pencatat / HP 360** - [PNG](screenshot/PCK-38%20Produk%20Contoh%20A%20-%20Draf%20Pencatat%20-%20HP%20360.png).
- `VOYXx` - **PCK-38 Produk Contoh A / Draf Pencatat / Tablet 768** - [PNG](screenshot/PCK-38%20Produk%20Contoh%20A%20-%20Draf%20Pencatat%20-%20Tablet%20768.png).
- `xDyTG` - **PCK-38 Produk Contoh A / Draf Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/xDyTG.png).

### PCK-39 - Produk Contoh A / Catatan wajib

DIPERBARUI. Peran/akses contoh: Pencatat. Induk: `logs`. Kelas: .grp / .note / .btn / .btn.sec.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Log Produksi › Catat hasil** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Log Produksi** → Tablet `t.logs` / Laptop `d.logs`. Aktif **Catat hasil** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Log Produksi**.
4. Judul **Produk Contoh A**, penjelasan: 17 November 2026 · 2 batch · resep v1.
5. Pesan bad: **Catatan wajib diisi karena QC Tidak Lolos. Simpan Draf tetap tersedia.**
6. Isian **Hasil real (pcs)** (`number`); contoh **230**.
7. Isian **Status produksi** (`select`); contoh **QC**; pilihan: Belum diisi / Olah / Menunggu / Packing / QC / Selesai.
8. Isian **Sesuai resep** (`select`); contoh **Ya**; pilihan: Belum diisi / Ya / Tidak.
9. Isian **QC** (`select`); contoh **Tidak Lolos**; pilihan: Belum diisi / Lolos / Tidak Lolos.
10. Isian **Catatan** (`textarea`); contoh **kosong**.
11. Bagian **Hasil perhitungan terakhir**.
12. Nilai berlabel: **Waste terhadap kebiasaan**: 10 pcs · 4,17% - Dalam ambang; **Selisih terhadap standar**: +10 pcs - Hasil lebih banyak dari standar.
13. Teks: Pembanding kebiasaan: 240 pcs · tren 5 batch memenuhi syarat. Hasil standar: 220 pcs.
14. Teks: Perhitungan diperbarui setelah Simpan log. Status boleh mundur.
15. Aksi: **Simpan log** -> `saveLog` (primary); **Simpan Draf** -> `draftLog` (secondary).

Frame dan PNG:

- `e0a2N` - **PCK-39 Produk Contoh A / Catatan wajib Pencatat / HP 360** - [PNG](screenshot/PCK-39%20Produk%20Contoh%20A%20-%20Catatan%20wajib%20Pencatat%20-%20HP%20360.png).
- `XcIw8` - **PCK-39 Produk Contoh A / Catatan wajib Pencatat / Tablet 768** - [PNG](screenshot/PCK-39%20Produk%20Contoh%20A%20-%20Catatan%20wajib%20Pencatat%20-%20Tablet%20768.png).
- `pn5mC` - **PCK-39 Produk Contoh A / Catatan wajib Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/pn5mC.png).

### PCK-40 - Daftar Log / Normal

DIPERBARUI. Peran/akses contoh: Pencatat. Induk: `ckwork`. Kelas: .pck-log-filters / .pck-log-table / .pck-log-actions / .pck-log-pagination.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Daftar Log** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`. Aktif **Daftar Log** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Produksi CK**.
4. Judul **Daftar Log**, penjelasan: Riwayat produksi, Draf, dan lanjutan packing.
5. Isian **Dari tanggal** (`date`); contoh **01 Nov 2026**.
6. Isian **Sampai tanggal** (`date`); contoh **30 Nov 2026**.
7. Isian **Cari produk, ID Log, atau catatan** (`search`); contoh **kosong**.
8. Checkbox **Tampilkan Void**, awal tidak dicentang; **Baris per halaman**: 10 / 25 / 50.
9. Tabel **Tanggal | ID Log | Produk | Hasil aktual | Status produksi | QC | Status dokumen | Catatan | Dibuat oleh | Aksi**. Ikon mata -> detail hanya-baca. **Lanjutkan** hanya Draf non-Void. Laptop Aksi 154 px, tombol 102 px; tidak membungkus.
10. Halaman: **1–3 dari 3 log**; **Sebelumnya**, halaman **1**, **Berikutnya**; nonaktif sesuai jumlah data.

Frame dan PNG:

- `V9GWuQ` - **PCK-40 Daftar Log / Normal Pencatat / HP 360** - [PNG](screenshot/PCK-40%20Daftar%20Log%20-%20Normal%20Pencatat%20-%20HP%20360.png).
- `jpXFM` - **PCK-40 Daftar Log / Normal Pencatat / Tablet 768** - [PNG](screenshot/PCK-40%20Daftar%20Log%20-%20Normal%20Pencatat%20-%20Tablet%20768.png).
- `SXQo8` - **PCK-40 Daftar Log / Normal Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/SXQo8.png).

### PCK-41 - Detail Log Produksi / Hanya baca

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `logHistory`. Kelas: .grp / .note / .btn / .btn.sec.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Daftar Log › Detail** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Daftar Log** → Tablet `t.logHistory` / Laptop `d.logHistory`. Aktif **Detail** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Daftar Log**.
4. Judul **Detail Log Produksi**, penjelasan: LP-CONTOH-001 · 16 November 2026 · Tersimpan
5. Nilai hanya-baca **Produk**: Produk Contoh A.
6. Nilai hanya-baca **Jumlah batch**: 2 batch.
7. Nilai hanya-baca **Versi resep**: v1 · versi saat log dicatat.
8. Nilai hanya-baca **Hasil aktual**: 230 pcs.
9. Nilai hanya-baca **Status produksi**: Packing.
10. Nilai hanya-baca **QC**: Lolos.
11. Nilai hanya-baca **Sesuai resep**: Ya.
12. Nilai hanya-baca **Dibuat oleh**: PPIC.
13. Bagian **Hasil produksi**.
14. Nilai berlabel: **Waste terhadap kebiasaan**: 10 pcs · 4,17% - Dalam ambang; **Selisih terhadap standar**: +10 pcs - Hasil lebih banyak dari standar.
15. Bagian **Catatan**.
16. Teks: Packing dilanjutkan bertahap. Sebagian hasil masih menunggu pengemasan.
17. Bagian **Riwayat lanjutan packing**.
18. Tabel: **Tanggal | Hasil packing | Status | QC**; hanya-baca.
19. Baris contoh: 17 Nov 2026 | 90 pcs | Packing | Lolos.
20. Baris contoh: 18 Nov 2026 | 80 pcs | QC | Lolos.
21. Teks: Total packing 170 pcs dari hasil olah 230 pcs.

Frame dan PNG:

- `f8Eq9y` - **PCK-41 Detail Log Produksi / Hanya baca Pencatat / HP 360** - [PNG](screenshot/PCK-41%20Detail%20Log%20Produksi%20-%20Hanya%20baca%20Pencatat%20-%20HP%20360.png).
- `m34weL` - **PCK-41 Detail Log Produksi / Hanya baca Pencatat / Tablet 768** - [PNG](screenshot/PCK-41%20Detail%20Log%20Produksi%20-%20Hanya%20baca%20Pencatat%20-%20Tablet%20768.png).
- `G0LI2` - **PCK-41 Detail Log Produksi / Hanya baca Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/G0LI2.png).

### PCK-42 - Daftar Log / Tampilkan Void

DIPERBARUI. Peran/akses contoh: Pencatat. Induk: `ckwork`. Kelas: .pck-log-filters / .pck-log-table / .pck-log-actions / .pck-log-pagination.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Daftar Log** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`. Aktif **Daftar Log** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Produksi CK**.
4. Judul **Daftar Log**, penjelasan: Termasuk log yang ditandai Void.
5. Isian **Dari tanggal** (`date`); contoh **01 Nov 2026**.
6. Isian **Sampai tanggal** (`date`); contoh **30 Nov 2026**.
7. Isian **Cari produk, ID Log, atau catatan** (`search`); contoh **kosong**.
8. Checkbox **Tampilkan Void**, awal dicentang; **Baris per halaman**: 10 / 25 / 50.
9. Tabel **Tanggal | ID Log | Produk | Hasil aktual | Status produksi | QC | Status dokumen | Catatan | Dibuat oleh | Aksi**. Ikon mata -> detail hanya-baca. **Lanjutkan** hanya Draf non-Void. Laptop Aksi 154 px, tombol 102 px; tidak membungkus.
10. Halaman: **1–4 dari 4 log**; **Sebelumnya**, halaman **1**, **Berikutnya**; nonaktif sesuai jumlah data.

Frame dan PNG:

- `JK5qd` - **PCK-42 Daftar Log / Tampilkan Void Pencatat / HP 360** - [PNG](screenshot/PCK-42%20Daftar%20Log%20-%20Tampilkan%20Void%20Pencatat%20-%20HP%20360.png).
- `xx6eD` - **PCK-42 Daftar Log / Tampilkan Void Pencatat / Tablet 768** - [PNG](screenshot/PCK-42%20Daftar%20Log%20-%20Tampilkan%20Void%20Pencatat%20-%20Tablet%20768.png).
- `H8RE2` - **PCK-42 Daftar Log / Tampilkan Void Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/H8RE2.png).

### PCK-43 - Daftar Log / Memuat

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `ckwork`. Kelas: .grp / .note / .btn / .btn.sec.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Daftar Log** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`. Aktif **Daftar Log** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Produksi CK**.
4. Judul **Daftar Log**, penjelasan: Mengambil riwayat produksi.
5. Isian **Dari tanggal** (`date`); contoh **01 Nov 2026**.
6. Isian **Sampai tanggal** (`date`); contoh **30 Nov 2026**.
7. Isian **Cari produk, ID Log, atau catatan** (`search`); contoh **kosong**.
8. Checkbox **Tampilkan Void**, awal tidak dicentang; **Baris per halaman**: 10 / 25 / 50.
9. Placeholder memuat data, ukuran area/filter dipertahankan.

Frame dan PNG:

- `lKFg0` - **PCK-43 Daftar Log / Memuat Pencatat / HP 360** - [PNG](screenshot/PCK-43%20Daftar%20Log%20-%20Memuat%20Pencatat%20-%20HP%20360.png).
- `RcLNd` - **PCK-43 Daftar Log / Memuat Pencatat / Tablet 768** - [PNG](screenshot/PCK-43%20Daftar%20Log%20-%20Memuat%20Pencatat%20-%20Tablet%20768.png).
- `d49thp` - **PCK-43 Daftar Log / Memuat Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/d49thp.png).

### PCK-44 - Daftar Log / Kosong

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `ckwork`. Kelas: .grp / .note / .btn / .btn.sec.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Daftar Log** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`. Aktif **Daftar Log** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Produksi CK**.
4. Judul **Daftar Log**, penjelasan: Tidak ada log sesuai filter.
5. Isian **Dari tanggal** (`date`); contoh **01 Nov 2026**.
6. Isian **Sampai tanggal** (`date`); contoh **30 Nov 2026**.
7. Isian **Cari produk, ID Log, atau catatan** (`search`); contoh **kosong**.
8. Checkbox **Tampilkan Void**, awal tidak dicentang; **Baris per halaman**: 10 / 25 / 50.
9. Pesan info: **Belum ada log pada rentang tanggal atau pencarian ini.**
10. Aksi: **Atur ulang filter** -> `clearHistoryFilters` (secondary).

Frame dan PNG:

- `lfP8l` - **PCK-44 Daftar Log / Kosong Pencatat / HP 360** - [PNG](screenshot/PCK-44%20Daftar%20Log%20-%20Kosong%20Pencatat%20-%20HP%20360.png).
- `r861q8` - **PCK-44 Daftar Log / Kosong Pencatat / Tablet 768** - [PNG](screenshot/PCK-44%20Daftar%20Log%20-%20Kosong%20Pencatat%20-%20Tablet%20768.png).
- `iQ6MC` - **PCK-44 Daftar Log / Kosong Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/iQ6MC.png).

### PCK-45 - Daftar Log / Galat

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `ckwork`. Kelas: .grp / .note / .btn / .btn.sec.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Daftar Log** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`. Aktif **Daftar Log** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Produksi CK**.
4. Judul **Daftar Log**, penjelasan: Riwayat belum dapat dimuat.
5. Isian **Dari tanggal** (`date`); contoh **01 Nov 2026**.
6. Isian **Sampai tanggal** (`date`); contoh **30 Nov 2026**.
7. Isian **Cari produk, ID Log, atau catatan** (`search`); contoh **kosong**.
8. Checkbox **Tampilkan Void**, awal tidak dicentang; **Baris per halaman**: 10 / 25 / 50.
9. Pesan bad: **Daftar log belum termuat. Filter tetap dipertahankan.**
10. Aksi: **Coba lagi** -> `retryHistory` (primary).

Frame dan PNG:

- `Y9NIp6` - **PCK-45 Daftar Log / Galat Pencatat / HP 360** - [PNG](screenshot/PCK-45%20Daftar%20Log%20-%20Galat%20Pencatat%20-%20HP%20360.png).
- `hpI5O` - **PCK-45 Daftar Log / Galat Pencatat / Tablet 768** - [PNG](screenshot/PCK-45%20Daftar%20Log%20-%20Galat%20Pencatat%20-%20Tablet%20768.png).
- `jFksT` - **PCK-45 Daftar Log / Galat Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/jFksT.png).

### PCK-46 - Produk Contoh B / Salinan versi Aktif

TETAP; peran diselaraskan. Peran/akses contoh: Pencatat. Induk: `acuan`. Kelas: .pck-recipe-form / .pck-recipe-bom.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Acuan Produksi › Draf versi 4** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Acuan Produksi** → Tablet `t.acuan` / Laptop `d.acuan`. Aktif **Draf versi 4** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Acuan Produksi**.
4. Judul **Produk Contoh B**, penjelasan: Versi 4 · Draf dari salinan versi Aktif v3.
5. Pesan info: **Draf v4 dibuat dari versi Aktif v3. Ketukan pensil berikutnya membuka Draf yang sama.**
6. Isian **Hasil standar per batch** (`number`); contoh **300**.
7. Isian **Satuan hasil** (`text`, hanya-baca); contoh **g**; pilihan: pcs / g / ml.
8. Teks: Takaran per porsi: 10 g · isi per kemasan: 20 porsi. Hanya baca.
9. Bagian **Bahan dan sub-resep**.
10. Aksi: **Atur bahan** -> `materials` (secondary).
11. Tabel: **Bahan / sub-resep | Takaran | Satuan | Jenis**; takaran bisa diedit.
12. Baris contoh: Bahan Contoh C | 800 | g | Baku.
13. Baris contoh: Kemasan Contoh A | 12 | pcs | Kemasan.
14. Baris contoh: Adonan Contoh A | 400 | g | Sub-resep.
15. Bagian **Susut proses · Bahan Contoh C**.
16. Isian **Bahan ditimbang proses** (`select`, hanya-baca); contoh **Ya**; pilihan: Ya / Tidak.
17. Isian **Berat sebelum proses (g)** (`number`, hanya-baca); contoh **1000**.
18. Isian **Berat sesudah proses (g)** (`number`, hanya-baca); contoh **860**.
19. Teks: Faktor hasil bersih 86% · diukur 16 Nov 2026. Pengukuran ini dilakukan di Acuan, tidak di Log.
20. Isian **Tanggal pengukuran** (`date`, hanya-baca); contoh **2026-11-16**.
21. Pesan info: **Anda dapat menyusun draf. Angka biaya dan aktivasi versi hanya tersedia untuk Owner/Manager.**
22. Aksi: **Simpan Draf** -> `saveRecipe` (primary); **Riwayat versi** -> `history` (secondary).

Frame dan PNG:

- `cRUfd` - **PCK-46 Produk Contoh B / Salinan versi Aktif Pencatat / HP 360** - [PNG](screenshot/PCK-46%20Produk%20Contoh%20B%20-%20Salinan%20versi%20Aktif%20Pencatat%20-%20HP%20360.png).
- `Q5NmP` - **PCK-46 Produk Contoh B / Salinan versi Aktif Pencatat / Tablet 768** - [PNG](screenshot/PCK-46%20Produk%20Contoh%20B%20-%20Salinan%20versi%20Aktif%20Pencatat%20-%20Tablet%20768.png).
- `gBjms` - **PCK-46 Produk Contoh B / Salinan versi Aktif Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/gBjms.png).

### PCK-47 - Produk Contoh A / Log tersimpan, mode ubah

BARU. Peran/akses contoh: Pencatat. Induk: `logs`. Kelas: .pck-log-edit-notice / .pck-document-status.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Log Produksi › Ubah log** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Log Produksi** → Tablet `t.logs` / Laptop `d.logs`. Aktif **Ubah log** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Log Produksi**.
4. Judul **Produk Contoh A**, penjelasan: LP-CONTOH-003 · Tersimpan · mode ubah · resep v1.
5. Pesan info: **Mengubah Log yang sama. ID Log tetap LP-CONTOH-003; perubahan dicatat setelah Simpan perubahan.**
6. Isian **Hasil real (pcs)** (`number`); contoh **230**.
7. Isian **Status produksi** (`select`); contoh **QC**; pilihan: Belum diisi / Olah / Menunggu / Packing / QC / Selesai.
8. Isian **Sesuai resep** (`select`); contoh **Ya**; pilihan: Belum diisi / Ya / Tidak.
9. Isian **QC** (`select`); contoh **Lolos**; pilihan: Belum diisi / Lolos / Tidak Lolos.
10. Isian **Catatan** (`textarea`); contoh **kosong**.
11. Bagian **Hasil perhitungan terakhir**.
12. Nilai berlabel: **Waste terhadap kebiasaan**: 10 pcs · 4,17% - Dalam ambang; **Selisih terhadap standar**: +10 pcs - Hasil lebih banyak dari standar.
13. Teks: Pembanding kebiasaan: 240 pcs · tren 5 batch memenuhi syarat. Hasil standar: 220 pcs.
14. Teks: Perhitungan diperbarui setelah Simpan log. Status boleh mundur.
15. Aksi: **Simpan perubahan** -> `saveLog` (primary).
16. ID tetap dari Log Tersimpan yang dibuka. Tidak ada Simpan Draf pada mode ubah; Simpan perubahan mempertahankan status Tersimpan. Koreksi nyata mengikuti US-2.2.

Frame dan PNG:

- `ocWQJ` - **PCK-47 Produk Contoh A / Log tersimpan, mode ubah Pencatat / HP 360** - [PNG](screenshot/PCK-47%20Produk%20Contoh%20A%20-%20Log%20tersimpan%2C%20mode%20ubah%20Pencatat%20-%20HP%20360.png).
- `hOhqD` - **PCK-47 Produk Contoh A / Log tersimpan, mode ubah Pencatat / Tablet 768** - [PNG](screenshot/PCK-47%20Produk%20Contoh%20A%20-%20Log%20tersimpan%2C%20mode%20ubah%20Pencatat%20-%20Tablet%20768.png).
- `ChLTK` - **PCK-47 Produk Contoh A / Log tersimpan, mode ubah Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/ChLTK.png).

### PCK-48 - Rencana Produksi / Ada Log Draf, masih boleh diubah

BARU. Peran/akses contoh: Pencatat. Induk: `ckwork`. Kelas: .pck-plan-products / .pck-draft-notice / .pck-plan-row.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Rencana Produksi** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`. Aktif **Rencana Produksi** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Produksi CK**.
4. Judul **Rencana Produksi**, penjelasan: Rencana aktif · ada Log Draf · batch, PIC, dan prioritas masih boleh diubah.
5. Pesan info: **Log masih Draf. Rencana boleh diubah sampai Log produk tersebut Tersimpan.**
6. Isian **Tanggal produksi** (`date`); contoh **2026-11-17**.
7. Aksi: **Atur produk** -> `picker` (secondary).
8. Bagian **Produk dipilih**.
9. Isian **Batch Produk Contoh A** (`number`); contoh **2**.
10. Isian **PIC Produk Contoh A** (`select`); contoh **PPIC**; pilihan: Belum diisi / PPIC / Manager CK / Inventory.
11. Isian **Prioritas Produk Contoh A** (`select`); contoh **Normal**; pilihan: Belum diisi / Normal / Urgent.
12. Teks: Produk Contoh A · resep v1 · standar 110 pcs/batch · rencana 220 pcs.
13. Isian **Batch Produk Contoh B** (`number`); contoh **1**.
14. Isian **PIC Produk Contoh B** (`select`); contoh **Manager CK**; pilihan: Belum diisi / PPIC / Manager CK / Inventory.
15. Isian **Prioritas Produk Contoh B** (`select`); contoh **Urgent**; pilihan: Belum diisi / Normal / Urgent.
16. Teks: Produk Contoh B · resep v3 · standar 300 g/batch.
17. Isian **Batch Produk Contoh C** (`number`); contoh **1**.
18. Isian **PIC Produk Contoh C** (`select`); contoh **Manager CK**; pilihan: Belum diisi / PPIC / Manager CK / Inventory.
19. Isian **Prioritas Produk Contoh C** (`select`); contoh **Normal**; pilihan: Belum diisi / Normal / Urgent.
20. Teks: Produk Contoh C · resep v1 · standar 90 pcs/batch.
21. Bagian **Kebutuhan bahan · hanya baca**.
22. Tabel: **Bahan | Siapkan mentah | Perkiraan bersih**; hanya-baca.
23. Baris contoh: Bahan Contoh A | 1.600 g | 1.376 g.
24. Baris contoh: Adonan Contoh | 800 g | 800 g.
25. Baris contoh: Kemasan Contoh A | 24 pcs | 24 pcs.
26. Teks: Faktor susut berasal dari Acuan. Simpan rencana tidak memotong stok.
27. Aksi: **Simpan rencana** -> `savePlan` (primary); **Simpan Draf** -> `draftPlan` (secondary).
28. Kelompok di atas adalah contoh A/B/C; implementasi membentuk kelompok untuk seluruh produk terpilih, bukan tiga kelompok tetap. Saat C baru dicentang di mockup, barisnya kosong dan wajib dilengkapi sebelum Simpan.

Frame dan PNG:

- `j2w1O` - **PCK-48 Rencana Produksi / Ada Log Draf, masih boleh diubah Pencatat / HP 360** - [PNG](screenshot/PCK-48%20Rencana%20Produksi%20-%20Ada%20Log%20Draf%2C%20masih%20boleh%20diubah%20Pencatat%20-%20HP%20360.png).
- `OJYsJ` - **PCK-48 Rencana Produksi / Ada Log Draf, masih boleh diubah Pencatat / Tablet 768** - [PNG](screenshot/PCK-48%20Rencana%20Produksi%20-%20Ada%20Log%20Draf%2C%20masih%20boleh%20diubah%20Pencatat%20-%20Tablet%20768.png).
- `D1FzO` - **PCK-48 Rencana Produksi / Ada Log Draf, masih boleh diubah Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/D1FzO.png).

### PCK-49 - Lanjutan packing / Draf hasil kosong

BARU. Peran/akses contoh: Pencatat. Induk: `logs`. Kelas: .pck-draft-notice.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Log Produksi › Lanjutan packing** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Log Produksi** → Tablet `t.logs` / Laptop `d.logs`. Aktif **Lanjutan packing** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Log Produksi**.
4. Judul **Lanjutan packing**, penjelasan: LP-CONTOH-P01 · Draf lanjutan packing · hari olah 14 Nov 2026. · 2 batch.
5. Pesan warn: **Draf packing belum mengikat. Hasil packing, QC, dan catatan boleh diisi nanti.**
6. Bagian **Packing yang sudah tercatat**.
7. Tabel: **Tanggal | Hasil packing | Status**; hanya-baca.
8. Baris contoh: 15 Nov | 90 pcs | Packing.
9. Baris contoh: 16 Nov | 80 pcs | QC.
10. Teks: Total packing sebelumnya: 170 pcs. Log hari olah tetap tersimpan.
11. Nilai berlabel: **Waste packing kumulatif**: 60 pcs · 26,09% - Sementara · total packing 170 dari hasil olah 230 pcs.
12. Bagian **Packing hari ini**.
13. Isian **Tanggal packing** (`date`); contoh **2026-11-17**.
14. Isian **Hasil packing hari ini (pcs)** (`number`); contoh **kosong**.
15. Isian **Status** (`select`); contoh **Packing**; pilihan: Belum diisi / Olah / Menunggu / Packing / QC / Selesai.
16. Isian **QC** (`select`); contoh **kosong**; pilihan: Belum diisi / Lolos / Tidak Lolos.
17. Isian **Catatan** (`textarea`); contoh **kosong**.
18. Pesan info: **Satu produksi dapat dipacking beberapa kali. Produk berhenti muncul di Lanjutan setelah status terakhir Selesai.**
19. Aksi: **Simpan lanjutan packing** -> `savePacking` (primary); **Simpan Draf** -> `draftPacking` (secondary).

Frame dan PNG:

- `T6pQz` - **PCK-49 Lanjutan packing / Draf hasil kosong Pencatat / HP 360** - [PNG](screenshot/PCK-49%20Lanjutan%20packing%20-%20Draf%20hasil%20kosong%20Pencatat%20-%20HP%20360.png).
- `M4jBHh` - **PCK-49 Lanjutan packing / Draf hasil kosong Pencatat / Tablet 768** - [PNG](screenshot/PCK-49%20Lanjutan%20packing%20-%20Draf%20hasil%20kosong%20Pencatat%20-%20Tablet%20768.png).
- `Xvm0Z` - **PCK-49 Lanjutan packing / Draf hasil kosong Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/Xvm0Z.png).

### PCK-50 - Produk di luar rencana / Draf hasil kosong

BARU. Peran/akses contoh: Pencatat. Induk: `logs`. Kelas: .pck-draft-notice.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Log Produksi › Produk di luar rencana** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Log Produksi** → Tablet `t.logs` / Laptop `d.logs`. Aktif **Produk di luar rencana** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Log Produksi**.
4. Judul **Produk di luar rencana**, penjelasan: LP-CONTOH-U01 · Draf produksi di luar rencana.
5. Pesan warn: **Draf belum mengikat. Produk, tanggal, dan batch wajib; hasil real, QC, dan catatan boleh diisi nanti.**
6. Isian **Tanggal produksi** (`date`); contoh **2026-11-17**.
7. Isian **Produk** (`select`); contoh **Produk Contoh A**; pilihan: Produk Contoh A / Produk Contoh B / Produk Contoh C.
8. Isian **Jumlah batch** (`number`); contoh **1**.
9. Isian **PIC** (`select`); contoh **PPIC**; pilihan: PPIC / Manager CK.
10. Isian **Prioritas** (`select`); contoh **Urgent**; pilihan: Normal / Urgent.
11. Isian **Hasil real (pcs)** (`number`); contoh **kosong**.
12. Isian **Status produksi** (`select`); contoh **Olah**; pilihan: Belum diisi / Olah / Menunggu / Packing / QC / Selesai.
13. Isian **Sesuai resep** (`select`); contoh **kosong**; pilihan: Belum diisi / Ya / Tidak.
14. Isian **QC** (`select`); contoh **kosong**; pilihan: Belum diisi / Lolos / Tidak Lolos.
15. Isian **Catatan** (`textarea`); contoh **kosong**.
16. Aksi: **Simpan produksi di luar rencana** -> `saveUrgent` (primary); **Simpan Draf** -> `draftUrgent` (secondary).

Frame dan PNG:

- `YFIqB` - **PCK-50 Produk di luar rencana / Draf hasil kosong Pencatat / HP 360** - [PNG](screenshot/PCK-50%20Produk%20di%20luar%20rencana%20-%20Draf%20hasil%20kosong%20Pencatat%20-%20HP%20360.png).
- `YhRQU` - **PCK-50 Produk di luar rencana / Draf hasil kosong Pencatat / Tablet 768** - [PNG](screenshot/PCK-50%20Produk%20di%20luar%20rencana%20-%20Draf%20hasil%20kosong%20Pencatat%20-%20Tablet%20768.png).
- `MN4Yv` - **PCK-50 Produk di luar rencana / Draf hasil kosong Pencatat / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/MN4Yv.png).

### PCK-51 - Produk Contoh Baru / Aktif, konversi kosong Owner

BARU. Peran/akses contoh: Owner. Induk: `acuan`. Kelas: .pck-recipe-bom / .pck-detail-field.

1. HP/tablet: header hamburger/logo; desktop: logo di sidebar; tombol collapse/expand 44×44 di kiri breadcrumb pada header konten, diikuti pemisah 1×20. Breadcrumb **Central Kitchen › Produksi › Acuan Produksi › Versi aktif** hanya tablet/laptop.
2. Tautan breadcrumb: **Central Kitchen** → Tablet `t.ck` / Laptop `d.ck`; **Produksi** → Tablet `t.ckwork` / Laptop `d.ckwork`; **Acuan Produksi** → Tablet `t.acuan` / Laptop `d.acuan`. Aktif **Versi aktif** = teks tanpa tautan. HP: breadcrumb/menu … tidak dibuat; tombol Kembali mengikuti kontrak di bawah. Tautan tetap melalui guard izin yang sama, bukan pintu akses tambahan.
3. Kembali: **Kembali ke Acuan Produksi**.
4. Judul **Produk Contoh Baru**, penjelasan: Produk Contoh Baru · versi 1 Aktif · hanya baca.
5. Pesan info: **Versi 1 aktif. Takaran per porsi dan konversi kemasan belum diisi; HPP per porsi, per kemasan, dan margin tampil —.**
6. Pesan info: **Versi Aktif hanya bisa dibaca. Untuk perubahan, buat draf dari salinan.**
7. Nilai berlabel: **Hasil standar per batch**: 120 pcs - Contoh fiktif; **Takaran per porsi**: — - Konversi produk belum diisi; **Isi per kemasan**: — - Konversi produk belum diisi.
8. Bagian **Bahan dan sub-resep**.
9. Tabel: **Bahan / sub-resep | Takaran | Satuan | Jenis**; hanya-baca.
10. Baris contoh: Bahan Contoh A | 800 | g | Baku.
11. Baris contoh: Kemasan Contoh A | 12 | pcs | Kemasan.
12. Baris contoh: Adonan Contoh | 400 | g | Sub-resep.
13. Teks: Bahan Contoh A · faktor hasil bersih 86% · diukur 16 Nov 2026. Pengukuran pada versi ini hanya baca.
14. Bagian **HPP standar · contoh**.
15. Nilai berlabel: **Per batch**: Rp 83.600 - Contoh fiktif; **Per porsi**: — - Konversi produk belum diisi; **Per kemasan**: — - Konversi produk belum diisi.
16. Teks: HPP standar versi ini memakai snapshot harga saat aktivasi; perubahan harga master tidak mengubah versi lama.
17. Aksi: **Buat draf dari salinan** -> `copyRecipe` (primary); **Riwayat versi** -> `history` (secondary).
18. HPP per batch adalah contoh fiktif; takaran per porsi/konversi kosong dan HPP per porsi/per kemasan/margin tetap —. Izin hanya Owner/Manager.

Frame dan PNG:

- `gw0iZ` - **PCK-51 Produk Contoh Baru / Aktif, konversi kosong Owner / HP 360** - [PNG](screenshot/PCK-51%20Produk%20Contoh%20Baru%20-%20Aktif%2C%20konversi%20kosong%20Owner%20-%20HP%20360.png).
- `n9Emin` - **PCK-51 Produk Contoh Baru / Aktif, konversi kosong Owner / Tablet 768** - [PNG](screenshot/PCK-51%20Produk%20Contoh%20Baru%20-%20Aktif%2C%20konversi%20kosong%20Owner%20-%20Tablet%20768.png).
- `a4jBYU` - **PCK-51 Produk Contoh Baru / Aktif, konversi kosong Owner / Laptop 1364** - [PNG](../redesign-ui/screenshot/nav-final/a4jBYU.png).

## Berkas keluaran dan perubahan

- **Tugas breadcrumb terbaru:** 125 frame yang ada diperbarui; tidak membuat frame layar baru. PCK-01-51 masing-masing Tablet 768 dan Laptop 1364 (102), 21 header navigasi sumber area lama, serta AruO0/p5oGV. Semua PNG terdampak telah diekspor. HP tidak diubah. `breadcrumb-contract.json` mencatat label/tujuan CK per nomor frame dan `breadcrumb-frames.json` mencatat seluruh frame yang diubah. Perubahan hanya navigasi; aturan bisnis keputusan 54-63 tidak berubah.
- SSN.pen lewat MCP: PCK-01-46 diselaraskan pada bagian terdampak/peran; **PCK-47-51 baru** (15 frame); indeks alur `atnLI` diperbarui. Tidak menghapus atau membangun ulang frame lama. Komponen tombol/ikon/sidebar dipakai ulang.
- `screenshot/`: 153 PNG native terbaru dan satu peta alur D1. Tidak ada ekspor yang tertunda untuk owner.
- `mockup/SSN-flow-end-to-end.html`: hasil rakitan flow aktif.
- `mockup/flow/pck_state.js`, `pck_live.js`, `shared-final-nav.js`, `side_navigation.js`, `build_e2e.py`, `check_e2e.js`: model simulasi, pengikatan kontrol/transisi, rakitan dan skenario fungsi.
- `mockup/flow/catalog-latest.json`, `native-frame-meta.json`, `graph-latest.json`, `provenance.json`, `screens/`: katalog dan sumber native terbaru. `verification.html`, `verification-results.json`, `link-check-results.json` serta profil Chrome lokal merupakan artefak uji. `write_ui_r62.py` merakit kontrak teks dari katalog dan bukti uji.
- `direktori-mockup.html`: PCK-47-51, catatan keputusan 57-62, akses cepat flow terbaru. `UI.md` ini menggantikan pertanyaan lama dengan keputusan owner dan kontrak revisi.

Berhenti di D1. Review berikutnya oleh PM atau agent qa; implementasi dev dan rilis di luar pekerjaan ini.

## Lampiran breadcrumb area non-CK (navigasi saja)

Daftar ini berasal dari rute yang benar-benar dimuat dan diuji. Tautan mengikuti perangkat yang sama dan guard izin yang sudah ada. Isi halaman non-CK tidak diubah. HP tidak memiliki breadcrumb.

| Rute | Jalur label persis | Tautan induk dan tujuan | Aktif tanpa tautan |
|---|---|---|---|
| `d.home` | Beranda |  | Beranda |
| `d.outlet` | Outlet |  | Outlet |
| `d.gate` | Head Office › Akses Head Office | Head Office → `d.ho` | Akses Head Office |
| `d.ho` | Head Office |  | Head Office |
| `d.roster` | Outlet › Absensi | Outlet → `d.outlet` | Absensi |
| `d.before` | Outlet › Absensi › Ambil selfie | Outlet → `d.outlet`; Absensi → `d.roster` | Ambil selfie |
| `d.ready` | Outlet › Absensi › Periksa absen | Outlet → `d.outlet`; Absensi → `d.roster` | Periksa absen |
| `d.done` | Outlet › Absensi › Absen berhasil | Outlet → `d.outlet`; Absensi → `d.roster` | Absen berhasil |
| `d.hrd` | Head Office › HRD | Head Office → `d.ho` | HRD |
| `d.photos` | Head Office › HRD › Rekap absen | Head Office → `d.ho`; HRD → `d.hrd` | Rekap absen |
| `d.confirm` | Head Office › HRD › Rekap absen › Konfirmasi penolakan | Head Office → `d.ho`; HRD → `d.hrd`; Rekap absen → `d.photos` | Konfirmasi penolakan |
| `d.inventory` | Head Office › Inventory | Head Office → `d.ho` | Inventory |
| `d.employee` | Outlet › Menu lain › Data Karyawan › Pendaftaran karyawan | Outlet → `d.outlet`; Menu lain → `d.other`; Data Karyawan → `d.data` | Pendaftaran karyawan |
| `d.update` | Outlet › Menu lain › Data Karyawan › Pembaruan data | Outlet → `d.outlet`; Menu lain → `d.other`; Data Karyawan → `d.data` | Pembaruan data |
| `d.izin` | Outlet › Pengajuan › Perizinan | Outlet → `d.outlet`; Pengajuan → `d.requests` | Perizinan |
| `d.banding` | Outlet › Pengajuan › Banding Absensi | Outlet → `d.outlet`; Pengajuan → `d.requests` | Banding Absensi |
| `d.kompensasi` | Outlet › Pengajuan › Kompensasi | Outlet → `d.outlet`; Pengajuan → `d.requests` | Kompensasi |
| `d.kerusakan` | Outlet › Menu lain › Lapor Kerusakan | Outlet → `d.outlet`; Menu lain → `d.other` | Lapor Kerusakan |
| `d.data` | Outlet › Menu lain › Data Karyawan | Outlet → `d.outlet`; Menu lain → `d.other` | Data Karyawan |
| `d.freelance` | Outlet › Absensi › Absen Freelance | Outlet → `d.outlet`; Absensi → `d.roster` | Absen Freelance |
| `d.freelanceNew` | Outlet › Absensi › Absen Freelance › Biodata Freelance | Outlet → `d.outlet`; Absensi → `d.roster`; Absen Freelance → `d.freelance` | Biodata Freelance |
| `d.logmenu` | Head Office › Logistik & Maintenance | Head Office → `d.ho` | Logistik & Maintenance |
| `d.checkpoint` | Head Office › Logistik & Maintenance › Checkpoint Logistik | Head Office → `d.ho`; Logistik & Maintenance → `d.logmenu` | Checkpoint Logistik |
| `d.pickup` | Head Office › Logistik & Maintenance › Ambil Barang | Head Office → `d.ho`; Logistik & Maintenance → `d.logmenu` | Ambil Barang |
| `d.proof` | Head Office › Logistik & Maintenance › Ambil Barang › Bukti pengambilan | Head Office → `d.ho`; Logistik & Maintenance → `d.logmenu`; Ambil Barang → `d.pickup` | Bukti pengambilan |
| `d.failed` | Head Office › Logistik & Maintenance › Ambil Barang › Tidak bisa diambil | Head Office → `d.ho`; Logistik & Maintenance → `d.logmenu`; Ambil Barang → `d.pickup` | Tidak bisa diambil |
| `d.maintenance` | Head Office › Logistik & Maintenance › Maintenance | Head Office → `d.ho`; Logistik & Maintenance → `d.logmenu` | Maintenance |
| `d.maintenanceDone` | Head Office › Logistik & Maintenance › Maintenance › Laporan selesai | Head Office → `d.ho`; Logistik & Maintenance → `d.logmenu`; Maintenance → `d.maintenance` | Laporan selesai |
| `d.request` | Head Office › Inventory › Request jemput baru | Head Office → `d.ho`; Inventory → `d.inventory` | Request jemput baru |
| `d.loading` | Outlet › Absensi › Memuat | Outlet → `d.outlet`; Absensi → `d.roster` | Memuat |
| `d.empty` | Outlet › Absensi › Daftar kosong | Outlet → `d.outlet`; Absensi → `d.roster` | Daftar kosong |
| `d.error` | Outlet › Absensi › Gagal memuat | Outlet → `d.outlet`; Absensi → `d.roster` | Gagal memuat |
| `d.offline` | Outlet › Absensi › Tersimpan di perangkat | Outlet → `d.outlet`; Absensi → `d.roster` | Tersimpan di perangkat |
| `d.setup` | Outlet › Absensi › Pasang tablet | Outlet → `d.outlet`; Absensi → `d.roster` | Pasang tablet |
| `d.gps` | Outlet › Absensi › Lokasi tidak tersedia | Outlet → `d.outlet`; Absensi → `d.roster` | Lokasi tidak tersedia |
| `d.early` | Outlet › Absensi › Pulang lebih cepat | Outlet → `d.outlet`; Absensi → `d.roster` | Pulang lebih cepat |
| `d.duplicate` | Outlet › Pengajuan › Kompensasi › Kompensasi ganda | Outlet → `d.outlet`; Pengajuan → `d.requests`; Kompensasi → `d.kompensasi` | Kompensasi ganda |
| `d.nik` | Outlet › Menu lain › Data Karyawan › Pendaftaran karyawan › NIK sudah terdaftar | Outlet → `d.outlet`; Menu lain → `d.other`; Data Karyawan → `d.data`; Pendaftaran karyawan → `d.employee` | NIK sudah terdaftar |
| `d.izinSakit` | Outlet › Pengajuan › Perizinan › Tidak masuk · Sakit | Outlet → `d.outlet`; Pengajuan → `d.requests`; Perizinan → `d.izin` | Tidak masuk · Sakit |
| `d.izinSebagian` | Outlet › Pengajuan › Perizinan › Masuk sebagian | Outlet → `d.outlet`; Pengajuan → `d.requests`; Perizinan → `d.izin` | Masuk sebagian |
| `d.izinTukar` | Outlet › Pengajuan › Perizinan › Tukar jadwal | Outlet → `d.outlet`; Pengajuan → `d.requests`; Perizinan → `d.izin` | Tukar jadwal |
| `d.izinLembur` | Outlet › Pengajuan › Perizinan › Lembur | Outlet → `d.outlet`; Pengajuan → `d.requests`; Perizinan → `d.izin` | Lembur |
| `d.success` | Outlet › Produksi › Log Produksi › Catat hasil produksi › Acuan resep kosong › Berhasil | Outlet → `d.outlet`; Produksi → `d.ckwork`; Log Produksi → `d.logs`; Catat hasil produksi → `d.log`; Acuan resep kosong → `d.ckMissing` | Berhasil |
| `d.requestSuccess` | Head Office › Inventory › Request jemput baru › Request tersimpan | Head Office → `d.ho`; Inventory → `d.inventory`; Request jemput baru → `d.request` | Request tersimpan |
| `t.home` | Beranda |  | Beranda |
| `t.outlet` | Outlet |  | Outlet |
| `t.gate` | Head Office › Akses Head Office | Head Office → `t.ho` | Akses Head Office |
| `t.ho` | Head Office |  | Head Office |
| `t.roster` | Outlet › Absensi | Outlet → `t.outlet` | Absensi |
| `t.before` | Outlet › Absensi › Ambil selfie | Outlet → `t.outlet`; Absensi → `t.roster` | Ambil selfie |
| `t.ready` | Outlet › Absensi › Periksa absen | Outlet → `t.outlet`; Absensi → `t.roster` | Periksa absen |
| `t.done` | Outlet › Absensi › Absen berhasil | Outlet → `t.outlet`; Absensi → `t.roster` | Absen berhasil |
| `t.hrd` | Head Office › HRD | Head Office → `t.ho` | HRD |
| `t.photos` | Head Office › HRD › Rekap absen | Head Office → `t.ho`; HRD → `t.hrd` | Rekap absen |
| `t.confirm` | Head Office › HRD › Rekap absen › Konfirmasi penolakan | Head Office → `t.ho`; HRD → `t.hrd`; Rekap absen → `t.photos` | Konfirmasi penolakan |
| `t.inventory` | Head Office › Inventory | Head Office → `t.ho` | Inventory |
| `t.employee` | Outlet › Menu lain › Data Karyawan › Pendaftaran karyawan | Outlet → `t.outlet`; Menu lain → `t.other`; Data Karyawan → `t.data` | Pendaftaran karyawan |
| `t.update` | Outlet › Menu lain › Data Karyawan › Pembaruan data | Outlet → `t.outlet`; Menu lain → `t.other`; Data Karyawan → `t.data` | Pembaruan data |
| `t.izin` | Outlet › Pengajuan › Perizinan | Outlet → `t.outlet`; Pengajuan → `t.requests` | Perizinan |
| `t.banding` | Outlet › Pengajuan › Banding Absensi | Outlet → `t.outlet`; Pengajuan → `t.requests` | Banding Absensi |
| `t.kompensasi` | Outlet › Pengajuan › Kompensasi | Outlet → `t.outlet`; Pengajuan → `t.requests` | Kompensasi |
| `t.kerusakan` | Outlet › Menu lain › Lapor Kerusakan | Outlet → `t.outlet`; Menu lain → `t.other` | Lapor Kerusakan |
| `t.data` | Outlet › Menu lain › Data Karyawan | Outlet → `t.outlet`; Menu lain → `t.other` | Data Karyawan |
| `t.freelance` | Outlet › Absensi › Absen Freelance | Outlet → `t.outlet`; Absensi → `t.roster` | Absen Freelance |
| `t.freelanceNew` | Outlet › Absensi › Absen Freelance › Biodata Freelance | Outlet → `t.outlet`; Absensi → `t.roster`; Absen Freelance → `t.freelance` | Biodata Freelance |
| `t.logmenu` | Head Office › Logistik & Maintenance | Head Office → `t.ho` | Logistik & Maintenance |
| `t.checkpoint` | Head Office › Logistik & Maintenance › Checkpoint Logistik | Head Office → `t.ho`; Logistik & Maintenance → `t.logmenu` | Checkpoint Logistik |
| `t.pickup` | Head Office › Logistik & Maintenance › Ambil Barang | Head Office → `t.ho`; Logistik & Maintenance → `t.logmenu` | Ambil Barang |
| `t.proof` | Head Office › Logistik & Maintenance › Ambil Barang › Bukti pengambilan | Head Office → `t.ho`; Logistik & Maintenance → `t.logmenu`; Ambil Barang → `t.pickup` | Bukti pengambilan |
| `t.failed` | Head Office › Logistik & Maintenance › Ambil Barang › Tidak bisa diambil | Head Office → `t.ho`; Logistik & Maintenance → `t.logmenu`; Ambil Barang → `t.pickup` | Tidak bisa diambil |
| `t.maintenance` | Head Office › Logistik & Maintenance › Maintenance | Head Office → `t.ho`; Logistik & Maintenance → `t.logmenu` | Maintenance |
| `t.maintenanceDone` | Head Office › Logistik & Maintenance › Maintenance › Laporan selesai | Head Office → `t.ho`; Logistik & Maintenance → `t.logmenu`; Maintenance → `t.maintenance` | Laporan selesai |
| `t.request` | Head Office › Inventory › Request jemput baru | Head Office → `t.ho`; Inventory → `t.inventory` | Request jemput baru |
| `t.loading` | Outlet › Absensi › Memuat | Outlet → `t.outlet`; Absensi → `t.roster` | Memuat |
| `t.empty` | Outlet › Absensi › Daftar kosong | Outlet → `t.outlet`; Absensi → `t.roster` | Daftar kosong |
| `t.error` | Outlet › Absensi › Gagal memuat | Outlet → `t.outlet`; Absensi → `t.roster` | Gagal memuat |
| `t.offline` | Outlet › Absensi › Tersimpan di perangkat | Outlet → `t.outlet`; Absensi → `t.roster` | Tersimpan di perangkat |
| `t.setup` | Outlet › Absensi › Pasang tablet | Outlet → `t.outlet`; Absensi → `t.roster` | Pasang tablet |
| `t.gps` | Outlet › Absensi › Lokasi tidak tersedia | Outlet → `t.outlet`; Absensi → `t.roster` | Lokasi tidak tersedia |
| `t.early` | Outlet › Absensi › Pulang lebih cepat | Outlet → `t.outlet`; Absensi → `t.roster` | Pulang lebih cepat |
| `t.duplicate` | Outlet › Pengajuan › Kompensasi › Kompensasi ganda | Outlet → `t.outlet`; Pengajuan → `t.requests`; Kompensasi → `t.kompensasi` | Kompensasi ganda |
| `t.nik` | Outlet › Menu lain › Data Karyawan › Pendaftaran karyawan › NIK sudah terdaftar | Outlet → `t.outlet`; Menu lain → `t.other`; Data Karyawan → `t.data`; Pendaftaran karyawan → `t.employee` | NIK sudah terdaftar |
| `t.izinSakit` | Outlet › Pengajuan › Perizinan › Tidak masuk · Sakit | Outlet → `t.outlet`; Pengajuan → `t.requests`; Perizinan → `t.izin` | Tidak masuk · Sakit |
| `t.izinSebagian` | Outlet › Pengajuan › Perizinan › Masuk sebagian | Outlet → `t.outlet`; Pengajuan → `t.requests`; Perizinan → `t.izin` | Masuk sebagian |
| `t.izinTukar` | Outlet › Pengajuan › Perizinan › Tukar jadwal | Outlet → `t.outlet`; Pengajuan → `t.requests`; Perizinan → `t.izin` | Tukar jadwal |
| `t.izinLembur` | Outlet › Pengajuan › Perizinan › Lembur | Outlet → `t.outlet`; Pengajuan → `t.requests`; Perizinan → `t.izin` | Lembur |
| `t.success` | Outlet › Produksi › Log Produksi › Catat hasil produksi › Acuan resep kosong › Berhasil | Outlet → `t.outlet`; Produksi → `t.ckwork`; Log Produksi → `t.logs`; Catat hasil produksi → `t.log`; Acuan resep kosong → `t.ckMissing` | Berhasil |
| `t.requestSuccess` | Head Office › Inventory › Request jemput baru › Request tersimpan | Head Office → `t.ho`; Inventory → `t.inventory`; Request jemput baru → `t.request` | Request tersimpan |
| `d.other` | Outlet › Menu lain | Outlet → `d.outlet` | Menu lain |
| `d.requests` | Outlet › Pengajuan | Outlet → `d.outlet` | Pengajuan |
| `d.team` | Central Kitchen › Tim CK | Central Kitchen → `d.ck` | Tim CK |
| `t.other` | Outlet › Menu lain | Outlet → `t.outlet` | Menu lain |
| `t.requests` | Outlet › Pengajuan | Outlet → `t.outlet` | Pengajuan |
| `t.team` | Central Kitchen › Tim CK | Central Kitchen → `t.ck` | Tim CK |

## PNG navigasi pendukung yang diperbarui

Hanya header breadcrumb; ukuran viewport dan isi layar lama dipertahankan.

| Frame | Nama persis | PNG terbaru |
|---|---|---|
| `AruO0` | CONTOH NAV - Daftar Log / Collapse di kanan logo / Desktop 1364 | [PNG](screenshot/breadcrumb-basic/AruO0.png) |
| `p5oGV` | NAV AKTIF - Menu samping terbuka / Tablet 768 | [PNG](screenshot/breadcrumb-basic/p5oGV.png) |
| `wHDGc` | SSN • Konsep beranda / Frappe × shadcn | [PNG](screenshot/breadcrumb-basic/wHDGc.png) |
| `hyrnx` | 02 • Tim Outlet | [PNG](screenshot/breadcrumb-basic/hyrnx.png) |
| `G0jWj` | 04 • Head Office / kode akses | [PNG](screenshot/breadcrumb-basic/G0jWj.png) |
| `sHQYH` | 05 • Head Office / menu pemilik | [PNG](screenshot/breadcrumb-basic/sHQYH.png) |
| `rsAcH` | 06 • Absensi tablet / daftar nama | [PNG](screenshot/breadcrumb-basic/rsAcH.png) |
| `hEryY` | 07 • Absensi tablet / ambil selfie | [PNG](screenshot/breadcrumb-basic/hEryY.png) |
| `vGnJr` | 08 • Absensi tablet / berhasil | [PNG](screenshot/breadcrumb-basic/vGnJr.png) |
| `nMERw` | 13 • Dashboard HRD / data contoh | [PNG](screenshot/breadcrumb-basic/nMERw.png) |
| `m2joj` | 22 • Data Karyawan / pendaftaran lengkap | [PNG](screenshot/breadcrumb-basic/m2joj.png) |
| `G81qt` | 23 • Data Karyawan / pembaruan lengkap | [PNG](screenshot/breadcrumb-basic/G81qt.png) |
| `M8WRhf` | 31 • Inventory / Request Jemput Barang | [PNG](screenshot/breadcrumb-basic/M8WRhf.png) |
| `Y5g6F` | 33 • HRD / Periksa Foto — rancangan B4 | [PNG](screenshot/breadcrumb-basic/Y5g6F.png) |
| `RdNPX` | 34 • Konfirmasi tolak absen / PRD B4b | [PNG](screenshot/breadcrumb-basic/RdNPX.png) |
| `ZuX6R` | T01 • Tablet / Beranda | [PNG](screenshot/breadcrumb-basic/ZuX6R.png) |
| `D7oQ6s` | T02 • Tablet / Menu Tim Outlet | [PNG](screenshot/breadcrumb-basic/D7oQ6s.png) |
| `ubxcI` | FINAL • Desktop Outlet / Menu lain | [PNG](screenshot/breadcrumb-basic/ubxcI.png) |
| `m4QV4F` | FINAL • Tablet Outlet / Menu lain | [PNG](screenshot/breadcrumb-basic/m4QV4F.png) |
| `J6txe` | FINAL • Desktop Outlet / Pengajuan | [PNG](screenshot/breadcrumb-basic/J6txe.png) |
| `dYpow` | FINAL • Tablet Outlet / Pengajuan | [PNG](screenshot/breadcrumb-basic/dYpow.png) |
| `ix9Ov` | FINAL • Desktop CK / Tim Central Kitchen | [PNG](screenshot/breadcrumb-basic/ix9Ov.png) |
| `ANHoG` | FINAL • Tablet CK / Tim Central Kitchen | [PNG](screenshot/breadcrumb-basic/ANHoG.png) |


## Opsi A final — navbar laptop, keputusan owner 17 Nov 2026

Menggantikan catatan posisi tombol di kanan logo pada kontrak terdahulu. **51 laptop PCK-01–51** yang sama diperbarui; ID dan isi tetap. Header: **Perkecil sidebar/Buka sidebar** 44×44, jarak 12, pemisah vertikal 1×20, jarak 12, breadcrumb shadcn Basic yang sama. Baris atas sidebar hanya logo; lebar 264 terbuka/80 diperkecil. Logo ringkas kepala maskot asli, [PNG 28](../redesign-ui/aset/ssn-maskot-28.png) dan [56](../redesign-ui/aset/ssn-maskot-56.png).

Induk breadcrumb tetap tautan menuju route yang sudah tercatat pada tiap layar; aktif tanpa tautan. Jalur panjang satu baris dengan ellipsis/menu induk, tidak dibungkus. Tombol HTML button memakai aria-label **Perkecil sidebar** atau **Buka sidebar**, aria-expanded/aria-controls; Tab, Enter, Space dan fokus terlihat. Semua ikon menu ringkas punya nama aksesibel dan tooltip/flyout berlabel saat hover/fokus/sentuh. HP/tablet, hamburger dan tutup kanan logo di panel tetap.

[Kontrak lengkap/navbar Paket A+B](../redesign-ui/UI.md#16-penerapan-opsi-a-disetujui-owner-17-nov-2026), 68 PNG final (`../redesign-ui/mockup/nav-final/index.html`, **tidak ada di repo**), manifest pemeriksaan (`../redesign-ui/mockup/nav-final/manifest.json`, **tidak ada di repo**). Tautan 51 PNG laptop pada bagian per layar sudah menunjuk ekspor terbaru; PNG breadcrumb/Paket A terdahulu adalah arsip. HTML flow lama tidak diubah dalam tugas ini dan belum memakai posisi tombol Opsi A; gunakan canvas/PNG ini untuk referensi navbar terbaru.

Pemeriksaan struktur isi **153/153 frame CK sama**, label/tujuan breadcrumb 51 laptop tetap; tampilan HP/tablet tetap. Ini pemeriksaan mekanis pembuat, bukan review PM/qa atau uji ulang seluruh aturan bisnis. Pengoperasian keyboard/touch dalam iframe Apps Script **butuh dikonfirmasi dev**. Brief repo utama baris 121 masih menyebut posisi lama; keputusan owner 17 Nov menggantikannya, PM perlu menyelaraskan acuan tertulis. Tidak mengubah berkas repo utama. Paket C belum dimulai.

## Kotak status Produksi CK · keputusan 17 · 21 Nov 2026

Inventaris seluruh 153 frame PCK menemukan 105 kotak pesan lama dengan padding 12 px, radius 7 px dan tanpa garis. Variannya 54 Info, 27 Peringatan, 18 Galat, 6 Sukses. Ada 15 baris pesan netral yang juga mengikuti pola baru, yaitu pemuatan, hasil lebih banyak yang tetap dapat disimpan, serta keadaan bahan dan konversi kosong. Judul, deskripsi pembuka yang tetap berfungsi sebagai konteks, penanda tabel, metrik, dan skeleton tetap di tempatnya.

**A-05 `ITqgt`** dipakai pada 120 pesan dalam 102 frame. Padding 8 px vertikal dan 12 px horizontal, border 1 px, radius `--r`, ikon 20 px, kelompok judul 600 dan isi 400. Pesan lama yang terdiri dari satu kalimat memakai slot isi dengan judul kosong agar teks tunggal tetap terbaca dan urutannya utuh. Aksi halaman tetap pada posisi sebelumnya. Tidak ada aksi pemulihan di dalam 120 pesan lama yang ditargetkan. Varian warna lama dengan pertanyaan di bawah dipertahankan.

| Frame | PCK | Tinggi lama → baru | Selisih |
|---|---|---:|---:|
| `jrUh4` | PCK-13 Rencana Produksi / Terkunci Pencatat / HP 360 | 1136 → 1142 px | +6 px |
| `y9IWcF` | PCK-28 Produk Contoh A / Harga belum lengkap Owner / HP 360 | 1565 → 1593 px | +28 px |
| `gprqP` | PCK-37 Produk Contoh Baru / Draf versi 1 Owner / HP 360 | 1066 → 1106 px | +40 px |
| `cRUfd` | PCK-46 Produk Contoh B / Salinan versi Aktif Pencatat / HP 360 | 1869 → 1879 px | +10 px |

Perbandingan mekanis mencocokkan identitas, tipe, dan teks layer non-target. Susunan elemen mengikuti aliran lama. Bagian di bawah kotak fleksibel mengikuti selisih tinggi kotak. Tinggi kotak berbeda −2 sampai +52 px. Tidak ada perubahan x/y atau lebar di 153 root layar, serta tidak ditemukan benturan antarframe atau dengan panah alur. Sebanyak 51 frame tanpa target tetap. Dua pemotongan posisi tombol **Lanjutkan** sudah ada pada `SXQo8` (PCK-40) dan `H8RE2` (PCK-42), keduanya di luar migrasi pesan.

| Pertanyaan warna | Varian saat ini | Hal yang perlu diputuskan |
|---|---|---|
| PCK-21, PCK-23 | Peringatan | Kode belum diatur dan akses terkunci memblokir masuk; pilih apakah tetap kuning atau dipindah ke galat merah. |
| PCK-13, PCK-14 | Peringatan | Kunci membatasi baris tersimpan, Void mencegah pemakaian catatan lama. Konfirmasi kuning sebagai keadaan sebagian/riwayat atau merah/info untuk keadaan terkunci/akhir. |
| PCK-39 | Galat | Kirim final terblokir, tetapi Simpan Draf tetap tersedia. Konfirmasi merah untuk validasi aksi final, dibanding kuning untuk syarat yang masih memiliki jalan lain. |

Dokumen per frame memuat teks lama, varian, warna, padding, kotak batas, ID komponen pengganti, dan PNG. File aplikasi dan PRD tetap sebagai rujukan untuk implementasi. Review independen PM/QA menunggu.

[Manifest kotak status CK](../redesign-ui/manifest/ck-kotak-status-manifest.json) · [PNG frame CK yang berubah](../redesign-ui/screenshot/ck-kotak-status/) · [PNG seluruh CK](../redesign-ui/screenshot/peta-canvas/CK-seluruh-bagian.png)

### Putaran PM sebelum manual check · 21 Nov 2026

Owner menyelesaikan pertanyaan warna: PCK-21 dan PCK-23 **Galat**, PCK-13 dan PCK-14 **Info**, PCK-39 **Peringatan**. Ketiga ukuran setiap keadaan mengikuti keputusan tersebut, dengan delta tinggi 0 px. Teks, urutan, dan aksi tetap.

Pada PCK-40 `SXQo8` dan PCK-42 `H8RE2`, tombol **Lanjutkan** mengikuti lebar sel aksi yang ada, 86 × 48 px. Padding horizontal 8 px memberi 70 px untuk label. Empat contoh sejenis pada HP/tablet tidak terpotong. Versi PNG terbaru dan daftar ID berada di [manifest Kotak status CK](../redesign-ui/manifest/ck-kotak-status-manifest.json).
