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
