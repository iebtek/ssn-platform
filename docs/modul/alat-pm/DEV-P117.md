# DEV P117 · Audit efisiensi G4

## Dasar pemeriksaan

- Patokan awal `3a8a610f14d0290cbff46aa5eb6b6c6e56702871` (gabung P108) dan akhir `b8eadb67644aba26ebf4603ddd50c818a5fc8e21` (gabung P116). Cabang `codex/p117` berawal di `7a5ec2b2`, yaitu patokan akhir ditambah brief P117. Brief dan laporan P117 tidak ikut diukur.
- Pemeriksaan dilakukan pada 17 Desember 2026 sekitar pukul 14.00–15.10 WIB.
- Sumber berupa objek Git lokal (`git ls-tree`, `git show`, `git grep`, `git cat-file`, `git diff`, `git log`) dan metadata GitHub Actions baca-saja (`gh run list`, `gh run view`, serta `gh api` untuk run, `jobs?filter=all`, `artifacts`, dan `timing`). Audit tidak membaca log mentah atau mengunduh artefak. Gambar tidak dibuka. Tidak ada install, build, server, browser, SQL, atau CI yang dijalankan.
- Label status yang dipakai:
  - **Terukur** berarti angka dari sumber di atas dan dapat diulang dengan metode di QA-P117.
  - **Fakta sumber** berarti terlihat langsung di `berkas:baris`.
  - **Asumsi** berarti perkiraan dengan dasar, asumsi, dan rentang yang disebut.
  - **Belum terukur** berarti butuh pengukuran di luar lingkup P117.

Di luar `docs/`, perubahan antara kedua patokan mengenai 12 berkas. Semuanya berkas CI, tes, atau konfigurasi tes, yaitu `.github/workflows/ci.yml`, satu baris skrip `test` di `package.json`, enam berkas `scripts/ci/`, `supabase/tests/p9l_produksi.test.sql`, `tests/p55-kunci-bersamaan.mjs`, `tests/p55-upgrade.mjs`, dan `turbo.json`. Tidak ada perubahan `apps/`, `packages/`, atau `supabase/migrations/`. Ukuran aplikasi pada kedua patokan karena itu sama.

## 1. Dokumentasi dan gambar

Angka berikut **terukur** dengan `git ls-tree -rlz <SHA> -- docs/`. Ekstensi dicocokkan tanpa membedakan huruf besar. Byte jalur menjumlahkan ukuran setiap jalur. Byte unik menjumlahkan setiap objek blob satu kali.

| Jenis | Jalur 3a8a610f | Jalur b8eadb67 | Objek unik (b8eadb67) | Byte jalur | Byte unik |
| --- | ---: | ---: | ---: | ---: | ---: |
| PNG | 3.497 | 3.497 | 3.439 | 280.678.363 | 276.205.091 |
| JPG | 12 | 12 | 12 | 676.383 | 676.383 |
| JPEG, WebP, GIF, SVG | 0 | 0 | 0 | 0 | 0 |
| **Gambar total** | **3.509** | **3.509** | **3.451** | **281.354.746** | **276.881.474** |
| HTML | 96 | 96 | 96 | 5.052.819 | 5.052.819 |
| Markdown | 844 | 865 | 865 | 4.145.837 → 4.282.752 | 4.145.837 → 4.282.752 |
| CSV | 14 | 14 | 12 | 1.399.399 | 1.350.971 |
| Seluruh `docs/` | 4.522 | 4.543 | 4.482 | 293.651.635 → 293.788.550 | 289.100.535 → 289.237.450 |

Gambar di `docs/` tidak berubah antara kedua patokan. Pertumbuhan `docs/` sebesar 21 berkas Markdown dan 136.915 byte.

Kelompok gambar terbesar pada b8eadb67, dihitung per jalur:

| Folder | Jalur | Byte jalur |
| --- | ---: | ---: |
| `docs/modul/hrd/qa-screenshot` | 1.735 | 123.364.346 |
| `docs/modul/produksi-ck/qa-screenshot` | 848 | 59.070.047 |
| `docs/modul/finance/qa-screenshot` | 234 | 26.772.626 |
| `docs/modul/hrd/referensi-mockup` | 167 | 13.359.874 |
| `docs/modul/hrd/referensi-review-m4` | 76 | 11.361.172 |
| `docs/modul/alat-pm/qa-screenshot` | 45 | 7.756.821 |
| `docs/modul/hrd/referensi-kumpulan-bug` | 43 | 6.684.599 |

