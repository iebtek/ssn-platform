# QA P49 · Jadwal Outlet dan Central Kitchen

## Hasil pada Supabase lokal jalur 1

| Kriteria | Hasil dan bukti |
|---|---|
| Versi efektif pada tanggal yang dipilih | Lulus. SQL memeriksa tanggal mundur, alasan kosong, pola belum lengkap, versi mendatang, dan tanggal berlakunya. Versi sisipan hanya berlaku sampai tanggal versi mendatang (133). Pembaca per orang, Outlet dan tanggal mengembalikan null bila belum ada jadwal. |
| Riwayat absen lintas Outlet | Lulus. Tanpa kejadian, Masuk di salah satu Outlet diakui. Bila kejadian tercatat di Outlet yang polanya Libur, Riwayat memakai Libur dan menandai perlu diperiksa. Kasus pulang saja, seluruh penugasan Libur, dan jadwal belum tersedia juga diuji (134). |
| Roster versi yang akan berlaku | Lulus. Tes membuka tanggal mendatang, membatalkan lalu menerima konfirmasi Buang perubahan, dan memastikan simpan mengirim anggota serta revisi dari versi pada tanggal tersebut. |
| Status aktif pada tanggal berlaku | Lulus. SQL membandingkan daftar calon, data pengelola, dan snapshot saat simpan di sekitar tanggal tercatat dan tanggal keluar. Browser memastikan anggota yang sudah keluar tidak ikut Terjadwal. |
| Dua versi dalam satu pekan | Lulus. Browser memilih draf Rabu sebelum versi Jumat. Rabu–Kamis memakai tanggal mulai draf. Jumat–Selasa berada pada atau setelah tanggal versi berikutnya dan dikecualikan. Hanya Rabu–Kamis masuk statistik. Beralih ke versi Jumat menampilkan roster dan hitungan versi itu. |
| Jadwal mulai Sabtu atau Minggu | Lulus. Browser menguji hari ini sekaligus Berlaku mulai pada Sabtu dan Minggu. Ketujuh hari memiliki angka, ideal mingguan muncul, peringatan Kurang orang mencakup hari yang tepat, dan Terjadwal CK tetap berupa angka. |
| Omzet atau aturan gagal dimuat | Lulus. Saat acuan Januari gagal, hari Desember tetap dihitung dan hari Januari diberi status Omzet belum tersedia. Saat aturan gagal, kebutuhan ditandai Aturan belum tersedia. Peringatan lintas Outlet tetap terlihat pada kedua skenario. |
| Posisi matriks saat pemeriksaan lintas Outlet | Lulus. Tes Chromium dan WebKit menahan respons saat Outlet dan tanggal diganti. Posisi matriks berubah paling banyak 1 px ketika respons tiba. Tampilan awal bergeser 60 px di Chromium 360. |
| Konflik gagal dimuat | Lulus. Pesan Pemeriksaan lintas Outlet belum tersedia muncul sementara Analisa tetap tampil. Coba lagi menghapus pesan setelah pemeriksaan berhasil. |
| Pekan lintas bulan | Lulus. Browser memakai omzet November untuk hari Desember, omzet Desember untuk hari Januari, dan pengali tanggal merah untuk 1 Januari. |
| Rentang peringatan lintas Outlet | Lulus. SQL memeriksa tanggal sebelum versi berikutnya dan mengecualikan tanggal mulai versi tersebut. Tes juga mencakup roster kosong dan versi tanpa tanggal akhir. Browser menambahkan anggota pertama lalu membuka pesan konflik. |
| Pratinjau pola | Lulus. Pratinjau memakai tabel bersama. Tes memilih ukuran pola, memeriksa pagination tersembunyi, dan menggulir tabel di 360 px sambil mengukur kolom Jabatan tetap di tempat. |
| Revisi tanggal sama dan riwayat lama | Lulus. SQL membuktikan revisi baru efektif, audit perubahan dan pengeluaran anggota tercatat, serta snapshot lama tetap utuh. Browser membuka riwayat dua versi dan snapshot lewat ikon mata. |
| Simpan tetap berjalan saat ada peringatan | Lulus. SQL menyimpan tujuh hari Masuk. Browser menyimpan pola yang menimbulkan peringatan lintas Outlet dengan tanggal dan alasan. |
| Tambah lintas Outlet | Lulus untuk cari, konfirmasi, tambah ke draf, dan peringatan. SQL membuktikan Outlet asal tidak berubah dan peringatan dapat membaca versi Outlet lain yang mulai lebih dari sepekan kemudian. Di browser, anggota baru Outlet biasa langsung menampilkan Libur pada ketujuh hari (135). |
| Akses per peran | Lulus untuk anon, Inventory, Crew, Owner, dan HRD. SQL juga membuktikan Manager bisa membaca, memilih calon, dan menyimpan. Riwayat mencatat peran penyimpan Manager (136). |
| Crew hanya melihat jadwal Outlet sendiri | Lulus. SQL menolak Outlet lain, simpan, riwayat, dan baca tabel langsung. SQL juga memastikan anggota yang kemudian Tidak tampil atau telah lewat tanggal keluar tidak terlihat oleh Crew, sementara anggota pada hari terakhir masih terlihat. Browser memakai login Crew lokal dan membuka Jadwal dari Absensi. |
| CK dan Analisa | Lulus. Browser memeriksa pola CK Sen–Sab, Batal mengembalikan Minggu menjadi Libur, CK tanpa Analisa/Butuh, kebutuhan tanggal merah dari acuan P50, pembaruan Terjadwal saat draf berubah, dan pesan Belum ada data omzet. |
| UI HP dan laptop | Lulus untuk layar yang diuji. Nama tetap terlihat ketika tabel utama, Analisa, dan tabel Crew digeser di 360 px. Browser memeriksa pagination tersembunyi untuk riwayat dan roster pendek, cari di atas tab, satu pesan sukses saat simpan, dan isi dialog Tambah orang tetap di dalam lebar dialog. |

