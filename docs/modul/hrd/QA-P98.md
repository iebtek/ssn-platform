# QA P98 · Tanggal ambil PO

## Tahap 1

| Kriteria | Hasil dan bukti |
| --- | --- |
| Selasa, 22 Des 2026 dengan rute reguler | Lulus. Form menerima tanggal dengan `hari: [2]`. SQL menemukan satu outlet dan validasi menerima tanggal. |
| Jadwal Khusus **Tidak jalan**, **Diganti**, **Tambah rute** | Lulus. Dua jenis pertama memunculkan pesan “Pilih tanggal hari rute Logistik.” di form dan SQL. Rute tambahan dengan outlet diterima. |
| Respons opsi hari kosong | Lulus. Form menolak bila `hari: []` tanpa pengecualian dan menerima bila **Tambah rute**. PostgreSQL membuktikan bentuk respons saat tak ada baris reguler, serta keputusan SQL dengan dan tanpa rute tambahan. |
| Pemetaan Asia/Jakarta | Lulus. Browser memakai Asia/Jakarta dan memilih tanggal persis 22 Des 2026. SQL memetakan tanggal tersebut ke Selasa serta menguji pergantian hari di WIB dari sesi dengan zona lain. |
| Diagnosis dan usulan | [DEV-P98](DEV-P98.md) mencatat skenario, sumber, dan hal yang masih perlu diperiksa Owner. |

### Tes lokal

- [pgTAP P98](../../../supabase/tests/p98_tanggal_ambil.test.sql) **14/14 lulus**. Dijalankan melalui `docker exec -i supabase_db_ssn-ck-jalur-2 psql -Xq -v ON_ERROR_STOP=1 -U postgres < supabase/tests/p98_tanggal_ambil.test.sql`. Setelah tanggal kejadian lewat, tes mempertahankan pemeriksaan rute 22 Des dan memakai Selasa terdekat yang belum lewat untuk pemeriksaan simpan.
- [Regresi PO P38](../../../supabase/tests/p38_pengambilan_faktur.test.sql) **41/41 lulus** di jalur database yang sama, termasuk validasi melalui RPC simpan PO.
- [Playwright P98](../../../tests/p98-tanggal-ambil.spec.ts) **18/18 lulus**, masing-masing enam di Chrome 360, Chrome 1280 dan WebKit 360. Chrome HP dijalankan dengan `SSN_JALUR=2 pnpm test:e2e:cepat tests/p98-tanggal-ambil.spec.ts --timeout=20000`. Percobaan awal WebKit melewati batas 20 detik saat menyiapkan sesi lokal. Pengulangan Chrome laptop dan WebKit dengan batas waktu bawaan lulus 12/12. Playwright memakai form PO dan contoh respons jadwal. Penyimpanan PO diuji melalui regresi SQL.
- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `SSN_JALUR=2 pnpm jalur build` lulus. Tes unit mencatat 12 lulus di web dan basis data, serta 435 lulus dan 2 dilewati di Vitest domain. Proses cakupan domain terpisah mencatat 388 lulus dan 2 dilewati. Lint melaporkan tiga peringatan di berkas referensi yang sudah ada.

### Belum terbukti atau di luar Tahap 1

- Jadwal Khusus, respons form saat kejadian Owner dan penyebab persis di Staging. Seluruh pengujian dilakukan lokal. iPhone fisik dan login Google sungguhan belum diuji.
- Opsi Otomatis/Manual, Tertunda, Terlewat, Jadwalkan ulang, dan bukti pagination daftar ambil menunggu Tahap 2. Tahap 1 menguji layar yang ada, jadi bukti berupa hasil tes tanpa tangkapan layar perubahan.
- Hasil CI cabang diperiksa PM setelah push.

## Tahap 2