Tiga folder `qa-screenshot` teratas memuat 2.817 jalur (80%) dan 209.207.019 byte (74%) dari byte jalur gambar.

**Jalur ganda.** Sebanyak 51 objek gambar dipakai lebih dari satu jalur, dengan 58 jalur tambahan dan 4.473.272 byte logis. Git menyimpan setiap objek satu kali, sehingga menghapus salah satu jalur tidak mengurangi penyimpanan Git. Contohnya mockup P68 di `docs/brief/referensi-papan-tugas/runner-ci/` yang sama dengan tangkapan `docs/modul/alat-pm/qa-screenshot/p68/`.

**Pointer dan ukuran transfer.**

- Berkas `.gitattributes` tidak ada pada b8eadb67 dan tidak ada objek gambar berukuran di bawah 200 byte. Tidak ada pointer Git LFS, sehingga semua gambar tersimpan sebagai blob biasa.
- Ukuran di pack lokal (`%(objectsize:disk)`) untuk 3.451 objek gambar adalah 256.803.317 byte, atau 92,7% dari ukuran logis. Angka ini bergantung pada cara pack lokal tersusun.
- `git count-objects -vH` mencatat seluruh pack lokal repo, termasuk semua riwayat, sebesar 407,01 MiB. Ini hanya batas atas kasar.
- Ukuran transfer clone dari GitHub **belum terukur** karena memerlukan clone baru.

**Rujukan.** Pada b8eadb67 ada 1.892 berkas teks (`.md`, `.html`, `.ts`, `.tsx`, `.mjs`, `.js`, `.json`, `.py`, `.yml`, `.css`) yang diperiksa.

- Nama berkas dari 1.814 jalur gambar muncul di teks. Sebanyak 2.892 jalur berada di folder `qa-screenshot/<id>` yang namanya disebut. Gabungan keduanya 3.226 jalur. Hanya 257 jalur yang disebut dengan jalur lengkap.
- Sebanyak 283 jalur (28.374.008 byte logis) tidak cocok dengan kedua cara itu, terdiri dari produksi-ck 167, hrd 107, dan finance 9.
- Pencocokan nama berkas longgar karena nama umum seperti `360.png` bisa cocok dengan berkas lain. Angka 3.226 adalah batas atas rujukan, sedangkan 283 jalur adalah daftar calon tinjau. Rujukan dari PR, chat, dan riwayat Git tidak diperiksa.

**Aset `apps/web/public`.** Ada 6 berkas terlacak dengan total 314.347 byte pada kedua patokan. `brand/logo.png` berukuran 251.564 byte (80%). Folder `aset-pdf/` hanya berisi `.gitignore` dan diisi saat build (lihat §3).

## 2. Dependensi dan batas paket

Manifest pada b8eadb67 (**fakta sumber**):

| Paket | Isi | Ekspor |
| --- | --- | --- |
| Akar `package.json` | 10 devDependencies alat, yaitu Turbo, ESLint, `eslint-config-next`, Playwright, axe, Supabase CLI, `serve`, `@types/node`, `typescript` (alias `npm:@typescript/typescript6@6.0.2`), dan `typescript-native` (alias `npm:typescript@7.0.2`) | — |
| `@ssn/web` | 17 dependencies dan 4 devDependencies | Aplikasi |
| `@ssn/ui` | 11 dependencies, peer `react` dan `react-dom` ^19, dev `@types/react` | `./components/*`, `./theme.css`, `./utils`, tanpa ekspor `.` |
| `@ssn/db` | `@supabase/supabase-js` | `.` |
| `@ssn/domain` | dev `vitest` | `.`, `./peran`, `./impor`, dan alias internal `#domain/*` |

`pnpm-workspace.yaml` memuat `apps/*`, `packages/*`, dan 6 pengecualian `minimumReleaseAgeExclude`. `pnpm-lock.yaml` berformat 9.0, berisi 8.153 baris dan 304.883 byte, terdiri dari dua dokumen YAML (baris 2 untuk `pnpm@12.23.0` dari `packageManager` dan baris 178 untuk workspace), lima importer, 745 entri `packages`, dan 1.253 entri `snapshots`. Manifest tidak berubah antara kedua patokan selain skrip `test` akar.

**Impor nyata (terukur).** Semua berkas JS, TS, dan CSS di luar `docs/` dipindai untuk impor statis, `import()`, `require`, dan `@import`.

