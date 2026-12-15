# DEV P91 — Alur 4

Cabang **codex/p91**. Dasar integrasi terakhir dari origin/main adalah **40285b30**, yang sudah memuat P88 dan P89. Implementasi awal P91 memakai dasar **b6da5ad9**.

| Butir | Commit implementasi | Isi |
|---|---|---|
| 1 | aec2d00e | Owner bisa memilih outlet, melapor kerusakan, mencatat Checkpoint, mengunggah foto privat, dan menangani pengambilan. Riwayat memakai akun Owner sebenarnya. |
| 2 | 69ce1233 | Catat dan Pantau, batas per outlet, GPS otomatis, popup alasan, jadwal berikutnya, antrean lama dan catat di luar jadwal. |
| 3 | 996e0b73 | Jadwal Reguler/Khusus, pasangan outlet dan jam tiba, pindah urutan, validasi baris, dan validasi RPC. |
| 4 | 70708742 | Jadwal di PO, tanpa tugas untuk Draf, satu tugas saat Final, Void membatalkan tugas, Faktur membaca informasi PO, tugas Faktur lama tetap bisa diselesaikan. Catat dan riwayat berpindah ke Checkpoint Logistik. |
| 5 | 5a3badbb | Rincian Maintenance dan Tugas dengan informasi di kiri, tindakan atau hasil di kanan, riwayat di bawah, dan foto kecil yang dapat diperbesar. |
| 6 | a8a0b815 | Komponen status bersama, verifikasi satu laporan per aksi di layar dan server. |
| 7 | f7eab9e5 | Tanggal saja untuk SLA baru, hingga akhir hari WIB. Riwayat dan periode Final lama tidak ditulis ulang. |
| 8 | f41c2817 | Pemilih jam bersama di semua isian jam yang aktif. |
| 9 | 75720cb1 | Ikon Kelola kategori dan hilangkan pemisah vertikal tabel umum. Kelompok Inventori Stok tetap bergaris. |

Pengujian browser tambahan ada di f8b2d198. Penyesuaian skenario Maintenance P90 ada di 91f2cb26. Implementasi awal memakai migrasi 20261221009100–09107.

## Pola yang dipakai

- Atur rute mengambil pola daftar dan dialog dari layar Atur rute yang ada, dengan TabelCK seperti Supplier. PilihJam memakai komponen Popover, Button, dan Input bersama. Panduan diperbarui di design hub.
- Checkpoint memakai Tabs garis bawah dari Atur rute, kartu dan tabel ringkasan bersama seperti Maintenance, serta pola dialog alasan lokasi yang sudah dipakai untuk memeriksa bukti. Daftar Ambil barang tetap memakai TabelCK. Daftar Reguler memakai ruang kolom tujuan yang tersedia agar pasangan outlet dan jam muat di laptop, dengan teks lengkap tetap bisa dibuka di HP.
- Detail Maintenance mengikuti tata letak dua kolom Data Karyawan dan menggunakan BilahAksi yang sudah ada. Kelola kategori mengikuti tombol Pengaturan jadwal.
- Panel rencana PO memakai Switch, pemilih tanggal, dan pilihan tujuan dari panel pengambilan yang lama. Tugas ditulis dari RPC simpan PO dalam transaksi yang sama. Batas unik pada PO membuat tugas tidak ganda. Simpan Faktur tetap memakai transaksi Faktur yang sebelumnya.
- Aturan tanggal dan pengambilan memakai waktu Asia/Jakarta. Lama 72 jam, koreksi, dan rujukan tugas Faktur lama tetap tersedia. GPS saat pengambilan hanya direkam. Pada tugas PO, GPS gagal meminta alasan dan tampil dengan tanda Perlu dicek, sesuai arahan PM. Foto wajib untuk Sudah diambil.

## Penghapusan Berangkat

Keputusan Owner 1 C diterapkan dalam commit tersendiri 9c46d676 lewat migrasi 20261221009107. Checkpoint mencatat Tiba saja. Atur rute memakai jam tiba setiap outlet. Laporan, filter, dan ringkasan hanya menampilkan Tiba. Laporan CheckPoint belum punya fitur ekspor.

Jam Berangkat pada jadwal yang masih tersimpan dan baris Checkpoint lama dipertahankan di database. Antrean Berangkat yang dibuat sebelum migrasi masih bisa dikirim dalam batas 72 jam dan masuk pemeriksaan sesuai aturan offline. Kiriman Berangkat baru ditolak server. Jam tiba tetap melekat pada outlet, termasuk saat urutan kunjungan berbeda.

