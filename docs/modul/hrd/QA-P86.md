# QA P86 · Alur 2 Beranda HRD dan Jadwal

## Ringkasan hasil

Uji memakai data sintetis lokal. Tidak ada data pribadi, rahasia, data Staging atau Prod.

| Pemeriksaan | Hasil | Bukti |
|---|---|---|
| Typecheck | Lulus, 4 paket | `/tmp/ssn-pantau/p86-typecheck-terbaru.log` |
| Lint | Lulus tanpa error, 3 warning lama | `/tmp/ssn-pantau/p86-lint-terbaru.log` |
| Unit/domain | Lulus, 32 file, 432 lulus, 2 dilewati | `/tmp/ssn-pantau/p86-unit-terbaru.log` |
| Build | Lulus, 1 task | `/tmp/ssn-pantau/p86-build-terbaru.log` |
| SQL dari migrasi awal | Lulus, 88 file, 3.381 pemeriksaan | `/tmp/ssn-pantau/p86-db-final.log` |
| Browser | Chromium 360 lulus 42 skenario. Lintas proyek Chromium 1280 dan WebKit 360 menghasilkan 83 lulus dan 1 dilewati karena tes khusus perangkat laptop | log `/tmp/ssn-pantau/p86-e2elintas-terbaru.log` |
| Ukuran formulir | Selisih tinggi kontrol maksimal 1 px pada lebar 1024 dan 1280. Pada 360 isian bertumpuk dan tombol Batal/Simpan berdampingan | output `P86 ukuran` di log browser |
| Tabel HP | Analisa terbuka dan tabel pola memakai gulir horizontal. Kolom pertama tetap. Tidak ada overflow halaman | tes `p86-beranda-jadwal.spec.ts` |
| Design system | Hub diperbarui untuk opsi tinggi pemicu tanggal Jadwal | `docs/panduan/design-system/index.html` |

## Pemetaan kriteria

- **BUG-31** lulus. Menu Beranda HRD berada sebelum Data Karyawan. Empat kartu, empat panel, tabel Outlet, Kolom, waktu pemutakhiran WIB, onboarding, tautan pekerjaan dan status enam kondisi diuji. Uji tambahan memastikan Perlu dicek muncul saat semua libur dan kendala lokasi, sementara catatan mempertahankan Semua libur.
- **BUG-32** lulus. Analisa memuat tujuh hari, status Kurang/Pas/Lebih, omzet kosong, omzet gagal, periode acuan dan cakupan simulasi.
- **BUG-33** lulus. Popup langsung dari Riwayat, alasan trim wajib, Kembali tanpa mutasi, dampak dengan pendahulu dan versi berikut, versi Dibatalkan terbaca, celah tanpa pendahulu, audit pelaku, pembatalan kedua, token basi, konflik lintas Outlet dan akses negatif diuji.
- **BUG-34** lulus. Label Kebutuhan tampil di Analisa dan kaki tabel pola.
- **BUG-35** lulus. Pola dan alasan tetap saat tanggal berubah. Dua permintaan tanggal cepat tidak saling menimpa. Tidak ada simpan otomatis. Batas versi dijelaskan di bawah Analisa. Posisi kontrol diuji pada 360, 768, 1024 dan 1280.
- **BUG-36** lulus. Terjadwal dan Kebutuhan mengambil sumber hitung yang sama untuk tujuh hari dan tetap menampilkan angka pada hari yang hanya simulasi.
- **BUG-37** lulus. Peringatan dibagi Jika disimpan dan Hanya simulasi, mempertahankan kelengkapan SPV/Wakil, hari tanpa pimpinan, Jumat tanpa karyawan perempuan dan kekurangan orang. Peringatan tidak menjadi larangan simpan.

## Tangkapan

Tangkapan terang dan gelap lokal ada di [qa-screenshot/p86](qa-screenshot/p86/). Tangkapan mencakup Beranda, panel Beranda, tabel absensi, Analisa tertutup dan terbuka, peringatan, Riwayat, popup pembatalan dengan pendahulu, dan popup tanpa pendahulu. Ukuran formulir dicatat langsung oleh tes browser. Mockup dibandingkan dengan [mockup P86](referensi-mockup/mockup-revisi-uji-alur2.html) dan aturan kartu pada [panduan kartu ringkasan](../../panduan/desain-kartu-ringkasan.md). Contoh visual kartu dibaca dari [referensi kartu](../../panduan/referensi-kartu/desain-kartu-ringkasan.html).

