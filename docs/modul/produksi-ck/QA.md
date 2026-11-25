# QA P0b — Tiga template Central Kitchen

Pengujian memakai berkas hasil ekspor statis di `apps/web/out`. Playwright membuka galeri dan menjalankan alur yang sama pada A, B, dan C. Tinggi layar uji 900 px.

| Kriteria brief | Hasil dan bukti |
| --- | --- |
| Instalasi terkunci, typecheck, lint, tes unit, build statis | **Lolos lokal.** Empat paket lulus pemeriksaan tipe, ESLint selesai, enam tes unit lolos. Build menghasilkan galeri dan sembilan layar. Galeri dan tiga gambar kecil juga diuji dari rute utama. |
| Sembilan layar pada 360 px dan 1280 px | **Lolos.** Pengujian membandingkan lebar dokumen dengan lebar viewport pada setiap layar serta dialog final. Rincian ukuran area gulir stok ada di [DEV.md](DEV.md). |
| Data stok keputusan 146 | **Lolos.** Tes memeriksa urutan semua 12 judul, mengaktifkan Selisih Hitung melalui Kolom, lalu memeriksa kepala grup Selisih Opname. Tes unit mencakup koreksi hitung negatif dan telat input positif. |
| Tabel lebar di HP | **Lolos.** Chromium dan WebKit menggeser pembungkus sampai Aksi. Seluruh halaman tetap selebar 360 px. Bukti posisi akhir tersedia untuk setiap opsi di bawah. |
| Tangkapan layar dan perbandingan demo asli | **Tersedia.** Ada 18 tangkapan layar utama, enam pasang perbandingan dalam PNG 2560 × 900 px, tiga tangkapan stok setelah digeser, dan tiga dialog final di HP. Asal demo B dijelaskan di bawah. |
| Chromium 360/1280, WebKit 360, alur stok dan faktur | **Lolos lokal, 12/12.** Tes mencari dan memfilter stok, mengubah halaman, membuka aksi baris, memeriksa hasil kosong, menambah lalu menghapus barang, memeriksa perubahan total, simpan draf, menolak jumlah nol, membatalkan konfirmasi, lalu menyimpan final dan memeriksa penguncian. Workflow memasang Chromium dan WebKit. [Tes browser](../../../tests/gaya.spec.ts) |
| Kontras teks | **Lolos untuk keadaan yang diuji.** Aturan `color-contrast` axe dijalankan pada galeri, setiap layar awal, dan dialog final. Pada pemeriksaan awal, dua tautan A menghasilkan rasio 4,34:1. Setelah memakai warna teks utama dari template, pemeriksaan ulang lulus. |
| Lisensi, sumber, dan data | Ketiga lisensi MIT disalin dari revisi sumber masing-masing. Pemetaan layar dan perubahan tersedia di [DEV.md](DEV.md). Pemindaian 115 berkas teks proyek menghasilkan 0 kecocokan pola alamat kontak, nomor HP, dan kunci. Berkas konfigurasi privat dikecualikan. Ketiga lisensi identik byte demi byte dengan sumber. |
| CI pada cabang | **Lolos.** GitHub Actions menyelesaikan instalasi terkunci, pemeriksaan tipe, lint, tes unit, build statis, dan Playwright Chromium/WebKit pada commit implementasi `8867f98`. [Hasil CI](https://github.com/iebtek/ssn-platform/actions/runs/45698868857) · [Status terbaru cabang](https://github.com/iebtek/ssn-platform/actions/workflows/ci.yml?query=branch%3Acodex%2Fp0b) |

## Bukti per opsi

Setiap gambar perbandingan menempatkan demo sumber di kiri dan SSN di kanan. Keduanya diambil pada 1280 × 900 px.

| Opsi | Perbandingan sumber dan SSN | Layar 360 px | Layar 1280 px | Interaksi 360 px |
| --- | --- | --- | --- | --- |
| A | [Beranda](qa-screenshot/p0b/a-banding-beranda.png) · [Stok](qa-screenshot/p0b/a-banding-stok.png) | [Beranda](qa-screenshot/p0b/a-360-beranda.png) · [Stok](qa-screenshot/p0b/a-360-stok.png) · [Faktur](qa-screenshot/p0b/a-360-faktur.png) | [Beranda](qa-screenshot/p0b/a-1280-beranda.png) · [Stok](qa-screenshot/p0b/a-1280-stok.png) · [Faktur](qa-screenshot/p0b/a-1280-faktur.png) | [Aksi](qa-screenshot/p0b/a-360-stok-aksi.png) · [Konfirmasi](qa-screenshot/p0b/a-360-konfirmasi.png) |
| B | [Beranda](qa-screenshot/p0b/b-banding-beranda.png) · [Stok](qa-screenshot/p0b/b-banding-stok.png) | [Beranda](qa-screenshot/p0b/b-360-beranda.png) · [Stok](qa-screenshot/p0b/b-360-stok.png) · [Faktur](qa-screenshot/p0b/b-360-faktur.png) | [Beranda](qa-screenshot/p0b/b-1280-beranda.png) · [Stok](qa-screenshot/p0b/b-1280-stok.png) · [Faktur](qa-screenshot/p0b/b-1280-faktur.png) | [Aksi](qa-screenshot/p0b/b-360-stok-aksi.png) · [Konfirmasi](qa-screenshot/p0b/b-360-konfirmasi.png) |
| C | [Beranda](qa-screenshot/p0b/c-banding-beranda.png) · [Stok](qa-screenshot/p0b/c-banding-stok.png) | [Beranda](qa-screenshot/p0b/c-360-beranda.png) · [Stok](qa-screenshot/p0b/c-360-stok.png) · [Faktur](qa-screenshot/p0b/c-360-faktur.png) | [Beranda](qa-screenshot/p0b/c-1280-beranda.png) · [Stok](qa-screenshot/p0b/c-1280-stok.png) · [Faktur](qa-screenshot/p0b/c-1280-faktur.png) | [Aksi](qa-screenshot/p0b/c-360-stok-aksi.png) · [Konfirmasi](qa-screenshot/p0b/c-360-konfirmasi.png) |

Tangkapan A berasal dari demo publik. Untuk C, dashboard diambil dari tampilan blok resmi dan halaman Tasks digulir ke contoh tabel. Informasi kontak pada tangkapan sumber disamarkan. [Demo A](https://shadcn-admin.netlify.app/) · [Dashboard C](https://ui.shadcn.com/view/new-york-v4/dashboard-01) · [Tasks C](https://ui.shadcn.com/examples/tasks)

Hosting B mengembalikan **Deployment Paused** pada rute dashboard dan produk. Dua pembanding B diambil dari revisi resmi yang sama dengan kode SSN, dijalankan di localhost menggunakan fasilitas resmi `node scripts/cleanup.js clerk sentry` pada salinan sementara. Dashboard dan produk memakai halaman serta data asli template. Simbol alat pengembangan disembunyikan saat memotret. Kesamaan dengan versi yang sebelumnya tayang di hosting B belum dapat diperiksa. [Sumber B](https://github.com/Kiranism/next-shadcn-dashboard-starter/tree/89f4e257650905a3a206f8449757f981bb811306)

## Batas bukti

- WebKit desktop dengan viewport dan sentuhan 360 px menguji mesin browser Safari. Kenyamanan menggeser tabel dengan jari di iPhone atau Android fisik masih memerlukan uji Owner.
- Axe memeriksa kontras teks yang bisa dievaluasi pada keadaan uji. Penilaian visual kemiripan dan pilihan template menunggu Owner/PM.
- Draf dan final disimulasikan di layar. Login, penyimpanan transaksi, dan pengaruh transaksi ke stok produksi berada pada fase selanjutnya.

<details>
<summary>Arsip QA P0</summary>

# QA P0 — Kerangka dan Opsi Gaya

Pengujian memakai hasil ekspor statis dan data fiktif. Tampilan diperiksa pada lebar 360 px dan 1280 px.

| Kriteria brief | Hasil dan bukti |
|---|---|
| Instalasi dan pemeriksaan dari folder bersih | **Lolos.** Dari salinan sumber tanpa dependensi dan cache build, jalankan `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build`. Empat paket lolos pemeriksaan tipe dan lima tes unit lulus. |
| Supabase berjalan di Docker lokal | **Lolos.** `supabase start` keluar dengan kode 0 pada CLI 3.4.0 dan Docker 29.9.3. Kontainer Postgres 17.12 dan Studio sehat. Studio memberi respons HTTP 200 setelah pengalihan. Tipe skema `public` dibuat dari database lokal. |
| Hasil build statis dan dapat dibuka | **Lolos.** Next.js menandai `/gaya` sebagai statis, menghasilkan `apps/web/out/gaya/index.html`, dan Playwright membuka `/gaya` lewat server berkas dengan HTTP 200. |
| A–E bisa diganti tanpa memuat ulang dan tiap gaya punya tiga layar | **Lolos.** Playwright membuka 15 kombinasi dan memeriksa waktu awal navigasi tetap sama. Pergantian tema mempertahankan draf yang sedang dibuka. |
| Tanpa luapan mendatar di 360 px dan ada tangkapan di 360 dan 1280 px | **Lolos.** Lebar dokumen sama dengan lebar layar di seluruh kombinasi, termasuk saat dialog final dibuka. Ada 30 PNG. Rincian di bawah. |
| GitHub Actions hijau di `codex/p0` | **Lolos.** Workflow `CI` menyelesaikan instalasi, typecheck, lint, unit test, build, dan Playwright pada commit implementasi `8063bc8`. [Bukti GitHub Actions](https://github.com/iebtek/ssn-platform/actions/runs/45687079110) |
| Repo bebas kunci, email, dan data pribadi | **Lolos untuk perubahan P0.** Pemindaian berkas teks baru dan berubah tidak menemukan alamat email atau pola literal kunci. `.env.example` berisi nama variabel dengan nilai kosong. Data di layar fiktif. |
| Laporan DEV dan QA | **Lolos.** Versi, struktur, dan keputusan tercatat di [DEV.md](DEV.md). Bukti uji dan batasnya tercatat di halaman ini. |

Playwright lulus di Chromium 360 px, Chromium 1280 px, dan WebKit 360 px. Uji mencakup pencarian dan filter kategori, halaman berikutnya, hasil kosong, tambah/hapus barang, hitungan subtotal dan total, simpan draf, penolakan jumlah nol, batal konfirmasi, simpan final, dan pembuatan faktur contoh baru. Pemeriksaan axe tidak menemukan pelanggaran kontras teks pada ketiga layar di setiap tema dan dialog contoh yang diuji.

`pnpm peers check` melaporkan tiga plugin bawaan Next.js yang metadata dukungannya masih mencantumkan ESLint 9. `pnpm lint` dengan ESLint 10 lulus di laptop dan GitHub Actions.

## Tangkapan layar Chromium

| Tema | 360 px | 1280 px |
|---|---|---|
| A · Bersih Netral | [Beranda](qa-screenshot/p0/a-360-beranda.png), [Stok](qa-screenshot/p0/a-360-stok.png), [Faktur](qa-screenshot/p0/a-360-faktur.png) | [Beranda](qa-screenshot/p0/a-1280-beranda.png), [Stok](qa-screenshot/p0/a-1280-stok.png), [Faktur](qa-screenshot/p0/a-1280-faktur.png) |
| B · Hangat | [Beranda](qa-screenshot/p0/b-360-beranda.png), [Stok](qa-screenshot/p0/b-360-stok.png), [Faktur](qa-screenshot/p0/b-360-faktur.png) | [Beranda](qa-screenshot/p0/b-1280-beranda.png), [Stok](qa-screenshot/p0/b-1280-stok.png), [Faktur](qa-screenshot/p0/b-1280-faktur.png) |
| C · Padat Data | [Beranda](qa-screenshot/p0/c-360-beranda.png), [Stok](qa-screenshot/p0/c-360-stok.png), [Faktur](qa-screenshot/p0/c-360-faktur.png) | [Beranda](qa-screenshot/p0/c-1280-beranda.png), [Stok](qa-screenshot/p0/c-1280-stok.png), [Faktur](qa-screenshot/p0/c-1280-faktur.png) |
| D · Pusat Kendali | [Beranda](qa-screenshot/p0/d-360-beranda.png), [Stok](qa-screenshot/p0/d-360-stok.png), [Faktur](qa-screenshot/p0/d-360-faktur.png) | [Beranda](qa-screenshot/p0/d-1280-beranda.png), [Stok](qa-screenshot/p0/d-1280-stok.png), [Faktur](qa-screenshot/p0/d-1280-faktur.png) |
| E · Buku Stok | [Beranda](qa-screenshot/p0/e-360-beranda.png), [Stok](qa-screenshot/p0/e-360-stok.png), [Faktur](qa-screenshot/p0/e-360-faktur.png) | [Beranda](qa-screenshot/p0/e-1280-beranda.png), [Stok](qa-screenshot/p0/e-1280-stok.png), [Faktur](qa-screenshot/p0/e-1280-faktur.png) |

## Belum diuji

- iPhone fisik, interaksi dengan keyboard asli perangkat, dan kecepatan melalui jaringan seluler. WebKit Playwright berjalan di laptop.
- Link Staging Cloudflare menunggu penyambungan oleh Owner.
- Login Google dan transaksi terhadap database CK masuk fase berikutnya.

## Daftar Stok dengan pengelompokan status

Typecheck, lint, lima tes unit, dan build statis lulus. Enam pemeriksaan Playwright lulus di Chromium 360/1280 px dan WebKit 360 px. Tautan `/gaya/stok/` langsung membuka tema netral. Filter status menampilkan tiga bahan di bawah minimum, termasuk Kol Putih yang habis. Pencarian, kategori, paging, dan pengujian kontras serta luapan halaman juga lulus. [Tampilan HP](qa-screenshot/p0/a-360-stok.png) · [Tampilan laptop](qa-screenshot/p0/a-1280-stok.png)

## Revisi blok sidebar resmi

- Typecheck, lint, lima tes unit, dan build ekspor statis lulus.
- Enam tes Playwright lulus di Chromium 360 dan 1280 px serta WebKit 360 px. Pada halaman blok, uji mencakup halaman kedua, pencarian lewat kode bahan, filter status, hasil kosong, buka menu HP, ringkas menu laptop, buka faktur dan kembali ke hasil pencarian yang sama.
- Pemeriksaan lebar halaman dan kontras teks lulus pada Daftar Stok. Uji fisik iPhone dan tautan Cloudflare masih tertunda. [Tampilan HP](qa-screenshot/p0/shadcn-stok-360.png) · [Tampilan laptop](qa-screenshot/p0/shadcn-stok-1280.png)

</details>