Bobot KPI 15 menunggu modul KPI. Kode SN-Sistem dan perhitungan KPI tidak diubah.

## Sisa untuk PM

Ambil lagi origin/main setelah P88 dan P89 tergabung, selesaikan bila ada konflik pada komponen bersama dan jalankan ulang QA. Perangkat fisik dan login Google sungguhan belum diuji.

## Tinjauan Locked P91

Migrasi revisi 20261221009108–09113 dipasang setelah 09107. Pelaksanaan QA memakai Supabase lokal C#3 dengan data sintetis.

| Butir tinjauan | Commit | Keputusan implementasi |
|---|---|---|
| 1 | a11946da | Rincian PO dan Faktur memakai hak bukti sumber tugas yang sama dengan foto privat. Peran pembaca dokumen menerima ringkasan, termasuk penanda Perlu dicek. Tautan bukti menuju Pantau untuk Owner/Manager. Faktur terkait menunjuk PO untuk pembaca dokumen lain. |
| 2 | 78cadb79 | Reguler dan semua Tambah rute pada hari yang sama diperiksa dua arah dalam kunci transaksi yang sama. Pesan menunjuk baris outlet atau jam yang bentrok. Domain memakai pasangan jam Khusus, dengan fallback jam terakhir untuk data lama. |
| 3 | 5ffc2c49 | Owner bisa membuka Maintenance dan Tugas maintenance. Pengerjaan mencatat identitas Owner dari sesi, sementara pemeriksaan tetap memakai aturan status dan periode Final. |
| 4 | e3f36a31 | Penyegaran panel detail dipicu setelah simpan dan Void. Kontrol lama segera hilang saat data baru dimuat. |
| 5 | 9765f71b | Keputusan dan atur ulang menyimpan audit beserta waktu server, akun sesi, pilihan atau tanggal awal/akhir. Perubahan dan audit memakai satu transaksi. Keputusan lama menyimpan nilai asalnya tanpa audit rekaan. |
| 6 | cba94bbe | Faktur lama memerlukan foto dan GPS untuk berhasil serta minimal satu bukti dan alasan untuk gagal. Pada PO, GPS gagal meminta alasan dan hasil bertanda Perlu dicek. |
| 7 | ffc6dd61 | Cakupan PO dan Faktur lama memakai tanggal deterministik, lonceng, bukti privat, aturan 72 jam, penjadwalan ulang, dan total. Owner mengirim Tiba melalui layar sampai tersimpan. |
| 8 | 833ff143 | Pagination pada TabelCK mengikuti pola bilah lengket BilahAksi, dengan jarak 16 px dari dasar area yang tersedia. Pada Lapor kerusakan, area tersedia berakhir di atas bilah Simpan. |
| 9 | 75e46a6b | Aksi nama di tabel kartu membuka pilihan atau rincian. Rincian memakai pola dialog Laporan CheckPoint dan hak foto yang sama. Status dalam antrean dilihat sebagai catatan perangkat. |

P88 dan P89 menunggu kabar PM sebelum integrasi. Design hub mencatat aturan pagination dan aksi nama di tabel kartu bersama.

## Tindak lanjut CI 49242503652

- 7a6d25fd menempatkan bilah Maintenance langsung di bawah grid isi dan riwayat, mengikuti pola BilahAksi pada Tugas maintenance. Pemeriksaan bilah pada Penjualan dan Rencana Produksi memilih tombol di kepala halaman, juga saat tabel kosong (700eed02).
- 0eb3b78 memperbarui uji akses berdasarkan nama dan peran P91. Alamat lama Checkpoint mengikuti pengalihan statis Ambil barang menuju Checkpoint Logistik.
- c139eb08 memberi umpan muat yang khusus untuk pengambilan dan menempatkan panel baca Faktur setelah kartu barang saat mengisi Faktur. Pengujian posisi dan pemuatan Faktur tetap memakai asersi P9t yang sama.

Uji tambahan 699401fb menjaga agar pembuat Faktur lama tetap bisa membaca tugas di Draf, dengan konfirmasi tetap dikunci sampai Diterima.

## Tindak lanjut CI 49254411227