| Layar | Aplikasi lokal | Mockup Sesudah |
|---|---|---|
| Beranda | [360](qa-screenshot/p86/beranda-360-terang.png) · [1280](qa-screenshot/p86/beranda-1280-terang.png) | [360](referensi-mockup/p86/beranda-360.png) · [1280](referensi-mockup/p86/beranda-1280.png) |
| Jadwal dan peringatan | [360](qa-screenshot/p86/jadwal-peringatan-360-terang.png) · [1280](qa-screenshot/p86/jadwal-peringatan-1280-terang.png) | [360](referensi-mockup/p86/jadwal-360.png) · [1280](referensi-mockup/p86/jadwal-1280.png) |
| Analisa terbuka | [360](qa-screenshot/p86/jadwal-analisa-terbuka-360-terang.png) · [1280](qa-screenshot/p86/jadwal-analisa-terbuka-1280-terang.png) | [360](referensi-mockup/p86/analisa-360.png) · [1280](referensi-mockup/p86/analisa-1280.png) |
| Riwayat | [360](qa-screenshot/p86/riwayat-360-terang.png) · [1280](qa-screenshot/p86/riwayat-1280-terang.png) | [360](referensi-mockup/p86/riwayat-360.png) · [1280](referensi-mockup/p86/riwayat-1280.png) |
| Popup dengan pendahulu | [360](qa-screenshot/p86/batal-dengan-pendahulu-360-terang.png) · [1280](qa-screenshot/p86/batal-dengan-pendahulu-1280-terang.png) | [360](referensi-mockup/p86/batal-360.png) · [1280](referensi-mockup/p86/batal-1280.png) |

Pada 360 px, [Analisa lokal](qa-screenshot/p86/jadwal-analisa-terbuka-360-terang.png) memakai kolom Hari beku dan Status kedua, mengikuti [contoh tabel kartu](../../panduan/referensi-kartu/desain-kartu-ringkasan.html). Di laptop, formulir memakai satu garis kontrol. Hasil Chromium 360 yang diubah ke 1024 px menunjukkan posisi atas sama dan tinggi 35,97–36 px. Pada 1280 px posisi atas sama dan semua tinggi 36 px. Pada 768 px kedua isian sejajar di atas sepasang tombol.

## Tindak lanjut CI 49145338528

- Penjaga bilah gagal di Chromium 360 dan 1280. Data tiruan Jadwal belum mengirim tanggal paling awal yang boleh dipilih. Data tiruan kini mengikuti tipe respons Jadwal P86. Pemilih tombol Broadcast di tes yang sama dibatasi ke kepala halaman karena kondisi daftar kosong juga punya tombol dengan nama yang sama.
- Tes Void seluruh produk sempat gagal di Chromium 360 dan lulus pada retry CI. Artefak browser menunjukkan pesan tanggal rencana sudah dipakai sebelum aplikasi mengirim permintaan simpan. Tes itu memakai rentang tanggal tersendiri dan tetap menguji simpan serta Void lewat layar.
- Uji ulang penjaga bilah, Void produksi, dan P86 lulus 45 skenario pada Chromium 360 dan 45 skenario pada Chromium 1280. Empat pengulangan tes produksi dan dialog dengan tiga worker lulus 44 skenario.

## Tindak lanjut review · Izin lintas Outlet

Tes [p86_izin_beranda_per_outlet.test.sql](../../../supabase/tests/p86_izin_beranda_per_outlet.test.sql) membuktikan lima kegagalan pada SQL awal. Izin Tidak masuk dari Outlet lama menyembunyikan Belum masuk setelah pindah. Izin Masuk sebagian dari Outlet lain meniadakan Telat dan lembur dari Outlet lain mengesahkan absen saat libur pada kedua arah A/B.

Tes yang sama memeriksa izin yang benar di masing-masing Outlet, termasuk dua pengajuan sejenis pada tanggal sama dengan urutan persetujuan berbeda. Uji P48 mencakup Di luar jadwal, temuan lokasi, putusan Tolak, hasil pembaca dua argumen yang dipakai gaji, dan penolakan akses klien ke pembaca per Outlet. Rekaman lokal sebelum perbaikan ada di `/tmp/ssn-pantau/p86-izin-merah.log`.

Setelah migrasi dari database kosong, 3.404 pemeriksaan pgTAP di 89 berkas lulus, termasuk 23 pemeriksaan izin per Outlet. Playwright P48/P86 lulus enam skenario pada Chromium 360 dan enam pada Chromium 1280. Typecheck, lint, unit, dan build lulus. Rekaman lokal ada di `/tmp/ssn-pantau/p86-izin-suite-final.log` dan `/tmp/ssn-pantau/p86-izin-browser*.log`.

## Yang belum bisa dibuktikan

- CI GitHub untuk commit perbaikan masih menunggu pemantau PM.
- Uji Owner di Staging, login Google nyata, iPhone asli, kamera/GPS asli, dan data produksi belum dilakukan.
- Satu skenario lintas proyek dilewati sesuai filter proyek yang sudah ada di konfigurasi Playwright.
- Perbandingan visual berdampingan memakai tangkapan lokal dan mockup repo. Tidak ada data Staging yang disalin sebagai acuan.