| Asal → tujuan | Jumlah | Keterangan |
| --- | ---: | --- |
| Web → `@ssn/ui` | 167 berkas | 224 impor `components/*`, 26 `utils`, 1 `theme.css` |
| Web → `@ssn/domain` | 136 berkas | 126 impor akar, 17 `peran`, 2 `impor` |
| Web → `@ssn/db` | 80 berkas | Impor akar |
| Web → `packages/domain/src` relatif | 63 berkas, 88 impor | Memintas `exports` |
| Web → `packages/db/src` relatif | 2 berkas | Memintas `exports` |
| tests → `packages/domain/src` relatif | 20 berkas, 23 impor | — |
| scripts → `packages/domain/src` relatif | 8 berkas, 9 impor | — |
| tests → `apps/web/node_modules/{xlsx,pdf-lib}` | 6 spec | Contoh `tests/p11c-acuan.spec.ts:180` dan `tests/p14c-2-finance.spec.ts:172` |

UI tidak mengimpor Web, DB, atau Domain. Di dalam Domain, hanya satu berkas yang mengimpor `@ssn/domain`.

**Lanjutan DEV-P116 §4.**

- CheckPoint `apps/web/app/head-office/checkpoint/layar.tsx:5` mengimpor `@ssn/domain`, lalu `:24-27` mengimpor `../../../../../packages/domain/src/logistik`. PO `apps/web/app/central-kitchen/purchase-order/daftar.tsx:21` mengimpor `@ssn/domain`, lalu `:19` mengimpor `packages/domain/src/termin-supplier`. Kedua berkas memakai paket yang sama lewat dua jalur. Pola ini ada di 63 berkas Web, termasuk banyak layar HRD.
- Modul `logistik`, `termin-supplier`, dan modul `hrd/*` tidak termasuk ekspor Domain, sehingga impor relatif adalah satu-satunya jalur yang tersedia saat ini. `apps/web/next.config.ts:6` memasukkan ketiga paket ke `transpilePackages`.
- **Hipotesis**, belum diukur: modul tercatat ganda di bundle, atau hash cache Turbo tidak mencerminkan semua sumber Domain yang dipakai Web.
- Arah Web → UI dan Web → DB memakai `exports` kecuali dua impor relatif ke `packages/db/src`.

**Kategori dependensi (fakta sumber).**

- **Runtime browser**: Web memakai `next`, `react`, `react-dom`, `@base-ui/react`, `@base-ui/utils` (`app/gaya/b/_ui/faceted.tsx:5-6`), `lucide-react`, `@tabler/icons-react`, `cmdk`, `recharts`, `class-variance-authority`, `@sentry/browser` (dimuat dinamis di `app/_galat/pantau.tsx:27`), `pdf-lib`, `pdfjs-dist`, dan `xlsx` dari tarball CDN SheetJS. UI memakai `radix-ui`, `clsx`, `tailwind-merge`, dan fontsource. DB memakai `@supabase/supabase-js`.
- **Build**: `tailwindcss` dan `@tailwindcss/postcss` dipakai lewat `apps/web/postcss.config.mjs:1` sebagai konfigurasi, ditambah Turbo dan TypeScript.
- **Tes**: Playwright, axe, Vitest, dan `serve`. Tes Web `apps/web/dialog-seragam.test.mjs:6` dan `apps/web/isian-angka-satu-pintu.test.mjs:6` mengimpor `typescript`, yang tidak dideklarasikan Web dan terselesaikan dari `node_modules` akar. Enam spec Playwright memuat `xlsx` dan `pdf-lib` dari `apps/web/node_modules`, sehingga bergantung pada tata letak instalasi Web.
- **Tipe**: `@types/react` di Web dan UI, `@types/react-dom`, dan `@types/node`.
- **Peer**: UI meminta `react` dan `react-dom`. `react-is` dideklarasikan UI karena `recharts@3.11.1` memintanya sebagai peer (`pnpm-lock.yaml:3676`). Paket ini dibutuhkan walaupun tidak ada impor langsung.
- **Deklarasi tanpa impor yang ditemukan**: `@fontsource-variable/dm-sans` dan `@fontsource-variable/inter` (`packages/ui/package.json:14,16`) sejak `848a9a5f` (fondasi tiga opsi gaya, 26 Nov). `packages/ui/src/theme.css:1` hanya mengimpor Geist. Statusnya **calon tinjau**, karena pencarian nama belum cukup dan perlu bukti dari CSS hasil build.
- **Impor dinamis**: Web 26 titik `lazy` atau `import()`, Domain 7 di berkas tes, scripts 4, Edge 1, dan tests 8.