`833ff143` membuat pagination lengket di semua pemakai `TabelCK`. Di tabel panjang, CSS dapat menaruh kontrol di atas batas tabel. Pengukuran dasar konten dan posisi baris terakhir menangkap perubahan itu. P91 sekarang menandai lima wadah yang memakai perilaku dari V3. Wadah itu mencakup tujuh daftar P91. Pemakai `TabelCK` lain kembali memakai alur dan kaki tabel yang sama dengan Supplier di main. Kedua perilaku tetap memakai `Pagination` bersama. Hub mencatat cakupannya.

Perbaikan ini juga mengembalikan pengukuran kaki konten pada pembanding Supplier tanpa gulir otomatis. Tes pagination P91 tetap mengukur viewport dan wadah pemotong, termasuk Lapor kerusakan yang berbagi area dengan bilah Simpan.

P88 dan P89 tetap menunggu arahan Orchestrator. Seluruh percobaan memakai jalur C#3.

Tes isian angka Rencana Produksi mengikuti tombol di kepala daftar, sama dengan penjaga bilah P14z. Daftar kosong memiliki tombol kedua di tabel dengan label yang sama. Perubahan ini hanya memperjelas tombol yang diklik penguji.

Perbaikan fokus P51 memindahkan fokus setelah React mengaktifkan kembali kolom yang ditolak server. Penjadwalan lewat frame browser sebelumnya dapat berjalan ketika kolom masih nonaktif. Asersi fokus dan pesan untuk tiap duplikat tetap dipakai.

Pemeriksaan cabang terakhir mencakup typecheck, lint, unit, build dan 51 regresi V3. Sepuluh kegagalan tata letak dari kedua shard WebKit pada CI 49254411227 juga tercakup dalam paket pagination yang sudah lulus.

## Tindak lanjut peninjau kedua

1. **Simpan Reguler.** Migrasi 09114 memperbarui RPC dengan kunci transaksi rute yang sama dan memeriksa Tambah rute mulai hari ini WIB. Bila ada beberapa benturan sejenis, server dan editor menyebut tanggal terdekat. Bagian ini memakai formatter tanggal daftar Atur rute. Migrasi pengganti memungkinkan penerapan pada database yang sudah menjalankan 09109 dan mempertahankan baris Jadwal Khusus yang tersimpan.

2. **Pengambilan PO.** Tes pgTAP memanggil `ck_simpan_po` dengan data PO valid untuk menguji dua penolakan peran dan tiga penolakan data. Tes juga membaca kembali rencana Draf milik pembuat setelah percobaan ditolak.

3. **Nama pada kartu.** Tombol nama Checkpoint mengikuti batas lebar nama teks biasa pada kartu HP. Formulir Catat tiba memakai pola `min-w-0` dari kolom Rute hari ini di sebelahnya agar label pilihan yang panjang tetap muat. Checkpoint memakai aksi nama pada tabel kartu bersama. Hub mencatat aturan pemotongan ini.

4. **Verifikasi Maintenance.** Dialog Sesuai dipakai pada satu laporan dari detail, daftar, atau kartu ringkasan. Teks kini menyebut hasil kerja yang sedang dibuka.

Commit tinjauan kedua berurutan dari butir 1 sampai 4, mulai a903caf8, f0fbe0d1, 450684d3, lalu commit Rapikan teks verifikasi satu laporan Maintenance. Pengujian berat dimulai setelah C#1 menyelesaikan tujuh sampel pengukuran P88. Semua tes memakai jalur C#3.

## Integrasi main P88

Merge biasa dari `origin/main` pada `3bed22e0` ke `codex/p91` pada `0b1c02b7`. Empat konflik diselesaikan sebagai berikut.

- **Daftar Maintenance.** Pakai ruang tabel P88 yang dapat menyusut, penanda pagination Alur 4, dan kolom Pelaksana P91. Kartu yang dibuka mempertahankan ruang daftar seperti Tugas maintenance di P88.
- **Detail Maintenance.** Aksi verifikasi tetap mengirim satu ID dengan revisinya. Alur pemeriksa Owner/Manager dan pelaksana Owner/Logistik tetap mengikuti P91. Hak Owner yang ditambahkan P88 untuk Foto dan Rekap ikut dari main.
- **Design System Hub.** Pertahankan ruang gulir dan lima kontrol P88 serta aturan Alur 4 P91 untuk nama tujuan, pemilih jam, garis tabel, dan status Maintenance.
- **Isian angka.** Pemilih tombol Buat Rencana memakai judul dari kepala daftar di dalam konten utama. Asersi format dan penolakan masukan tetap sama.

