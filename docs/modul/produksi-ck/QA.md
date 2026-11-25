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