## 3. Muatan browser

**Fakta sumber.**

- `apps/web/next.config.ts:4-6` memakai ekspor statis (`output: "export"`, `trailingSlash`). `wrangler.jsonc` melayani `./apps/web/out` sebagai aset Workers dengan `force-trailing-slash` dan `404-page`. Repo tidak melacak berkas `_headers`, sehingga header cache HTTP mengikuti bawaan Cloudflare yang belum diperiksa.
- `apps/web/siapkan-pdf.mjs:12-17` menyalin `pdf.min.mjs`, worker, `cmaps`, `standard_fonts`, `wasm`, `iccs`, dan LICENSE dari `pdfjs-dist` ke `public/aset-pdf/<versi>/` setiap `dev` dan `build` (`apps/web/package.json:5,8`). Folder itu diabaikan Git, sehingga ukurannya hanya ada di keluaran build.
- Penampil bukti PDF dimuat setelah aksi. `app/_finance/dialog-bukti.tsx:12` memuat `pdf-bukti` lewat `lazy`. `app/_finance/pdf-bukti.tsx:27` memuat modul dari `/aset-pdf/` saat dialog bukti dibuka dan memasang worker di `:30`.
- `pdf-lib` hanya diimpor statis oleh `central-kitchen/_bersama/pdf-cetak.ts:1` dan `central-kitchen/penjualan-ke-outlet/pdf-surat-jalan.ts:1`. Keduanya dipanggil lewat `import()` saat unduh slip (`app/_hrd/gaji/unduh-payslip.tsx:33`) dan surat jalan (`central-kitchen/penjualan-ke-outlet/page.tsx:227,240`).
- Pembaca XLSX, grafik Beranda, kalender, form dan impor Bahan, cek harga Faktur, isian PO dan Stok, kompres foto, dan Sentry juga dimuat dinamis.
- Prefetch rute CK saat senggang (P11p) menambah transfer setelah Beranda siap.

**Bukti yang sudah ada.**

| Sumber | Isi | Setara dengan b8eadb67? |
| --- | --- | --- |
| `docs/modul/produksi-ck/DEV-P11p.md:69-82` (commit `0d3d48e8`, 30 Nov) | Transfer 12 detik senggang untuk Owner dan Inventory naik dari 120,7 ke 409,4 KiB. Sisa JS setelah klik turun dari 89–109 ke 26–39 KiB. Chromium 360, build produksi lokal, Resource Timing `transferSize` | Tidak. SHA, penyaji statis lokal, kompresi, dan peran berbeda, sehingga hanya menjadi konteks sejarah |
| `docs/modul/finance/QA-P14c-4.md:18` | Alasan aset legacy PDF disalin | Tidak memuat ukuran |

**Belum terukur pada b8eadb67**: ukuran `out/` per jenis, ukuran `aset-pdf`, transfer dan jumlah permintaan per rute, perbandingan muat awal dengan setelah aksi, serta pengaruh kompresi Cloudflare. Ukuran artefak Playwright di §6 bukan muatan aplikasi.

**Rancangan pengukuran lokal yang aman** (perlu brief terpisah):

1. Siapkan worktree bersih di b8eadb67, jalankan `pnpm install --frozen-lockfile` dan `pnpm jalur build` dengan env contoh. Catat `du -b` `apps/web/out` per ekstensi dan `out/aset-pdf`.
2. Sajikan `out/` lewat `pnpm jalur preview` di jalur agent. Pakai Playwright Chromium 360 dan 1280 dengan konteks baru (cache dingin), lalu kunjungan kedua (cache hangat), memakai akun data contoh lokal.
3. Untuk setiap rute (Beranda tiap workspace, Supplier, Purchase Order, Penjualan, Periode gaji), catat jumlah permintaan, `transferSize`, `encodedBodySize`, dan `decodedBodySize` dari Resource Timing, dipisah per dokumen, JS, CSS, font, gambar, dan REST.
4. Setelah aksi (buka bukti PDF, unduh slip, impor XLSX), catat hanya permintaan baru.
5. Ulangi tiga kali dan laporkan median serta rentang beserta SHA dan versi browser. Catat bahwa kompresi penyaji lokal berbeda dari Cloudflare. Pengukuran di Staging hanya dilakukan bila brief mengizinkan.

## 4. Cache

