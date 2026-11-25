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