Tes pagination P91 mengukur pemilih ukuran dan keempat tombol pada kedua ukuran. Tes P88 tetap menjalankan pengukuran yang sama setelah fixture Ambil barang mengikuti pengalihan lama ke Checkpoint dan label rute mengikuti Jadwal Reguler/Jadwal Khusus.

Supabase dan tes memakai jalur C#3 setelah C#2 selesai mengukur Tutup periode. P89 menunggu masuk main.

## Tindak lanjut rute offline dan nama tujuan

1. Migrasi 09115 memberi prioritas pada jam yang tercantum untuk outlet Tambah rute pada tanggal kunjungan. Jika outlet juga ada di Reguler, satu baris tetap tampil di posisi Reguler dengan jam Khusus. Data lama tanpa jam per outlet tetap memakai jam Reguler atau batas terakhir sesuai isi jadwal. Kalkulator domain mengikuti aturan yang sama. Sinkron memakai tanggal kunjungan WIB dan tetap menandai kiriman offline untuk pemeriksaan. Data Checkpoint yang sudah tersimpan tidak diperbarui oleh migrasi.

2. Checkpoint memakai pola `TeksKetuk` dari sel tabel untuk membuka nama lengkap sambil menjalankan aksi pilih. Tombol memakai batas lebar nama biasa pada HP dan laptop. Ketuk ulang membuka nama tanpa mengosongkan formulir aktif. Tooltip melewatkan ketukan agar baris di bawahnya tetap bisa dipilih. Aksi membuka rincian memakai nama lengkap pada judul dialog. Penggunaan aksi nama di tabel kartu saat ini ada di Checkpoint Logistik. Hub mencatat kedua aksi tersebut.

Perbaikan rute ada di `4098a0a5`. Perbaikan nama ada di commit sesudahnya.


## Integrasi main P89

Merge biasa dari main `40285b30` ke P91 `5c864740`. Penyelesaian konflik mempertahankan tiga gabungan perilaku.

- **Tabel kartu ringkasan.** Tata letak nama, label Aksi, dan ruang Status pada Temuan periode mengikuti P89. Tombol nama Checkpoint tetap memilih tujuan dan membuka nama lengkap, atau membuka rincian beserta bukti. Nama satu baris memakai komponen teks tabel.
- **Freelance Head Office.** Kapitalisasi nama dan popup keputusan P89 tetap dipakai. Form pulang manual tetap memakai `PilihJam` P91.
- **Pengajuan saya.** Nama penerima memakai format dan pilihan P89, sementara jam masuk dan pulang memakai pemilih P91.

Laporan Checkpoint memakai kalender bulan P89 dengan penyaringan P91. Migrasi main tetap identik. Lima belas migrasi P91 dari 09100 hingga 09115 diterapkan setelah 09002, dengan 09104 tetap kosong.

Tes Jadwal P86 mengambil posisi dan tinggi dari satu putaran pengukuran setelah resize. Pengukuran diulang dalam batas lima detik bila kontrol masih dirender atau belum sejajar. Semua ambang posisi dan ukuran dari P89 dipertahankan.

## Tindak lanjut peninjau integrasi P89

**Jam kerja.** Isian toleransi memakai ukuran tinggi yang sama dengan dua pemilih jam dalam dialog ini. Tata letak dua kolom mengikuti grid Jam kerja P89 yang sudah ada. Tes mengukur pasangan input, tinggi keempatnya, pembungkus yang dapat memotong, dan letak kedua tombol jam.

**Pengambilan PO dan Faktur lama.** P38 menguji kembali penjaga tanggal, alamat dan pemuatan rute pada form PO. Tes menahan respons rute untuk memeriksa penolakan simpan dan menahan pemuatan hasil konfirmasi untuk memeriksa status serta hilangnya aksi lama. Tugas Faktur sintetis memakai bentuk sebelum P91, lalu melalui pembatalan rute, Final oleh Inventory, atur ulang, laporan dan konfirmasi. Pemetaan asersi lama ada di QA-P91.

**Freelance.** Dialog pulang manual memberi isian nama persis “Jam pulang (WIB)” dan tombol ikon nama “Pilih jam pulang (wib)”. P51 mengisi input lewat label tersebut pada akun HRD dan Owner.

## Tinjauan mockup sebelum gabung

**CI 49340616174.** P38 memakai fixture jadwal untuk pemilihan tujuan, dengan waktu, titik dan data lain dari respons lokal. Pelaporan offline, sinkronisasi, bukti, dan pemeriksaan tetap memakai RPC lokal.