| Cache | Kunci dan lokasi | Dipakai ulang | Dibuang | Bukti hit/miss | Potensi hasil basi |
| --- | --- | --- | --- | --- | --- |
| Store pnpm, runner hosted | `actions/setup-node` dengan `cache: pnpm` di Linux (`.github/workflows/ci.yml:102-109`). Kunci dibentuk aksi dari lockfile, menurut dokumentasi aksi dan belum dibaca dari log | Setiap job Linux | Saat lockfile berubah atau kebijakan kedaluwarsa GitHub | `pnpm install --frozen-lockfile` median 3 detik (2–11, n = 90 job dari 18 run penuh). Status hit tidak ada di metadata | Rendah karena `--frozen-lockfile` |
| Store pnpm, runner laptop | Store lokal runner tanpa cache GitHub (`ci.yml:107`) | Antar-run di laptop | Manual | Tidak ada run laptop di jendela 30 run | Tidak diperiksa |
| Instalasi browser Playwright | `actions/cache` dengan kunci `playwright-v3-<distro>-<arch>-<versi Playwright>-<kelompok>` di `$RUNNER_TEMP/playwright-browsers` (`ci.yml:113-152,356-361`) | Job check, Chromium 1280, dan WebKit | Saat versi Playwright atau distro berubah | Langkah simpan dilewati di 72 dari 72 job run penuh, yang menurut syarat `ci.yml:148,357` berarti `cache-hit` true. Pemulihan median 3 detik | Rendah karena kunci memuat versi. `playwright install --with-deps` tetap jalan di setiap job (median 42–44 detik) karena pustaka sistem tidak masuk cache |
| Turbo | `.turbo/cache` (`turbo.json:3`), diabaikan Git | Hanya lokal | Runner hosted memulai tanpa cache Turbo karena folder ini tidak disimpan `actions/cache` | Tidak ada | Tugas `test` memakai input paketnya sendiri. Tindak lanjut G1 P110 (`e7cef347`) menambah input lintas paket untuk `@ssn/domain#test` (`turbo.json:18-26`). `typecheck` tanpa cache (`turbo.json:27`). Input paket lain tidak diperiksa per berkas |
| Next `.next/cache` | Dikecualikan dari output Turbo (`turbo.json:14`) | Lokal | Runner hosted memulai tanpa cache | Tidak ada | — |
| HTTP | Aset statis Workers tanpa `_headers` | Browser dan CDN | Bawaan Cloudflare | Belum terukur | Nama chunk Next memuat hash. HTML dan payload navigasi `.txt` belum diperiksa |
| Data CK | `apps/web/app/central-kitchen/_bersama/cache-ck.ts:4` berupa Map dalam memori per tab dengan kunci teks seperti `bahan-baku`, `supplier`, `pembeli`, dan `stok:katalog` (`central-kitchen/page.tsx:127-142`) | Selama permintaan masih berjalan, dan 3 detik setelah data disiapkan dari klik menu (`cache-ck.ts:16-20`). `_bersama/muat.tsx:63-65` menampilkan nilai lama lalu memuat ulang | Saat ganti akun, `TOKEN_REFRESHED`, `USER_UPDATED`, `SIGNED_OUT` (`cache-ck.ts:48-56`), event `ssn:mutasi-ck` dari 10 berkas pengubah data (`:58`), dan saat layout dilepas (`:62`). Galat mempertahankan nilai lama (`:28`) | Tidak ada metrik | Perubahan dari tab atau akun lain tidak memicu event di tab ini. Nilai lama tampil sampai muat ulang selesai, sesuai desain tampil-lalu-segarkan |

**Cakupan Wallet P102/P103 (lanjutan P116).** `WALLET` di `scripts/ci/checks.py:27` hanya berisi awalan `p14c-`, `p37-wallet`, `p40-`, dan `p44-`. Perubahan `head-office/pengaturan-wallet/` atau `head-office/laporan-pembayaran/` di cabang Codex tidak memilih `p102-wallet-menu.spec.ts` dan `p103-coba-lagi.spec.ts`. Di `main`, `select()` (`checks.py:203-213`) selalu menjalankan suite penuh atau melewati semua langkah untuk perubahan dokumen saja. Celah ini karena itu hanya berlaku di cabang.

**Input lintas paket G1.** Input tambahan `@ssn/domain#test` mencakup empat berkas `supabase/functions/dokumen-sinkron/` dan tiga berkas Excel di `apps/web/app/central-kitchen/` (`turbo.json:19-25`). Di CI hosted, input ini tidak memengaruhi hasil karena cache Turbo selalu kosong. Dampaknya terasa di laptop agent yang menyimpan `.turbo/cache`.