## Rangkaian tes

- `pnpm typecheck` lulus untuk empat paket. `pnpm lint` lulus dengan dua peringatan lama di skrip mockup. `pnpm test` lulus untuk tiga paket. Vitest domain melaporkan 376 lulus dan 2 dilewati, termasuk 7 tes P49 yang lulus.
- `SSN_JALUR=1 pnpm jalur build -- --webpack` lulus. Turbopack pada build standar berhenti saat port internal dibatasi oleh lingkungan. Build Webpack dipakai untuk tes browser.
- `supabase/tests/p49_jadwal_outlet.test.sql` lulus 74 cek dengan pgTAP di Supabase lokal, dijalankan lewat psql. Jalur lokal memiliki riwayat migrasi lama P46/P47. Migrasi P50 dan P49 yang belum ada diterapkan langsung pada jalur itu untuk QA. Regresi SQL P47 Riwayat/Banding lulus 43 cek.
- `tests/p49-jadwal.spec.ts` lulus 11 skenario per profil di Chromium 360, Chromium 1280, dan WebKit 360. Browser memakai respons jadwal fiktif dan login lokal. SQL menguji akses sungguhan ke RPC.
- `tests/keseragaman-daftar.spec.ts` lulus di Chromium 360 dan Chromium 1280. Percobaan awal tertahan karena Storage lokal belum aktif untuk unggahan nota uji. Pengulangan dengan Storage aktif lulus.

## Tindak lanjut CI 48939622685