1. Label terlihat mengikuti pola Lokasi kerusakan. Panel pengambilan memakai Card yang sama dengan Informasi Dokumen dan meratakan input atas.

2. Dialog Atur rute memakai lebar pola Kelola pengguna dan memberikan kolom lebih besar untuk nama outlet.

3. Panel baca pengambilan memakai satu posisi di antara Informasi Dokumen dan tabel barang, mengikuti V3 bagian 13. Status pemuatan di form tetap diumumkan pembaca layar tanpa menggeser kartu barang.

4. Kartu hari kosong memakai Card dasar, ikon CalendarOff warna primary, dan mengambil lebar area Antar ke outlet.

5. Tambah jadwal reguler memakai varian utama TombolAksi.

6. Catat menampilkan status batas melalui Status bersama. Periode memakai kalender rentang yang sama dengan label khusus pada Pantau.

7. Judul pemeriksa menyatukan nomor dan aset. Waktu pengerjaan dipakai kembali pada kartu Hasil pemeriksa dan pelaksana.

8. Pemilih menggeser dua daftar di popup ketika pembukaan selesai. Nilai yang diketik tetap bisa diterapkan.

9. KartuRingkasHariIni tetap memasok gradasi, angka dan bilah progres. Daftar tujuan menerima bentuk bernomor sesuai keputusan Owner, dengan tindakan pilih atau lihat sesuai hak.

10. Tabel bersama tetap dipakai. Khusus sel Jadwal Reguler di HP menampilkan satu pasangan outlet dan jam per baris.

11. Keputusan Owner dan Hub mencatat ketikan langsung, penyorotan pilihan saat membuka popup, dan tombol Terapkan jam.

Uji tambahan P38 memakai jadwal dari respons yang dipakai form untuk memilih tanggal uji. Pantau membaca kembali status Dikecualikan sebelum membuka Koreksi. Bukti Faktur menampilkan peralihan dari panel pengambilan ke tabel barang.

## Tindak lanjut tinjauan 15 Des

**Hari tanpa jadwal.** Bila tidak ada rute tetapi sudah ada catatan Tiba server atau antrean perangkat untuk tanggal itu, Checkpoint menampilkan kartu **Di luar jadwal hari ini** tanpa angka 0 dari 0. Catatan server memakai ikon centang dan teks Dicatat; antrean perangkat memakai ikon WifiOff dan teks Di perangkat. Aksi Catat di luar jadwal hanya tampil di tab Catat bila akun boleh mencatat; Atur rute hanya untuk Owner dan Manager. Hari berjadwal tetap memakai Rute hari ini, termasuk bila ada catatan luar jadwal.

**Jam Checkpoint.** Header menampilkan Jam server ketika online dan Jam perangkat ketika offline. Saat offline waktu diambil dari jam aktual perangkat; saat online tampilan mengikuti selisih jam server. Nilai `waktuHP`, `jam_hp`, dan perhitungan resmi catatan tidak diubah.

**Pemilih panjang.** Tes tujuan Checkpoint kembali mengukur tepi kanan pemilih Outlet tujuan terhadap kartu dan tepi kartu terhadap viewport setelah nama panjang dipilih di HP, selain ukuran baris dan Status.

## Susulan CI 49476046879

Tes data contoh P90 memeriksa satu judul H1 lengkap `nomor · aset` pada Validasi dan Verifikasi Maintenance. Harapan berasal dari fixture P90, misalnya `KR-1201-01-P90 · CONTOH P90 01`. Kedua alur masih menguji laporan tanpa foto, putusan, dan perubahan status. Alur putusan Checkpoint tetap ikut dijalankan.

Pada P55, layar, alur simpan, dan tes kasus ini sama dengan baseline integrasi P89 `40285b30`. Pagination lengket P91 hanya aktif pada wadah bertanda khusus yang tidak dipakai layar P55. Asersi jumlah kiriman membaca daftar permintaan tiruan segera setelah klik. Urutan waktu ini dapat menjelaskan kegagalan sesaat, tetapi penyebab percobaan CI belum terkonfirmasi.


## Tindak lanjut tinjauan 836c4690