## 5. Stabilitas dan durasi CI

**Jendela sampel.** Sampel berisi 30 run workflow CI di cabang `main` yang dibuat antara 15 Des 22.22 WIB (#49574894748) dan 17 Des 13.31 WIB (#49992669834), diurutkan menurut waktu dibuat tanpa menyaring hasil. Semua run dipicu `push` dan semua job yang jalan memakai runner hosted `ubuntu-24.04`. `pilih-runner` dan `WebKit (laptop)` dilewati di semua run. Rincian 30 run ada di QA-P117.

**Klasifikasi** memakai langkah yang benar-benar jalan di job `check`:

- **Dokumen saja**: `pnpm install` dan uji browser dilewati. Ada 11 run.
- **Penuh**: uji browser jalan, baik sukses maupun gagal. Ada 18 run. `main` tidak punya kelompok sempit karena `checks.py:203-213` hanya menyempitkan cabang `codex/*`.
- **Tak terklasifikasi**: 1 run, #49726099428, gagal di `pnpm jalur test-db` sebelum uji browser.

| Kelompok | n | Hasil akhir | Diulang | Waktu tunggu run, median (rentang) | Jumlah waktu job, median (rentang) |
| --- | ---: | --- | ---: | ---: | ---: |
| Dokumen | 11 | 11 sukses | 0 dari 11 | 26 detik (21–35) | 81 detik (72–109) |
| Penuh, percobaan 1 saja | 14 | 13 sukses, 1 gagal | — | 1.403 detik atau 23 menit 23 detik (1.239–1.933) | 4.669 detik (4.011–5.098) |
| Penuh, percobaan 1 sukses | 13 | 13 sukses | — | 1.401 detik (1.239–1.933) | 4.637 detik (4.011–5.098) |
| Penuh, semua | 18 | 17 sukses, 1 gagal | 4 dari 18 | Lihat tabel pengulangan | — |
| Tak terklasifikasi | 1 | 1 gagal | 0 | 1.418 detik | 2.837 detik |

Dari 30 run, hasil akhirnya 28 sukses, 2 gagal, 0 batal, dan 0 timeout.

**Cara hitung.** Waktu tunggu run adalah `updated_at − run_started_at` pada percobaan terakhir, sama dengan `run_duration_ms` dari endpoint `timing`. Jumlah waktu job adalah total `completed_at − started_at` dari job yang jalan. Antrean adalah `started_at − created_at` per job. Antrean terbesar per run bermedian 3 detik (3–6), sehingga antrean hampir nol di jendela ini.

**Pengulangan (4 dari 18 run penuh, 22%).**

| Run | Gagal di percobaan 1 | Dibuat → selesai | Durasi percobaan 2 |
| --- | --- | ---: | ---: |
| #49675692519 | WebKit 3/3, uji browser | 2.362 detik | 687 detik |
| #49682673610 | `uji-cadangan / bukti`, `install-runner.sh` | 1.553 detik | 90 detik |
| #49741719864 | WebKit 2/3, uji browser | 2.331 detik | 748 detik |
| #49872322479 | Chromium 1280, uji browser dibatalkan | 3.111 detik | 1.085 detik |

Keempatnya hijau pada percobaan 2. Hasil ini belum membuktikan tes tidak stabil. Daftar tes flaky ditulis reporter ke step summary (`scripts/ci/playwright-ci-reporter.ts:27-35` dan `scripts/ci/playwright-ci.mjs:65-80`), dan step summary tidak dibaca karena audit hanya memakai metadata. Retry Playwright di CI bernilai 1 (`playwright.config.ts:18`), sehingga tes yang lulus pada retry tidak menggagalkan job.

**Gagal akhir.** #49668373692 gagal di uji browser job check, WebKit 3/3, dan Chromium 1280. #49726099428 gagal di `test-db` job check dan langkah `Pasang browser dan pustaka sistem Linux` di WebKit 2/3.

**Langkah terlama di run penuh** (median langkah sukses, detik):

| Job | Langkah | n | Median | Rentang |
| --- | --- | ---: | ---: | ---: |
| check | Uji browser chromium-360 | 17 | 914 | 748–1.303 |
| Chromium (1280) | Uji browser | 17 | 927 | 857–1.182 |
| WebKit shard | Uji browser | 53 | 441 | 299–715 |
| Chromium (1280) | Supabase lokal dan migrasi | 18 | 61,5 | 42–76 |
| WebKit shard | Supabase lokal dan migrasi | 54 | 57 | 40–98 |
| check | Supabase lokal dan migrasi | 18 | 42,5 | 40–77 |
| check | Pasang browser dan pustaka Linux | 18 | 44 | 33–107 |
| WebKit shard | Pasang browser dan pustaka Linux | 54 | 42 | 28–112 |
| check, Chromium, WebKit | `pnpm jalur build` | 18, 18, 54 | 26, 28, 27,5 | 22–40 |
| check | `pnpm lint` | 18 | 27 | 25–42 |
| check | Alamat kosong (build ulang dan uji) | 17 | 27 | 21–32 |

**Contoh pembanding dari brief.**

- #49818575424 (SHA `3a8a610f`, gabung P108) dan #49972073272 (`92dc4a2b`, gabung P115) sama-sama run penuh. Waktu tunggunya 1.933 dan 1.401 detik, sedangkan jumlah waktu job 4.963 dan 5.098 detik. Di antara keduanya P109 mengubah pemilihan tes cabang, P111 menambah dua langkah uji P55, dan P112 menambah dua langkah cek tipe (`ci.yml:184-189,212-217`). Jumlah kerja naik 135 detik. Selisih waktu tunggu berasal dari job check (1.813 dan 1.300 detik, dengan uji browser 1.303 dan 918 detik), yang masih berada di rentang 748–1.303 detik. Ini bukan bukti percepatan.
- #49986341335 dan #49992669834 adalah run dokumen dengan waktu tunggu 24 dan 25 detik serta waktu job 80 dan 81 detik. Lima job hanya melakukan checkout dan memilih cakupan.

## 6. Biaya perawatan

**Terukur.**

- Jumlah waktu job dari 30 run adalah 88.763 detik (sekitar 24,7 jam), terdiri dari run penuh 84.991 detik, dokumen 935 detik, dan tak terklasifikasi 2.837 detik. Job yang dijalankan ulang menambah sekitar 2.572 detik.
- Endpoint `timing` untuk #49818575424, #49972073272, dan #49992669834 mencatat `billable` 0 ms untuk UBUNTU dan MACOS. Ini tiga sampel metadata, bukan data tagihan.
- Ada 112 artefak dengan total 303.478.911 byte di 19 run (18 run penuh dan #49726099428). Retensinya 7 hari (`ci.yml:252,403`) dan belum ada yang kedaluwarsa saat dicek. Setiap run penuh menyimpan 6 artefak berukuran total 15,7–16,8 MB. Blob Chromium berjumlah 37 artefak (122.741.638 byte), blob WebKit 56 artefak (60.137.812 byte), dan laporan gabungan `playwright-hosted` 19 artefak (120.599.461 byte). Laporan gabungan dibuat dari blob yang sama, sehingga isinya tumpang tindih.
- Setiap run penuh punya lima job yang masing-masing memasang dependensi, menyalakan Supabase, dan membangun aplikasi sendiri. Job check membangun dua kali (`ci.yml:222,260`).
- Dari 3a8a610f ke b8eadb67, 13 commit menyentuh `.github`, `scripts/ci`, atau `turbo.json`, dan 9 berkas CI serta konfigurasi (termasuk `package.json`) bertambah 285 baris.

**Asumsi.**

- Setup berulang per run penuh sekitar 580 detik dari median 4.637 detik waktu job (sekitar 12%). Dasarnya median build 26–28 detik di 5 job, Supabase 42,5 + 61,5 + 3 × 57 detik, dan pasang browser 44 + 3 × 42 detik. Pasang browser Chromium 1280 bermedian di bawah 20 detik dan tidak dihitung. Rentang 450–750 detik memakai rentang langkah yang sama. Build kedua di langkah alamat kosong tidak dipisahkan.
- Pada 4 run yang diulang, waktu dari dibuat sampai hijau mencapai 25–52 menit. Angka ini memuat jeda manusia sebelum menekan ulang, yang tidak bisa dipisahkan dari metadata.
- **Biaya rupiah belum terukur.** Tarif dan pemakaian penagihan yang sah tidak dibaca. Listrik runner laptop, kuota Codex, dan waktu Owner juga belum diukur.

## 7. Rapor engineering 3a8a610f → b8eadb67

| Aspek | 3a8a610f | b8eadb67 | Bukti |
| --- | --- | --- | --- |
| Perilaku dan tes | Kode aplikasi sama | Kode aplikasi sama. P109 memilih tes Wallet, Pengaturan Gaji, dan CheckPoint di cabang. P111 menambah uji konflik simpan dan upgrade P55. P112 menambah cek tipe runner Playwright dan tes Edge. P115 menambah regresi pgTAP Log dua patokan | `git diff --name-only`, `ci.yml:184-189,212-217`, `checks.py:14,21-34` |
| Data dan akses | Tidak berubah | Tidak berubah, tanpa migrasi baru | `git diff --name-only` |
| Struktur | Impor relatif ke Domain sudah ada | Sama, 63 berkas Web memintas `exports` | §2 |
| Kebersihan | 844 Markdown dan 3.509 jalur gambar | 865 Markdown dan gambar yang sama | §1 |
| Biaya | #49818575424: 1.933 detik tunggu, 4.963 detik job | #49972073272: 1.401 detik tunggu, 5.098 detik job | Satu sampel di tiap sisi, tidak dibaca sebagai tren |

Rapor tidak memakai skor karena buktinya tidak setara. Ukuran besar, jalur ganda, dan celah bukti di atas belum tentu bug.

## 8. Kandidat lanjutan

Urutan memakai manfaat operasional, biaya total, lalu risiko kehilangan bukti. Semua kandidat butuh brief dan Lock sendiri.

| # | Kandidat | Dampak | Biaya perawatan | Tes pelindung | Kriteria lulus dan gagal |
| --- | --- | --- | --- | --- | --- |
| 1 | Baca step summary Playwright dari 4 run yang diulang dan 2 run gagal, baca-saja | Memisahkan tes flaky dari masalah infrastruktur sebelum mengubah apa pun. Pengulangan menunda 25–52 menit | Kecil, tanpa kode | — | Lulus bila setiap kegagalan punya penyebab dan nama spec. Bila ringkasan tidak tersedia, laporkan batasnya |
| 2 | Ukur muatan browser dengan rancangan §3 | Patokan ukuran sebelum optimasi | Sedang, satu brief pengukuran | Aplikasi tidak diubah | Lulus bila setiap angka mencantumkan SHA, rute, browser, kondisi cache, kompresi, dan tiga ulangan |
| 3 | Kurangi setup berulang di CI, misalnya build sekali lalu dibagi ke job browser | Perkiraan hemat 450–750 detik waktu job per run penuh. Waktu tunggu hampir tidak berubah karena job berjalan paralel | Sedang, menambah artefak antar-job dan risiko hasil basi | SHA build dicocokkan, jumlah kasus Playwright per profil tetap | Lulus bila median waktu job turun minimal 5% pada minimal 10 run penuh tanpa kenaikan gagal dan jumlah kasus sama |
| 4 | Tambah awalan P102 dan P103 ke pemilih Wallet cabang (P116) | Cakupan tes cabang lebih tepat | Kecil | `scripts/ci/test_checks.py` | Lulus bila perubahan `pengaturan-wallet/` memilih kedua spec |
| 5 | Tambah ekspor Domain untuk modul yang kini diimpor relatif | Batas paket jelas | Sedang, menyentuh 63 berkas Web | typecheck, tes Domain, build | Lulus bila Web tidak lagi mengimpor `packages/domain/src` secara relatif dan hasil build setara |
| 6 | Periksa fontsource DM Sans dan Inter di CSS hasil build | Kecil, ukuran instalasi | Kecil | build dan `tests/gaya.spec.ts` | Lulus bila CSS hasil tidak memuat keduanya sebelum deklarasi dihapus |
| 7 | Persingkat retensi blob setelah laporan digabung | Sekitar 183 MB per 7 hari, nilai rupiah belum terukur | Kecil | Laporan gabungan tetap ada | Prioritas rendah karena bukti per shard bisa hilang |
| 8 | Tinjau 283 jalur gambar tanpa rujukan | Tidak mengecilkan riwayat atau clone | Sedang | — | Paling rendah. Risiko kehilangan bukti tinggi, sehingga penghapusan tidak disarankan |

## 9. Sisa untuk PM

- Belum terukur: ukuran transfer clone, muatan per rute, header HTTP Cloudflare, ukuran `out/` dan `aset-pdf`, hit/miss cache pnpm, Turbo, dan data CK, penyebab pengulangan, serta biaya rupiah.
- Kandidat §8 menunggu brief dan Lock sendiri.
- P117 tidak mengubah aplikasi, tes, skema, migrasi, dependensi, lockfile, workflow, UI, akses, data, Staging, maupun Production.