| Kriteria | Bukti |
| --- | --- |
| Kalender efektif | pgTAP memeriksa rute reguler 22 Des, pengecualian Tidak jalan/Diganti, tambahan dengan outlet, hari bukan rute, dan jadwal kosong. Playwright menguji pesan di pemilih tanggal serta penolakan Simpan saat opsi di layar sudah usang. |
| Otomatis dan Manual | Playwright menguji kedua pilihan di form serta pengiriman Otomatis tanpa tanggal pilihan. SQL memeriksa Draf belum membuat tugas, Final menghasilkan satu tugas dan JSON PO lama tetap terbaca. |
| Tertunda dan Terlewat | Tes memakai PO sintetis yang tanggal tugasnya dimundurkan. PO Otomatis muncul lagi dengan tanggal efektif dan label asal. PO Manual lama tampil Terlewat. pgTAP membuktikan tugas Tertunda tetap muncul walau rute berikutnya belum tersedia dan PO Void tidak bergeser. |
| Jadwalkan ulang dan akses | Playwright membuka PO dari Checkpoint, memilih Otomatis, dan melihat satu pesan berhasil. pgTAP membuktikan RPC menolak Purchasing lain, daftar menyembunyikan aksi bagi Logistik, penolakan pada PO Manual tetap Tidak terambil dengan pilihan tanggal Manual, dan bukti lama hanya bisa dibaca peran terkait. |
| Keputusan Owner B | Dua penolakan pada PO Otomatis memindahkan tugas yang sama dua kali. Rincian PO dan Checkpoint menunjukkan kedua tanggal percobaan serta peran penolak. SQL menguji penolakan dari dialog lama, kondisi rute kosong, pemulihan rute, Terima, dan hak bukti. |
| Tabel bersama dan pagination | Data 25 baris menyembunyikan pagination. Data 26 dan 117 masing-masing punya 2 dan 5 halaman. Tes membuka halaman terakhir dan memeriksa sisa 1 dan 17 baris. Saat pagination tampil, ukurannya tetap di dalam layar dengan jarak bawah minimal 16 px. Pada 360 px, label Tertunda diperiksa terhadap dua ikon aksi agar tidak tertutup. |

### Bukti visual terang

| Bukti | HP 360 | Laptop 1280 × 720 |
| --- | --- | --- |
| PO Manual | [HP](qa-screenshot/p98/po-manual-360.png) | [Laptop](qa-screenshot/p98/po-manual-1280.png) |
| PO Otomatis | [HP](qa-screenshot/p98/po-otomatis-360.png) | [Laptop](qa-screenshot/p98/po-otomatis-1280.png) |
| Tertunda dan Terlewat di Catat | [HP](qa-screenshot/p98/ambil-status-360.png) | [Laptop](qa-screenshot/p98/ambil-status-1280.png) |
| Dua percobaan di rincian PO | [HP](qa-screenshot/p98/po-riwayat-ditolak-360.png) | [Laptop](qa-screenshot/p98/po-riwayat-ditolak-1280.png) |
| Dua percobaan di rincian Checkpoint | [HP](qa-screenshot/p98/checkpoint-riwayat-ditolak-360.png) | [Laptop](qa-screenshot/p98/checkpoint-riwayat-ditolak-1280.png) |
| Jadwalkan ulang | [HP](qa-screenshot/p98/po-jadwalkan-ulang-360.png) | [Laptop](qa-screenshot/p98/po-jadwalkan-ulang-1280.png) |
| 25 tugas | [HP](qa-screenshot/p98/ambil-pagination-25-360.png) | [Laptop](qa-screenshot/p98/ambil-pagination-25-1280.png) |
| 26 tugas | [HP](qa-screenshot/p98/ambil-pagination-26-360.png) | [Laptop](qa-screenshot/p98/ambil-pagination-26-1280.png) |
| 117 tugas | [HP](qa-screenshot/p98/ambil-pagination-117-360.png) | [Laptop](qa-screenshot/p98/ambil-pagination-117-1280.png) |

### Hasil SQL sebelum dan sesudah

| Tes | Sebelum migrasi terkait | Sesudah |
| --- | --- | --- |
| [Rute efektif P98](../../../supabase/tests/p98_rute_efektif.test.sql) | 8 gagal dari 10 | 10/10 lulus |
| Tahap 2 awal · [Jadwal PO P98](../../../supabase/tests/p98_jadwal_po.test.sql) | 17 gagal dari 23 pemeriksaan awal | 31/31 lulus, termasuk 8 pemeriksaan lanjutan |
| [Keputusan B](../../../supabase/tests/p98_jadwal_po.test.sql), pengganti skenario A | 10 gagal sebelum tes berhenti: tugas versi A tidak bisa menerima percobaan kedua | 50/50 lulus |
| [Diagnosis tanggal P98](../../../supabase/tests/p98_tanggal_ambil.test.sql), P38 PO/Faktur dan Ambil barang, P91 bukti dan riwayat | Pemeriksaan regresi | 129/129 lulus |