- Penjaga BilahAksi mendeteksi rute Jadwal, lalu menunggu tombol Buat dokumen yang tidak ada di layar itu. Tes kini langsung membuka Jadwal, memeriksa tombol Batal dan Simpan versi, lalu mengukur posisi bilah.
- Uji ulang lokal lulus 11 kasus. Penjaga bilah lulus di Chromium 360 dan 1280. Tiga alur Jadwal lulus di masing-masing profil, termasuk WebKit 360. Sesuai cakupan penjaga, pengukuran bilah Jadwal hanya berjalan di Chromium.
- WebKit (1/3) pada run tersebut berhenti sebelum tes karena repositori paket Microsoft untuk Ubuntu mengembalikan HTTP 403. Uji ulang CI pada commit perbaikan lulus ([48941085311](https://github.com/iebtek/ssn-platform/actions/runs/48941085311)).

## Uji ulang temuan review

Revisi ini lulus 74 cek SQL P49 dan 43 cek regresi P47. Playwright melaporkan 12 lulus pada Chromium 360, 12 pada Chromium 1280, dan 11 pada WebKit 360, termasuk pengujian pekan mulai Sabtu dan Minggu serta posisi matriks. Satu pengukuran bilah dilewati di WebKit sesuai cakupan.

## Pembanding Supplier

Riwayat versi dan Supplier dibuka pada ukuran yang sama dengan 26 baris uji. Posisi kiri judul, bilah cari, serta tabel sama pada kedua layar di 360 dan 1280 px. Kotak cari sama-sama 160 × 32 px di HP dan 224 × 32 px di laptop. Pagination berada 16 px dari dasar kartu pada kedua layar. Matriks jadwal yang dapat diedit mengikuti pola tabel isian. Kartu Analisa tertutup dan terbuka memakai komponen dari panduan kartu ringkasan.

## Tangkapan terang

| Layar | 360 px | 1280 px |
|---|---|---|
| Jadwal | [Tertutup](qa-screenshot/p49/jadwal-ringkas-360-terang.png) · [Analisa terbuka](qa-screenshot/p49/jadwal-analisa-360-terang.png) | [Tertutup](qa-screenshot/p49/jadwal-ringkas-1280-terang.png) · [Analisa terbuka](qa-screenshot/p49/jadwal-analisa-1280-terang.png) |
| Jadwal mendatang dan Analisa lintas bulan | [360](qa-screenshot/p49/jadwal-pekan-lintas-360-terang.png) | [1280](qa-screenshot/p49/jadwal-pekan-lintas-1280-terang.png) |
| Analisa dua versi dalam sepekan | [360](qa-screenshot/p49/jadwal-rentang-draf-360-terang.png) | [1280](qa-screenshot/p49/jadwal-rentang-draf-1280-terang.png) |
| Jadwal CK | [360](qa-screenshot/p49/jadwal-ck-360-terang.png) | [1280](qa-screenshot/p49/jadwal-ck-1280-terang.png) |
| Team Outlet | [360](qa-screenshot/p49/jadwal-to-360-terang.png) | [1280](qa-screenshot/p49/jadwal-to-1280-terang.png) |
| Tambah orang | [360](qa-screenshot/p49/jadwal-tambah-360-terang.png) | [1280](qa-screenshot/p49/jadwal-tambah-1280-terang.png) |
| Konfirmasi Outlet asal | [360](qa-screenshot/p49/jadwal-tambah-cek-360-terang.png) | [1280](qa-screenshot/p49/jadwal-tambah-cek-1280-terang.png) |
| Pakai pola contoh | [360](qa-screenshot/p49/jadwal-pola-360-terang.png) | [1280](qa-screenshot/p49/jadwal-pola-1280-terang.png) |
| Riwayat versi | [Daftar](qa-screenshot/p49/jadwal-versi-360-terang.png) · [Snapshot](qa-screenshot/p49/jadwal-versi-snapshot-360-terang.png) | [Daftar](qa-screenshot/p49/jadwal-versi-1280-terang.png) · [Snapshot](qa-screenshot/p49/jadwal-versi-snapshot-1280-terang.png) |

## Coba di HP

Gunakan Outlet biasa dengan roster kosong dan akun Crew uji yang terdaftar di Outlet itu. Pakai data uji fiktif di Staging.

### Terbit hari ini dan cek sebagai Crew

1. Masuk sebagai HRD. Buka **Head Office › HRD › Jadwal**, pilih Outlet uji, lalu pastikan **Berlaku mulai** menunjukkan hari ini sebelum mengubah draf.
2. Tekan **Tambah orang**. Cari dan masukkan Crew uji tersebut. Pastikan baris baru berisi Libur Senin–Minggu. Ketuk satu hari menjadi **Masuk**. Jika ingin mencoba **Pakai pola contoh**, tambahkan dulu anggota dengan jabatan yang sesuai, lalu cek hasilnya di tabel.
3. Isi **Alasan**, tekan **Simpan versi**, lalu buka **Riwayat versi** dan ketuk ikon mata. Versi hari ini dan pola anggota harus terbaca.
4. Keluar dan masuk sebagai Crew uji dari Outlet yang sama. Buka **Team Outlet › Absensi › Jadwal**. Cocokkan jam Outlet, anggota, dan pola dengan hasil yang baru disimpan. Geser ke Minggu dan pastikan kolom Nama tetap terlihat.

### Terbitkan dua versi mendatang

1. Masuk kembali sebagai HRD di Outlet yang sama. Pilih **Jumat pekan depan** pada **Berlaku mulai** sebelum mengubah draf. Ubah satu kotak hari kerja, isi alasan uji, dan simpan.
2. Pilih **Rabu pada pekan yang sama** sebelum mengubah draf lagi. Ubah kotak yang berbeda, isi alasan lain, dan simpan. Buka **Analisa kebutuhan tim**. Rabu–Kamis masuk draf. Jumat sampai Selasa berikutnya bertanda **Versi berikutnya** di Analisa. Di matriks, selnya berisi tanda minus dengan satu keterangan di bawah tabel. Terjadwal dan Butuh hanya dibandingkan untuk Rabu–Kamis yang punya data omzet.
3. Pilih kembali Jumat dan periksa roster serta pola versi Jumat. Buka Riwayat versi dan periksa kedua versi tetap tercatat. Masuk sebagai Crew untuk memastikan jadwal hari ini masih sama seperti skenario pertama.

## Masih perlu verifikasi

- Penerapan migrasi lewat CI pada database bersih, Staging, login Google sungguhan, perangkat HP asli dan pembaca layar sungguhan, omzet Sheet asli, dan uji mundur K20.
