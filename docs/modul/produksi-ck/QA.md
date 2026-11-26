# QA P1b · Tambahan 4c

Typecheck, lint, tes unit dan build lulus. Semua 66 skenario Playwright pada build beralamat contoh lulus, termasuk enam pemeriksaan halaman privasi pada Chromium 360/1280 dan WebKit 360 dalam tema terang dan gelap. Kedua tautan, muat ulang tanpa sesi, lebar layar dan axe lulus. Judul kebijakan ditemukan langsung pada HTML hasil ekspor. Bukti visual tersimpan di [folder P1b](qa-screenshot/p1b/). Persetujuan Owner atas isi kebijakan dan proses Publish Google belum diuji.

# QA P1b · Area kerja per peran

| Kriteria brief | Hasil dan bukti |
|---|---|
| Instalasi, tipe, lint, unit, build | Lolos dengan lockfile beku. Empat paket lolos pemeriksaan tipe. Vitest melaporkan 86 lulus dan dua kasus fase berikutnya dilewati. Ekspor statis diuji dengan dua nilai variabel build. |
| Akses pengunjung dan lima peran | Playwright menguji Chromium 360/1280 dan WebKit 360, dalam tema terang dan gelap. Pengunjung membuka beranda tim. CK dan HO meminta login. Beranda awal, pemilih area dan grup HO sesuai peran. Percobaan membuka halaman terlarang menampilkan pesan dan tautan kembali. Bukti di [tes area](../../../tests/area.spec.ts). |
| Aplikasi lama | Tujuh kartu memakai satu alamat contoh dari `NEXT_PUBLIC_APLIKASI_LAMA_URL`. Klik membuka tab baru. Build kedua dengan variabel kosong menonaktifkan ketujuh kartu dan menjelaskan alasannya. |
| Akun dan halaman Masuk | Nama, peran, inisial, menu Keluar dan sidebar HP diperiksa. Halaman Masuk tanpa isian. Uji P1 meliputi akun belum diundang, pencabutan, konfigurasi Google, gangguan layanan dan keluar. Axe memeriksa beranda tim, halaman penolakan, Masuk dan menu akun terbuka. |
| Bukti visual dan sistem desain | [40 tangkapan layar](qa-screenshot/p1b/) mencakup dua ukuran dan dua tema. Pada desktop, tampilan ringkas berupa sidebar ikon. Pada HP, tampilan ringkas berupa panel tertutup. Komponen memakai paket UI, tema dan template B yang sudah ada. |
| Pemisahan pekerjaan | Pemeriksaan perubahan terhadap titik cabang bersama dengan main menghasilkan daftar kosong untuk supabase/, packages/db/ dan packages/domain/. |
| CI dan pratinjau | [CI cabang P1b](https://github.com/iebtek/ssn-platform/actions/workflows/ci.yml?query=branch%3Acodex%2Fp1b). [Pengunjung lokal](http://127.0.0.1:4189/). Tab peran dibuka oleh alat pratinjau di Chrome uji. |

**Temuan selama uji.** Instans Docker P1 sebelumnya masih memakai empat peran. Uji akhir memakai instans P1b terpisah dengan migrasi P1 lima peran. Pemeriksaan aksesibilitas juga menemukan label inisial dan perilaku fokus dropdown desktop. Tombol kini memakai teksnya sebagai nama aksesibel dan menu desktop mempertahankan akses ke konten utama.

**Menunggu uji Owner.** Login Google sungguhan, alamat Apps Script operasional, iPhone fisik, dan pembatasan data CK oleh P2b belum dibuktikan oleh tes P1b. Pengujian ini memakai identitas fiktif dan Supabase lokal.

# QA P1 · Login, peran dan Staging

| Kriteria brief | Hasil dan bukti |
| --- | --- |
| Instalasi, tipe, lint, unit dan build | Lolos lokal dengan lockfile beku, 4 paket diperiksa, 86 tes unit lulus (dua kasus Fase 2 dilewati) dan ekspor statis menghasilkan 41 halaman. |
| Undangan, profil, peran, harga dan pencabutan | 51 pemeriksaan pgTAP lulus pada Supabase lokal. Mencakup lima peran, alamat unik huruf kecil, penyedia Google, akun tanpa undangan, profil sendiri, pencatatan pengundang, Owner terakhir, pencabutan, pengaktifan kembali, pembuatan sesi dan penolakan perpanjangan token. [Tes database](../../../supabase/tests/undangan.test.sql) |
| Enam alur browser | Chromium 360/1280 dan WebKit 360 px, terang dan gelap. Pengunjung diarahkan ke Masuk. Callback akun tanpa undangan menampilkan pesan. Owner kembali ke halaman asal, mengundang, mengganti peran, mencabut dan mengaktifkan kembali. HRD tidak mendapat menu Pengguna, halaman langsung menampilkan Akses terbatas, dan API mengembalikan nol baris undangan. Saat tab kembali fokus, sesi terbuka menampilkan pesan dicabut dan Auth menolak pembaruan token. Keluar mengunci halaman kembali. [Tes alur P1](../../../tests/akses.spec.ts) |
| Galat Masuk Tambahan 1 | Build dengan kedua variabel Supabase kosong diuji di Chromium setelah pengalihan dan setelah tombol diklik. Google nonaktif menampilkan “Login Google belum disiapkan di lingkungan ini. Hubungi PM.” Respons layanan 503 menampilkan pesan umum. |
| Regresi dan aksesibilitas | Tes navigasi, stok, Faktur dan logo lama ikut dijalankan. axe memeriksa Masuk, Pengguna dan dialog Undang pada kedua tema. CI cabang menjalankan suite yang sama dari migrasi bersih. [Hasil CI cabang](https://github.com/iebtek/ssn-platform/actions/workflows/ci.yml?query=branch%3Acodex%2Fp1) |
| Tangkapan | 24 PNG Chromium mencakup enam keadaan pada empat kombinasi tema dan lebar. Tabel pada HP menyusun peran, status dan tanggal di bawah alamat akun. [Folder bukti](qa-screenshot/p1/) |
| Privasi | Pemeriksaan pola pada perubahan P1 tidak menemukan alamat lengkap atau pola kunci rahasia. Contoh konfigurasi hanya memuat nama variabel kosong. Nama akun dan pembuat sesi QA tidak ditemukan di JavaScript ekspor. |
| Build, deploy, migrasi dan login lokal | Petunjuk akun Google, pengaturan dua Worker, hook Supabase, variabel build dan GitHub tersedia di DEV. Pada revisi PM, lima skenario lokal memeriksa langkah penentu migrasi. Kedua isian kosong, hanya secret kosong, dan hanya variable kosong masing-masing menghasilkan peringatan dan keluar sukses tanpa mengizinkan migrasi. Tujuan berbeda gagal. Tujuan valid mengizinkan langkah migrasi berikutnya. Eksekusi cloud menunggu push ke main dan konfigurasi Owner. [Panduan](DEV.md) |
| Pratinjau dan persetujuan Owner | Port 4173 sedang dipakai aplikasi lokal lain. Pratinjau P1 menggunakan port 4175. Owner sudah mencoba alur Pengguna dan menyatakan sesuai. PM memeriksa Tambahan 1. [Masuk lokal](http://127.0.0.1:4175/masuk/) |

| Layar | 360 terang | 360 gelap | 1280 terang | 1280 gelap |
| --- | --- | --- | --- | --- |
| Masuk | [PNG](qa-screenshot/p1/terang-360-masuk.png) | [PNG](qa-screenshot/p1/gelap-360-masuk.png) | [PNG](qa-screenshot/p1/terang-1280-masuk.png) | [PNG](qa-screenshot/p1/gelap-1280-masuk.png) |
| Belum diundang | [PNG](qa-screenshot/p1/terang-360-belum-diundang.png) | [PNG](qa-screenshot/p1/gelap-360-belum-diundang.png) | [PNG](qa-screenshot/p1/terang-1280-belum-diundang.png) | [PNG](qa-screenshot/p1/gelap-1280-belum-diundang.png) |
| Akses dicabut | [PNG](qa-screenshot/p1/terang-360-dicabut.png) | [PNG](qa-screenshot/p1/gelap-360-dicabut.png) | [PNG](qa-screenshot/p1/terang-1280-dicabut.png) | [PNG](qa-screenshot/p1/gelap-1280-dicabut.png) |
| Daftar pengguna | [PNG](qa-screenshot/p1/terang-360-daftar.png) | [PNG](qa-screenshot/p1/gelap-360-daftar.png) | [PNG](qa-screenshot/p1/terang-1280-daftar.png) | [PNG](qa-screenshot/p1/gelap-1280-daftar.png) |
| Dialog Undang | [PNG](qa-screenshot/p1/terang-360-undang.png) | [PNG](qa-screenshot/p1/gelap-360-undang.png) | [PNG](qa-screenshot/p1/terang-1280-undang.png) | [PNG](qa-screenshot/p1/gelap-1280-undang.png) |
| Menu Keluar | [PNG](qa-screenshot/p1/terang-360-keluar.png) | [PNG](qa-screenshot/p1/gelap-360-keluar.png) | [PNG](qa-screenshot/p1/terang-1280-keluar.png) | [PNG](qa-screenshot/p1/gelap-1280-keluar.png) |

**Temuan yang diperbaiki.** Header HP memakai dua baris agar nama akun, peran dan jejak halaman tetap terbaca. Logo Masuk kini dilayani langsung dari aset statis. Tes memeriksa lebar asli logo setelah dimuat.

**Batas bukti.** Perjalanan ke situs Google digantikan oleh respons pengujian yang menggunakan hasil hook penolakan dari database lokal. Supabase Auth menerbitkan sesi untuk identitas fiktif lokal. Login Google pribadi/Workspace sungguhan, perangkat fisik, callback Staging/preview, migrasi cloud dan penerbitan Worker menunggu konfigurasi dan uji Owner. Penyebab kegagalan preview Cloudflare lama menunggu log dari PM.

---

# QA P0e — Faktur Pembelian

| Kriteria P0e | Hasil dan bukti |
| --- | --- |
| Instalasi terkunci, tipe, lint, unit, build | **Lolos lokal.** Empat paket lolos pemeriksaan tipe, enam tes unit lulus, dan build mengekspor 39 halaman. |
| Dua kartu dan blok tiap barang | **Lolos.** Browser membaca latar kartu `#FAFAFA` / `#111111` dan latar blok barang `#FFFFFF` / `#0A0A0A` dengan garis tepi. axe melaporkan nol pelanggaran saat faktur dibuka, saat digulir hingga barang keenam, dan setelah final pada kedua tema. |
| Ukuran tombol dan tepi kanan | **Lolos.** Tinggi keempat tombol 36 px dengan huruf 14 px. Jarak kiri-kanan Tambah dan Hapus 12 px, kedua tombol Simpan 16 px. Ikon Tambah dan Hapus 16 × 16 px dengan jarak 8 px ke teks. Titik tengah Hapus 4 px di bawah tengah judul barang dan tepi atas tombol berjarak minimal 16 px dari garis atas blok. Tes mengukur tepi kanan Tambah terhadap blok barang dan Hapus terhadap isi blok, dengan toleransi 1 px. |
| Lebar tombol simpan di HP 360 px | **Lolos.** Simpan draf dan Simpan final masing-masing berukuran 160 × 36 px, dengan jarak 8 px dan ruang tepi 16 px di kiri serta kanan. Tes memeriksa lebar yang sama dan kedua tepi tombol sejajar dengan baris Total faktur saat dibuka, saat digulir dengan enam barang, dan setelah final. [Tangkapan terang](qa-screenshot/p0e/terang-360-atas.png) · [Tangkapan gelap setelah final](qa-screenshot/p0e/gelap-360-final.png) |
| Ringkasan dan total dengan enam barang | **Lolos.** Bilah berada di dasar area gulir pada posisi atas, tengah dan akhir. Barang keenam dapat digulir sepenuhnya ke atas bilah. Di HP, label 14 px dan nominal tebal 20 px di baris pertama, dengan kedua tombol di baris kedua. Di laptop, label 16 px dan nominal tebal 24 px sejajar tengah secara vertikal dengan tombol Simpan. Di laptop, bilah mengikuti lebar kartu saat menu samping dibuka atau diperkecil, maksimum 1100 px. Empat tambahan masing-masing Rp30.000 mengubah total dari Rp1.100.000 menjadi Rp1.220.000. |
| Subtotal | **Lolos.** Label sejajar Harga. Area nilai setinggi input. Tepi kiri angka tepat di bawah tepi kiri label Subtotal. Selisih titik tengah vertikal angka terhadap kotak Harga paling besar 2 px. |
| Tambah, hapus, draf, final | **Lolos.** Alur lama memeriksa hitung ulang setelah hapus, draf, penolakan jumlah nol, batal konfirmasi dan kunci final. Uji enam barang juga memeriksa tombol simpan nonaktif, status final terbaca, dan fokus keyboard kembali ke Ringkasan. |
| Browser dan CI cabang | **15/15 lolos lokal** pada Chromium 360 dan 1280 px serta WebKit 360 px. Kedua tema masuk dalam skenario Faktur. Hasil otomatis untuk commit di cabang dapat dibuka di [GitHub Actions P0e](https://github.com/iebtek/ssn-platform/actions/workflows/ci.yml?query=branch%3Acodex%2Fp0e). |
| Tangkapan dan dokumentasi | **Lengkap.** Dua belas PNG Chromium mencakup ketiga keadaan di bawah. Alasan bilah menempel dan keputusan 1 B tercatat di [DEV.md](DEV.md). |

| Bukti visual | HP terang | HP gelap | Laptop terang | Laptop gelap |
| --- | --- | --- | --- | --- |
| Atas | [PNG](qa-screenshot/p0e/terang-360-atas.png) | [PNG](qa-screenshot/p0e/gelap-360-atas.png) | [PNG](qa-screenshot/p0e/terang-1280-atas.png) | [PNG](qa-screenshot/p0e/gelap-1280-atas.png) |
| Enam barang, digulir | [PNG](qa-screenshot/p0e/terang-360-enam-barang.png) | [PNG](qa-screenshot/p0e/gelap-360-enam-barang.png) | [PNG](qa-screenshot/p0e/terang-1280-enam-barang.png) | [PNG](qa-screenshot/p0e/gelap-1280-enam-barang.png) |
| Final | [PNG](qa-screenshot/p0e/terang-360-final.png) | [PNG](qa-screenshot/p0e/gelap-360-final.png) | [PNG](qa-screenshot/p0e/terang-1280-final.png) | [PNG](qa-screenshot/p0e/gelap-1280-final.png) |

**Temuan saat uji.** Setelah faktur final terkunci, axe awalnya menemukan area gulir sulit diakses lewat keyboard. Ringkasan sekarang menerima fokus saat dialog final ditutup. Pada uji pertama di GitHub, pengukuran laptop membaca posisi bilah dan kartu pada dua saat berbeda selama menu samping bergerak. Tes kini menunggu transisi menu selesai sebelum membandingkan keduanya dengan toleransi yang sama. [Tes ukuran dan aksesibilitas](../../../tests/faktur.spec.ts) · [Tes alur draf dan final](../../../tests/gaya.spec.ts)

**Pemeriksaan Owner.** Tambahan 1 menunggu Owner mencoba pratinjau lokal di laptop sebelum penggabungan cabang.

**Belum dibuktikan.** Posisi bilah terhadap penanda gestur dan papan ketik di iPhone fisik, penggunaan pembaca layar sungguhan, serta transaksi operasional. Pengujian menggunakan faktur contoh di pratinjau.

---

# QA P0d — Revisi Owner atas gaya B

| Kriteria P0d | Hasil dan bukti |
| --- | --- |
| Instalasi, tipe, lint, tes dan build | **Lolos lokal.** Instalasi dengan lockfile terkunci, pemeriksaan tipe empat paket, lint, enam tes unit dan ekspor 39 halaman berhasil. |
| Logo dan maskot | **Lolos.** Setelah Tambahan 2, wajah dan mata putih penuh, sedangkan enam lubang huruf A dan B menampilkan latar. Menu ikon memakai PNG yang sama dengan ikon aplikasi. [Menu ikon gelap](qa-screenshot/p0d/gelap-1280-menu-ikon.png) |
| Menu dan pemilih area kerja | **Lolos.** Grup Stok terbuka, Daftar Stok aktif memiliki garis 3 × 24 px, dan baris Stok Opname berubah abu-abu saat ditunjuk. Pemilih berukuran 280 px, muncul 8 px di bawah tombol pada HP dan 12 px di kanan panel sejajar atas tombol pada laptop. Peralihan posisi juga lulus di 1199 dan 1200 px. [Menu aktif di HP](qa-screenshot/p0d/gelap-360-menu-aktif.png) · [Hover laptop](qa-screenshot/p0d/terang-1280-menu-hover.png) · [Pemilih laptop](qa-screenshot/p0d/terang-1280-pilih-workspace.png) |
| Jejak halaman | **Lolos.** Nama Central Kitchen dari Daftar Stok dan Head Office dari Request jemput barang membuka Beranda masing-masing. Pada Faktur di 360 px, nama area kerja dan halaman tampil lengkap dalam satu baris. Bagian tengah memakai elipsis. [Faktur HP](qa-screenshot/p0d/terang-360-faktur.png) |
| Faktur Pembelian | **Lolos.** Tiga kartu rata kiri sejajar judul. Padding kartu 16 px di HP dan 24 px di laptop. Saat menu laptop diperkecil, lebar kartu mencapai batas 1100 px. Tambah barang menaikkan total dari Rp1.100.000 ke Rp1.130.000. Hapus mengembalikan total awal. Simpan draf, penolakan jumlah nol, batal konfirmasi dan penguncian setelah final lulus. [Faktur laptop](qa-screenshot/p0d/terang-1280-faktur.png) · [Ringkasan HP](qa-screenshot/p0d/gelap-360-faktur-ringkasan.png) |
| Status stok | **Lolos.** Tes memeriksa warna teks dan latar label Normal dan Di bawah minimum pada kedua tema. Tangkapan HP setelah tabel digeser memperlihatkan kedua pil. [Status terang](qa-screenshot/p0d/terang-360-stok-status.png) · [Status gelap](qa-screenshot/p0d/gelap-360-stok-status.png) |
| Playwright dan axe | **Lolos 9/9 sesudah Tambahan 2.** Tiga uji piksel melengkapi enam alur aplikasi. Tema terang dan gelap pada Chromium 360 dan 1280 px, serta WebKit 360 px. Axe melaporkan nol pelanggaran pada keadaan yang diuji, termasuk pemilih terbuka, item ditunjuk, faktur, dan dialog final. Axe juga lulus saat tombol Hapus ditunjuk di kedua tema pada Chromium 1280 px. Hasil pengukuran lebar dokumen sesuai lebar layar. [Skenario uji](../../../tests/gaya.spec.ts) |
| Tangkapan dan catatan sumber | **Lengkap.** 38 PNG pada dua tema, termasuk Ringkasan faktur, hover, status stok pada HP, dan menu ikon laptop. Sumber menu SSN dan cara memotong maskot dicatat di DEV. [Tangkapan P0d](qa-screenshot/p0d/) · [DEV](DEV.md) |
| CI cabang | **Lolos.** GitHub menguji commit implementasi `d9b3849` dalam 3 menit 58 detik, termasuk build dan semua skenario browser. [Hasil CI P0d](https://github.com/iebtek/ssn-platform/actions/runs/45714414627) |

## Tambahan 2 — Logo dan tombol Hapus

- **Logo lulus.** Pada ambang alfa < 128, sumber memiliki 11 lubang tertutup lebih besar dari 20 piksel. Hasil akhir memiliki enam, semuanya pada huruf A dan B. Seluruh piksel mulai x = 260 sama persis dengan sumber, termasuk tepi halus huruf. Bagian kiri sama persis dengan logo Tambahan 1. Tes browser membaca putih penuh pada wajah dan kedua mata serta alfa nol pada tiap lubang huruf. Berkas ikon maskot identik dengan versi sebelumnya.
- **Tombol Hapus lulus.** Playwright mengukur dua blok barang di kedua tema. Tombol berada di kanan judul dengan posisi atas dan tinggi yang sama. Tingginya 24 px dan lebarnya memenuhi batas sentuh minimal 24 px. Menghapus barang tambahan mengembalikan total faktur ke nilai awal.
- **Uji lokal lulus.** Instalasi terkunci, pemeriksaan tipe, lint, enam tes unit, build, dan sembilan tes Playwright selesai. Uji memakai Chromium 360 dan 1280 px serta WebKit 360 px. Pemakaian di HP fisik belum diuji.

| Bukti | HP 360 px | Laptop 1280 px |
| --- | --- | --- |
| Logo lengkap | [Terang](qa-screenshot/p0d/terang-360-menu-aktif.png) · [Gelap](qa-screenshot/p0d/gelap-360-menu-aktif.png) | [Terang](qa-screenshot/p0d/terang-1280-beranda-ck.png) · [Gelap](qa-screenshot/p0d/gelap-1280-beranda-ck.png) |
| Faktur, bagian Barang diterima | [Terang](qa-screenshot/p0d/terang-360-faktur-barang.png) · [Gelap](qa-screenshot/p0d/gelap-360-faktur-barang.png) | [Terang](qa-screenshot/p0d/terang-1280-faktur-barang.png) · [Gelap](qa-screenshot/p0d/gelap-1280-faktur-barang.png) |

## Riwayat Tambahan 1 — Wajah dan mata maskot

Pada commit `e651865`, pemeriksaan piksel membuktikan seluruh 256.885 piksel latar luar logo tetap transparan pada posisi aslinya. Seluruh 9.132 piksel kosong di bagian dalam menjadi putih penuh. Logo memiliki 30.619 piksel semi-transparan pada tepi luar. Pada maskot 192 × 192, seluruh 21.755 piksel transparan terhubung ke tepi dan 2.211 piksel semi-transparan menghaluskan kontur. Berkas sumber cocok dengan versi Git sebelum revisi.

| Bukti | Terang | Gelap |
| --- | --- | --- |
| Logo lengkap di menu HP 360 px | [Menu HP](qa-screenshot/p0d/terang-360-menu-aktif.png) | [Menu HP](qa-screenshot/p0d/gelap-360-menu-aktif.png) |
| Ikon aplikasi pada latar menu selebar 360 px, contoh terpisah sesuai pilihan Owner | [Maskot](qa-screenshot/p0d/terang-360-maskot-terpisah.png) | [Maskot](qa-screenshot/p0d/gelap-360-maskot-terpisah.png) |
| Logo lengkap di laptop 1280 px | [Menu terbuka](qa-screenshot/p0d/terang-1280-beranda-ck.png) | [Menu terbuka](qa-screenshot/p0d/gelap-1280-beranda-ck.png) |
| Maskot pada menu laptop yang diperkecil | [Menu ikon](qa-screenshot/p0d/terang-1280-menu-ikon.png) | [Menu ikon](qa-screenshot/p0d/gelap-1280-menu-ikon.png) |

Pemeriksaan browser membaca piksel wajah, mata, ruang dalam huruf B dan A, serta sudut kanvas dari aset yang dilayani build. Instalasi terkunci, pemeriksaan tipe, lint, enam tes unit, build dan sembilan tes browser lulus lokal. Pengujian di HP fisik belum dilakukan. [Tes logo](../../../tests/logo.spec.ts) · [Hasil CI cabang](https://github.com/iebtek/ssn-platform/actions/workflows/ci.yml?query=branch%3Acodex%2Fp0c)

**Temuan selama uji.** Pratinjau P0c masih memakai port 4173. Tes sekarang menjalankan build yang sedang diperiksa pada port khusus. Nama yang dibacakan untuk pemilih area kerja kini berasal dari tulisan tombol. Pada menu ikon, ukuran tombol dan ikon diperiksa sama-sama 36 × 36 px agar gambar tampil utuh.

**Batas uji.** Pengujian memakai data contoh dan browser otomatis. Penggunaan di HP fisik, pembaca layar sungguhan, serta penyimpanan faktur operasional belum diuji.

---

# QA P0c — Seblak Ngambek dan tiga workspace

Pengujian membuka hasil ekspor statis dari `apps/web/out`. Playwright menjalankan satu alur lengkap per tema pada Chromium 360 × 900, Chromium 1280 × 900, dan WebKit 360 × 900.

| Kriteria brief | Hasil dan bukti |
| --- | --- |
| Instalasi terkunci, tipe, lint, unit, build | **Lolos lokal.** `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` berhasil. Enam tes unit lulus. Beranda dari hasil ekspor menjawab HTTP 200. |
| Pratinjau hanya gaya B | **Lolos.** Halaman awal dan alamat pratinjau lama membuka Beranda Central Kitchen. Direktori hasil ekspor untuk gaya A dan C sudah hilang. |
| Logo, ikon, mode terang dan gelap | **Lolos.** Menu laptop yang diperkecil menampilkan kepala maskot. Menu terbuka di laptop dan HP menampilkan logo lengkap. Klik logo dari submenu Outlet kembali ke Beranda Outlet. Kedua tema bertahan setelah halaman dimuat ulang. |
| Palet dan warna peringatan | **Lolos.** Tes membaca token warna dari browser, serta memeriksa warna teks dan latar label “Di bawah minimum” pada tabel di kedua mode. |
| Tiga workspace, submenu, pencarian, halaman kosong | **Lolos.** Tes memilih workspace, membuka dan menutup grup, mencari submenu, mengecek hasil kosong lintas workspace, mengakses pintasan HO, serta memeriksa grup aktif setelah pindah dari pencarian. Pemeriksaan HTML menemukan 17 halaman “Segera hadir” di CK, 7 di Outlet, dan 6 di HO. Sebanyak 20 dari 30 halaman memuat keterangan SSN Apps Script sesuai menu. |
| Lebar HP dan alur stok | **Lolos.** Lebar dokumen sama dengan lebar layar. Pada 360 px tabel bisa digeser hingga Aksi. Tes memeriksa urutan 12 kolom, penambahan rincian Selisih Hitung, halaman berikutnya, filter kategori dan status, pencarian, detail, serta hasil kosong. |
| Alur faktur P0b | **Lolos.** Menambah dan menghapus barang memperbarui total. Draf tersimpan dalam sesi, jumlah nol memblokir final, batal mengembalikan formulir, dan konfirmasi final mengunci isian. |
| Playwright dan aksesibilitas | **Lolos lokal, 6/6.** axe memeriksa setiap layar utama, menu terbuka, pemilih workspace dan dialog final pada kedua tema. Hasil akhir nol pelanggaran yang dilaporkan dalam keadaan uji tersebut. [Skenario uji](../../../tests/gaya.spec.ts) |
| Tangkapan layar | **Lengkap, 34 PNG.** Delapan keadaan × dua lebar × dua tema, ditambah dua gambar menu ikon laptop. Nama berkas mengikuti tema, lebar, lalu layar. [Folder tangkapan](qa-screenshot/p0c/) |
| Pemeriksaan data | **Lolos untuk pola yang diperiksa.** Pemindaian 103 berkas teks proyek menemukan nol kecocokan untuk pola alamat kontak, nomor telepon Indonesia, dan format kunci yang diperiksa. Daftar jalur Git hanya memuat contoh konfigurasi untuk keluarga berkas lingkungan. |
| Catatan implementasi | **Lengkap.** Sumber template, penyesuaian, alasan, dan cara memotong logo ada di [DEV.md](DEV.md). |
| CI cabang | Hasil pengujian jarak jauh tersedia di [GitHub Actions untuk codex/p0c](https://github.com/iebtek/ssn-platform/actions/workflows/ci.yml?query=branch%3Acodex%2Fp0c). |

## Bukti visual

| Layar | HP terang | HP gelap | Laptop terang | Laptop gelap |
| --- | --- | --- | --- | --- |
| Beranda CK | [PNG](qa-screenshot/p0c/terang-360-beranda-ck.png) | [PNG](qa-screenshot/p0c/gelap-360-beranda-ck.png) | [PNG](qa-screenshot/p0c/terang-1280-beranda-ck.png) | [PNG](qa-screenshot/p0c/gelap-1280-beranda-ck.png) |
| Daftar Stok | [PNG](qa-screenshot/p0c/terang-360-stok.png) | [PNG](qa-screenshot/p0c/gelap-360-stok.png) | [PNG](qa-screenshot/p0c/terang-1280-stok.png) | [PNG](qa-screenshot/p0c/gelap-1280-stok.png) |
| Faktur Pembelian | [PNG](qa-screenshot/p0c/terang-360-faktur.png) | [PNG](qa-screenshot/p0c/gelap-360-faktur.png) | [PNG](qa-screenshot/p0c/terang-1280-faktur.png) | [PNG](qa-screenshot/p0c/gelap-1280-faktur.png) |
| Beranda Outlet | [PNG](qa-screenshot/p0c/terang-360-beranda-outlet.png) | [PNG](qa-screenshot/p0c/gelap-360-beranda-outlet.png) | [PNG](qa-screenshot/p0c/terang-1280-beranda-outlet.png) | [PNG](qa-screenshot/p0c/gelap-1280-beranda-outlet.png) |
| Dashboard Head Office | [PNG](qa-screenshot/p0c/terang-360-dashboard-ho.png) | [PNG](qa-screenshot/p0c/gelap-360-dashboard-ho.png) | [PNG](qa-screenshot/p0c/terang-1280-dashboard-ho.png) | [PNG](qa-screenshot/p0c/gelap-1280-dashboard-ho.png) |
| Segera hadir | [PNG](qa-screenshot/p0c/terang-360-segera-hadir.png) | [PNG](qa-screenshot/p0c/gelap-360-segera-hadir.png) | [PNG](qa-screenshot/p0c/terang-1280-segera-hadir.png) | [PNG](qa-screenshot/p0c/gelap-1280-segera-hadir.png) |
| Grup Stok terbuka | [PNG](qa-screenshot/p0c/terang-360-menu-stok.png) | [PNG](qa-screenshot/p0c/gelap-360-menu-stok.png) | [PNG](qa-screenshot/p0c/terang-1280-menu-stok.png) | [PNG](qa-screenshot/p0c/gelap-1280-menu-stok.png) |
| Pemilih workspace | [PNG](qa-screenshot/p0c/terang-360-pilih-workspace.png) | [PNG](qa-screenshot/p0c/gelap-360-pilih-workspace.png) | [PNG](qa-screenshot/p0c/terang-1280-pilih-workspace.png) | [PNG](qa-screenshot/p0c/gelap-1280-pilih-workspace.png) |

Kepala maskot di menu laptop yang diperkecil terlihat di [mode terang](qa-screenshot/p0c/terang-1280-menu-ikon.png) dan [mode gelap](qa-screenshot/p0c/gelap-1280-menu-ikon.png).

## Temuan dan batas uji

- Pada uji awal, nama yang dibacakan untuk tombol pencarian dan beberapa grup berbeda dari tulisan yang terlihat. Perbaikan memakai label tombol yang terlihat serta area navigasi bernama untuk menu dan pemilih workspace. Pemeriksaan ulang dengan axe lulus.
- Pada 1280 px, label grup Logistik dan Maintenance serta angka pada kartu CK sempat terpotong saat menu samping terbuka. Baris grup kini mengikuti tinggi teks dan nominal kartu memakai satu baris penuh.
- Uji perangkat menggunakan browser otomatis. Pemakaian di HP fisik, pembaca layar sungguhan, kecepatan 4G, transaksi di Apps Script dan penggunaan data operasional belum dibuktikan. Pemindaian pola teks juga belum membuktikan seluruh kemungkinan bentuk data pribadi.

## P1d — Callback Staging dan 404

| Kriteria | Hasil dan bukti |
| --- | --- |
| Instalasi, tipe, lint, tes, build | Lolos lokal dengan lockfile tetap. Tes unit domain mencatat 87 lolos dan 2 dilewati oleh suite. |
| Callback koma, %2C, garis miring ganda | Lolos. Sesi Owner tiba di Central Kitchen. Tujuan Head Office yang tersimpan beserta parameter dibuka kembali. HRD dengan tujuan khusus Owner kembali ke Head Office. |
| Galat login yang melewati callback berkoma | Lolos. Pesan belum diundang terbaca dari parameter maupun fragmen, kemudian alamat menjadi bersih. |
| Alamat asing | Lolos. Owner mendapat respons HTTP 404 dan tautan ke Central Kitchen pada jalur asing di akar, Head Office, dan CK. Pengunjung mendapat tautan ke Team Outlet/CK. |
| Hak Owner dan pembatasan peran | Suite area yang sudah ada memeriksa tiga pilihan area Owner, halaman Pengguna, dan pesan pembatasan peran. |
| Bukti browser | Sembilan pemeriksaan P1d lolos pada Chromium 360/1280 px dan WebKit 360 px. [404 HP](qa-screenshot/p1d/404-360.png) dan [404 laptop](qa-screenshot/p1d/404-1280.png). Lebar dokumen sama dengan lebar layar. |
| Penelusuran penyebab | DEV bagian P1d mencatat bukti alamat yang dikirim dan format daftar Auth. Asal koma pada transaksi Staging pertama belum terverifikasi. |
| Batas kerja paralel | Perubahan hanya pada pintu login web, tes browser, serta laporan dan bukti layar CK. |

Login Google sungguhan setelah perubahan dan tampilan pada HP fisik menunggu uji Owner di Staging setelah penggabungan.