Satu regresi awal menangkap batasan mode yang sempat menolak baris Faktur tanpa PO. Pemeriksaan kemudian memastikan baris lama tanpa mode sah. Fixture P38 Ambil barang dijalankan ulang dengan pengecualian tanggal lama pada jalur lokal diabaikan dalam transaksi yang dibatalkan. Regresi itu menguji status dan pelaporan Faktur lama seperti biasa.

Total putaran keputusan B **193 pemeriksaan SQL lulus**. Empat pemeriksaan lokal tambahan memutar ulang bagian migrasi B dalam transaksi dengan satu PO Otomatis yang ditolak pada versi A. Percobaan masuk antrean lagi dan keputusan, waktu, akun penolak, serta laporan lama tetap tersedia.

### Tes aplikasi

- Putaran keputusan B mencatat **48/48 lulus**, 16 per proyek Chrome 360, Chrome 1280, dan WebKit 360. Berkas yang diuji adalah P98 tanggal, P98 jadwal PO, P38 pengambilan, dan P91 panel. Pengukuran pagination 25, 26, dan 117 dijalankan ulang pada ketiga proyek. Empat tangkapan baru memperlihatkan kedua percobaan di rincian.
- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus. Lint masih mencatat tiga peringatan di dokumen referensi lama.

### Belum terbukti

- CI dan peninjau kedua untuk commit keputusan B menunggu setelah push. iPhone fisik dan login Google sungguhan belum diuji.
- Penyebab persis kejadian Owner 22 Des 2026 perlu konfirmasi dari Atur rute. Seluruh pengujian di atas memakai Supabase lokal jalur 2, data dan akun sintetis.

### Uji ulang CI 49649571839