**Catatan server dan antrean.** Daftar tujuan Checkpoint menyusun baris server dan baris antrean secara terpisah untuk outlet yang sama. Server ditandai centang dan Dicatat, antrean akun aktif ditandai WifiOff dan Di perangkat. Keduanya tampil pada Catat dan Pantau, baik tanpa jadwal maupun terjadwal. Jumlah tercatat hanya menghitung outlet rute yang memiliki catatan server. Antrean dengan ID yang sama dengan catatan server ditampilkan sekali sebagai catatan server, tidak dihapus. Antrean akun lain tidak dibaca. Rincian lokal hanya membuka antrean akun aktif, sedangkan rincian server tetap mengikuti RPC dan hak peran. Aturan duplikat server tidak berubah.

**Lebar kartu tanpa jadwal.** Tanpa formulir, kartu Di luar jadwal hari ini mengisi satu kolom penuh. Bila formulir Catat tiba terbuka di laptop, kartu dan formulir berdampingan. Aksi Atur rute tetap mengikuti hak Owner dan Manager.

**Fixtures.** Data uji Checkpoint memakai UUID dan GPS sah dengan alasan pada antrean offline. Alur dua pelaku memakai RPC lokal tanpa override rute; hari tanpa rute diuji dengan pengecualian sintetis sementara di C#3 yang dibersihkan sesudah uji.

## Temuan peninjau kedua pada ef040b98 (dikerjakan Claude Sonnet 5.5 menggantikan C#3 Codex, kuota habis)

Satu commit per butir di cabang codex/p91. Migrasi baru 20261221009116 dan 20261221009117 (lanjutan 009115; `origin/main` masih berhenti di 009002).

| Butir | Commit | Perubahan |
|---|---|---|
| A | 8c3db621 | `checkpoint/layar.tsx`: foto, penyebab dan keterangan disimpan bersama outlet pemiliknya (`draf.outlet`); tampil kosong bila outlet pilihan berubah. `BuktiLogistik` diberi `key` outlet dan menaikkan penghitung pilihan saat dilepas, sehingga kompresi foto yang telat selesai dibuang. Isian dikosongkan begitu salinan antrean perangkat tersimpan, sebelum unggah dan RPC, sehingga kegagalan jaringan tidak menempelkan bukti di outlet lain. |
| B | 4fc0fc5a | Giliran kirim (`mengirim.current`) diambil di `simpan()` sebelum GPS dan dialog alasan. Bila sinkron antrean sedang jalan, tombol memberi pesan "Antrean perangkat sedang dikirim. Coba lagi sebentar." dan isian tetap. `kirimLangsung` tidak lagi membuang kiriman diam-diam. Galat simpan lokal tampil di dalam dialog alasan tanpa menutupnya dan tanpa membuang alasan; Batal dan tutup dialog melepas giliran. |
| C | ea54fcdb | `ulangAntrean` mengembalikan `perluSegar` bila ada percobaan kirim yang dijawab server, termasuk penolakan duplikat, bukan hanya bila ada yang terkirim. Kiriman langsung membaca ulang data server juga saat ditolak. |
| D | 1f877281 | Migrasi 009116: `hrd_atur_rute` menambah `tiba_efektif` per Jadwal Khusus Tambah rute dari `hrd.rute_logistik`. `atur-rute/layar.tsx`: `barisRute` memakai `tiba_efektif` bila ada, jadi daftar dan editor menampilkan jam yang berlaku. Memperbarui jadwal lama dengan jam efektif yang sama dengan reguler akan ditolak oleh aturan benturan (outlet atau jam sama dengan Reguler); pesan server menunjukkan yang perlu diubah. |
| E | ca93c9f1 | Migrasi 009117: fungsi `hrd.menit_rute`; `hrd_simpan_rute` menolak jam dengan detik ("Isi jam tiba dalam menit penuh tanpa detik.") dan membandingkan benturan Reguler dan Khusus per menit (HH:MM), sehingga data lama berdetik tidak lolos. Data lama tidak ditulis ulang. |
| F | a1c7c0fb | `ambil-barang/layar.tsx`: aksi Koreksi hanya muncul di tab Pantau (`!catat`). Catat tinggal Sudah diambil, Tidak bisa diambil, dan Lihat. Hak Koreksi tetap Owner dan Manager. |

Pola: tidak ada komponen bersama atau aturan UI yang diubah, jadi design system hub tidak perlu pembaruan. Tata letak tab Catat dan Pantau dan tabel Atur rute memakai komponen yang sudah ada.

Sisa untuk PM: Jadwal Khusus lama yang outletnya juga ada di Reguler akan menolak simpan sampai salah satunya diubah (aturan sejak 009109, bukan perubahan baru). Supabase lokal jalur 3 tidak dihentikan karena dijalankan sebelum sesi ini.