- Pada percobaan pertama di Chrome 360 Ubuntu, label **Tertunda dari** masuk 3 px ke kolom Aksi. Ketiga skenario 25, 26, dan 117 baris mengulang hasil yang sama saat retry. [Log CI](https://github.com/iebtek/ssn-platform/actions/runs/49649571839/attempts/1)
- Setelah jarak dalam label dipadatkan, semua 6 pengukuran HP pada Chrome dan WebKit lokal memberi jarak **10,9 px** ke kolom Aksi. Batas minimum tes **4 px**. Label dan dua ikon aksi tetap tampil pada satu baris. Bukti visual 25, 26, dan 117 tugas pada tabel di atas sudah diperbarui untuk HP 360 dan laptop 1280 × 720.
- Empat berkas Playwright terkait P98 lulus **48/48** pada Chrome HP, Chrome laptop, dan WebKit HP. Pengujian keadaan kosong serta pagination Ambil barang dan Riwayat ambil barang dari P99 lulus **6/6** pada tiga profil. Typecheck, lint, unit, dan build lulus. Hasil CI perbaikan masih menunggu pemantau.

### Hasil tinjauan kedua

| Butir | Sebelum | Setelah |
| --- | --- | --- |
| Tanggal percobaan di luar hari rute | Dua pemeriksaan pgTAP gagal. Riwayat mengambil tanggal rute masa depan dan jadwal pulih pada +14 hari. | Riwayat memakai tanggal laporan WIB. Rute +7 dipakai karena percobaan sudah terjadi sebelum tanggal itu. |
| Laporan Tertunda pada hari non-rute | Tes Chrome HP gagal karena tombol Sudah diambil tidak tersedia. | Tombol tersedia. Simpan perlu centang konfirmasi, lalu permintaan membawa nilai konfirmasi. |
| Jadwal ulang setelah Koreksi | Lima pemeriksaan pgTAP gagal pada izin, pilihan Manual, pembukaan tugas, dan riwayat. | Owner dan Purchasing pembuat mendapat aksi Manual. Manager tetap bisa mengoreksi. Audit menyimpan identitas akun koreksi di server. |
| Lebar kolom Nomor | Pengukuran pada ketiga ukuran data menemukan maksimum 48 px. | Maksimum kembali ke 80 px saat ukuran akar 16 px. Label ringkas HP bisa diketuk untuk melihat tanggal lengkap. |
| Owner dan tiga aksi | Skenario tiga aksi belum tercakup oleh bukti P98. | Menu di Catat dan Pantau menampilkan tiga pilihan. Label Terlewat berjarak minimal 4 px dari kolom Aksi. [HP 360](qa-screenshot/p98/ambil-manual-tiga-aksi-360.png) · [Laptop 1280 × 720](qa-screenshot/p98/ambil-manual-tiga-aksi-1280.png) |

Sebanyak **199 pemeriksaan pgTAP** terkait lulus pada Supabase lokal. Termasuk **60** pemeriksaan jadwal PO serta regresi kalender, Faktur lama, bukti dan riwayat P91. Pengujian P38 Ambil barang mengisolasi pengecualian rute bawaan jalur lokal di dalam transaksi yang dibatalkan.

Playwright **60/60 lulus** pada Chrome 360, Chrome 1280, dan WebKit 360. Angka itu mencakup 54 pengujian P98/P91 dan enam regresi Checkpoint P99. Jarak label Tertunda ke kolom Aksi terukur **23,4 px** pada Chrome dan WebKit HP untuk 25, 26, dan 117 tugas. Typecheck, lint, tes unit, dan build lulus. Tiga peringatan lint lama masih tercatat. Hasil CI setelah tinjauan belum diketahui.

### Keputusan Owner · PO tetap tersedia

- pgTAP [ketersediaan PO dan batas rute](../../../supabase/tests/p98_po_tetap_tersedia.test.sql) gagal 8 dari 16 pemeriksaan memakai fungsi lama dan lulus 16/16 sesudah migrasi. Cakupan meliputi batas terakhir Jadwal Khusus, Terima, Koreksi, Void, tugas lampau, konfirmasi di luar jadwal, serta bukti laporan sebelumnya.
- Playwright sebelum perubahan menemukan PO Menunggu dengan jadwal mendatang hilang dari Catat. Sesudah perubahan, tes mencakup delapan status PO aktif, akses aksi dan bukti, serta PO Terambil dan Void yang masuk riwayat. Tangkapan [HP 360](qa-screenshot/p98/ambil-po-aktif-360.png) dan [laptop 1280 × 720](qa-screenshot/p98/ambil-po-aktif-1280.png).

### Keputusan Owner · Laporan PO tanpa keputusan selama 72 jam

- [pgTAP batas 72 jam](../../../supabase/tests/p98_ambil_lewat_72_jam.test.sql) gagal 13 dari 18 pemeriksaan sebelum migrasi, lalu lulus 18/18. Cakupan meliputi satu mikrodetik sebelum tenggat, tepat 72 jam, Manual dan Otomatis, Jadwal Khusus Tidak jalan, rute kosong, konfirmasi terlambat, laporan baru, dan bukti lama.
- Playwright Chrome 360 sebelum migrasi gagal menemukan label Tertunda. Setelah migrasi, Chrome 360, Chrome 1280 dan WebKit 360 lulus 3/3. Skenario memakai RPC lokal, melihat rute baru dan alasan 72 jam di Checkpoint, lalu membuka kedua percobaan setelah laporan baru. [HP 360](qa-screenshot/p98/ambil-riwayat-72-jam-360.png) dan [laptop 1280 × 720](qa-screenshot/p98/ambil-riwayat-72-jam-1280.png).

### Pemeriksaan akhir lokal

- pgTAP **233/233 lulus** untuk P98 serta regresi P38 dan P91. P38 Ambil barang mengisolasi pengecualian rute bawaan lokal dalam transaksi yang dibatalkan.
- Typecheck, lint, tes unit, dan build lulus. Lint mencatat tiga peringatan yang sudah ada. Hasil CI putaran sebelumnya pada `ecfb2b16` hijau. [CI sebelumnya](https://github.com/iebtek/ssn-platform/actions/runs/49657933052)
- Playwright **60/60 lulus** untuk P98, P38 dan panel P91 di Chrome 360, Chrome 1280, dan WebKit 360. Pengukuran pagination 25, 26, dan 117 serta menu tiga aksi pada HP lulus di ketiga profil. Tes cepat P98 lulus **16/16**.
- Regresi Checkpoint P99 dan keseragaman daftar lulus **8/8**. Satu pemeriksaan keseragaman dilewati di WebKit sesuai konfigurasi tes. CI untuk dua commit keputusan Owner, iPhone fisik, login Google sungguhan, dan kondisi persis Jadwal Khusus 22 Des di Staging belum terverifikasi.

### Tindak lanjut CI 49668134251

- Chrome 360 dan 1280 gagal saat tes P91 menemukan dua label **Perlu dicek** pada halaman Checkpoint. Dengan satu PO lampau sintetis di tabel Ambil barang, Chrome 360 lokal mereproduksi kegagalan yang sama sebelum perbaikan. Setelah pemeriksaan dibatasi ke form **Catat di luar jadwal**, tes memverifikasi label tetap ada di tabel dan di form, lalu melanjutkan pemeriksaan alasan GPS.
- Tes cepat P91 lulus **5/5**. Skenario yang diperbaiki dan dua regresi P98 lulus **9/9** di Chrome 360, Chrome 1280, dan WebKit 360. Typecheck, lint, unit, dan build lulus setelah menyusul perubahan P97 dari main. Lint mencatat tiga peringatan lama. CI baru ditangani pemantau setelah push.

### Tindak lanjut CI 49673908303 dan urutan migrasi

- Merge `origin/main` membawa perbaikan fixture tes P99 untuk Payslip saya dan Laporan outlet ini. [Commit 23c83260](https://github.com/iebtek/ssn-platform/commit/23c83260)
- Basis data lokal baru menerapkan `20261221010300` dari P103, lalu ketujuh migrasi P98 `20261221010400`–`20261221010406` secara berurutan. Isi ketujuh berkas SQL identik dan semua **118/118** pemeriksaan pgTAP P98 lulus. Pencarian rujukan lama di tes SQL dan catatan P98 bersih.
- Typecheck, lint, unit, dan build lulus. Lint mencatat tiga peringatan lama.
- Playwright **96/96 lulus**, masing-masing 32 di Chrome 360, Chrome 1280, dan WebKit 360. Cakupan meliputi P98, alur pengambilan P38/P91, dan seluruh `p99-tabel-kosong`. Kedua skenario yang gagal di CI sebelumnya lulus di WebKit. CI untuk commit baru menunggu pemantau.

### Performa RPC daftar ambil

Pengukuran memakai Supabase lokal jalur 2 dan profil Owner sintetis yang sudah ada. Tiap ukuran memuat tepat 500 atau 2.000 PO sintetis, masing-masing dengan lima baris barang. Data tersebar pada 29 tanggal, memakai Manual dan Otomatis, dan seperempat laporan sudah lewat 72 jam. Kalender uji berisi dua rute reguler dan satu Tambah rute. Fixture dibuat dalam transaksi yang dibatalkan. Waktu diukur oleh `psql` selama lima panggilan `hrd_daftar_ambil` per ukuran dan mencakup pembentukan respons JSON.

| Jumlah PO | Sebelum, median (rentang) | Sesudah, median (rentang) |
| --- | --- | --- |
| 500 | 6,18 detik (5,33–6,41 detik) | 59 ms (58–80 ms) |
| 2.000 | 29,14 detik (22,07–49,24 detik) | 229 ms (215–238 ms) |

Migrasi menghitung rute efektif sekali per tanggal tugas, rute lanjutan sekali per tanggal awal pencarian, dan jadwal laporan lewat 72 jam sekali per panggilan. Aturan status dan izin digunakan bersama oleh daftar dan rincian. Semua 237 pemeriksaan pgTAP P98, P38, dan P91 lulus, termasuk pemeriksaan baru untuk Koreksi pada laporan yang lewat 72 jam. Patokan waktu ini mencakup RPC lokal. Waktu jaringan dan rendering tabel pada 2.000 baris belum diukur. [Migrasi performa](../../../supabase/migrations/20261221010407_hrd_hitung_rute_daftar_ambil_sekali.sql)

### Header Dokumen

Kolom pertama berjudul **Dokumen** pada Ambil barang (Catat) dan Riwayat ambil barang (Pantau). Tes tiga aksi memeriksa urutan Dokumen lalu Status dan jarak label Terlewat ke kolom Aksi. Skenario pagination 25, 26, dan 117 tugas juga menguji popover tanggal asal di HP dan jarak Status ke Aksi. Bukti terbaru [HP 360](qa-screenshot/p98/ambil-pagination-25-360.png) dan [laptop 1280 × 720](qa-screenshot/p98/ambil-pagination-25-1280.png).

Playwright P98/P99 lulus 69/69 setelah merge P101 di Chrome 360, Chrome 1280, dan WebKit 360. Typecheck, lint, unit, dan build lulus. Lint mencatat tiga peringatan lama.

### Bukti pagination Catat dan Pantau · P98 / #414

Tes [p98-pagination-bukti.spec.ts](../../../tests/p98-pagination-bukti.spec.ts) memakai sesi peramban sintetis dan mencegat semua permintaan Supabase. Matriks mencakup Catat dan Pantau, Owner dan Logistik, serta 25, 26, dan 117 PO pada Chrome 1280 × 720, Chrome 360 × 720, dan WebKit 360 × 720.

| PO sintetis | Ukuran 25 | Setelah memilih 50 | Halaman terakhir |
| --- | --- | --- | --- |
| 25 | 25 baris, tanpa pagination | Pemilih tidak tampil | 25 baris, berakhir di PO-UJI-000025 |
| 26 | 25 baris, 1 dari 2 | 26 baris, 1 dari 1 | 1 baris pada ukuran 25. Ukuran 50 memuat 26 baris. Keduanya berakhir di PO-UJI-000026 |
| 117 | 25 baris, 1 dari 5 | 50 baris, 1 dari 3 | 17 baris pada kedua ukuran, berakhir di PO-UJI-000117 |

- Pada 26 dan 117 PO, pemilih dan empat tombol utuh terhadap viewport dan semua wadah pemotong sejak layar dibuka, dengan posisi gulir masih nol. Kontrol tetap utuh setelah gulir mentok, saat pemilih dibuka, setelah ukuran berubah, dan di halaman terakhir. Keempat opsi ukuran terlihat. Jarak bawah pagination **16 px** di semua tahap. Pemeriksaan titik tengah membuktikan tombol aktif dapat dijangkau.
- Tes menggulir tabel dan wadah halaman secara eksplisit sampai mentok, tanpa `scrollIntoViewIfNeeded`. Baris terakhir terlihat di kedua tab dan tetap berada di atas pagination. Pada 25 PO, baris terakhir terlihat tetapi bingkai tabel berakhir tepat di dasar wadah yang terlihat (**0 px**). Ini juga terjadi pada build pembanding sebelum P98, `40710375`, untuk Catat dan Pantau milik Owner pada Chrome 360 dan 1280. Dengan 117 PO, pembanding punya jarak pagination 16 px dan baris terakhir tetap terjangkau.
- Bukti lokal [tangkapan kedua tab dan kedua peran](qa-screenshot/p98/pagination-414/) · [jumlah baris dan batas wadah](qa-screenshot/p98/pagination-414/ukuran.csv) · [koordinat tiap kontrol](qa-screenshot/p98/pagination-414/kontrol.csv). Contoh [Catat Logistik, baris ke-50 di HP](qa-screenshot/p98/pagination-414/pagination-catat-logistik-117-chromium-360-ukuran-50-mentok.png) dan [Pantau Owner, pemilih terbuka di HP](qa-screenshot/p98/pagination-414/pagination-pantau-owner-117-chromium-360-pemilih-terbuka.png). Reproduksi 25 baris [Catat pembanding](qa-screenshot/p98/pagination-414/banding-40710375-pagination-catat-owner-25-chromium-360-mentok.png) dan [Pantau pembanding](qa-screenshot/p98/pagination-414/banding-40710375-pagination-pantau-owner-25-chromium-1280-mentok.png).

Playwright lulus **36/36** pada matriks utama dan **8/8** pada pembanding. Typecheck, lint, tes unit, dan build lulus. Lint mencatat tiga peringatan lama. Pemeriksaan ini memakai fixture peramban dan mencakup posisi serta interaksi pagination.
