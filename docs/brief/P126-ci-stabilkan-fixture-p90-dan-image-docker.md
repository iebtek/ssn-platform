# P126 · CI: stabilkan fixture P90 dan unduhan image Docker

**Tujuan:** Membuat CI cabang dan `main` lebih stabil saat menjalankan fixture P90 dan menyiapkan image Supabase, supaya hasil tes tetap dapat dinilai dari asersi dan pemeriksaannya. Tugas ini tidak mengubah perilaku aplikasi, tampilan, aturan bisnis, data, hak akses, atau biaya.

**Status:** Locked. Tugas teknis CI/tes ini sudah di-LOCK Owner pada 19 Des 2026 dan berjalan tanpa Production.
**Dependensi:** Tidak ada.

## Latar belakang terverifikasi

### Fakta dari kode

- `.github/workflows/ci.yml:205-208` menjalankan `scripts/data-contoh/test_p90.py`, dan langkah browser menjalankan tes `tests/p90-data-contoh.spec.ts` pada proyek Chromium/WebKit.
- `tests/p90-data-contoh.spec.ts:157-184` membuka satu sesi `psql` yang memegang advisory lock `pg_advisory_lock(90000, 1)` selama pengisian, pemeriksaan layar, dan penghapusan fixture P90. Pengisian dan penghapusan memakai koneksi `docker exec` yang dibuat di baris 158-167 dan 177-182.
- `scripts/data-contoh/p90_kunci.sql:1-5` memakai `NOWAIT` untuk mengambil kunci tabel. Daftarnya mencakup `hrd.kerusakan` dan `public.undangan`.
- `scripts/data-contoh/test_p90.py:139-147` menjalankan SQL fixture melalui `docker exec ... psql` dan menggagalkan asersi bila perintah database gagal. Fixture P90 dibentuk pada `scripts/data-contoh/test_p90.py:153-165`.
- `scripts/lokal/image-edge.mjs:10-25` memanggil `docker pull public.ecr.aws/supabase/edge-runtime:<versi>` bila image belum ada. Helper itu sekarang hanya mencoba unduhan kedua kali setelah percobaan pertama gagal.

### Fakta dari log CI

- Run **50226393631**, SHA `54bdcfaadd68282ce8bf6dcb547b28dbc0973fcb`, selesai `failure`. Job `WebKit (3/3)` gagal pada langkah `Uji browser sesuai profil dan cakupan`. Log pada 2026-12-18 04:42:58–04:42:59 UTC memuat `toomanyrequests: Rate exceeded`, pesan `Unduhan image Edge Runtime belum selesai. Mencoba sekali lagi.`, lalu `Error: Command failed: docker pull public.ecr.aws/supabase/edge-runtime:v1.79.5`.
- Pada run **50226393631**, job `WebKit (2/3)`, `Chromium (1280)`, dan `check` sukses. Job `WebKit (1/3)` gagal karena `Test timeout of 120000ms exceeded` pada skenario P123, bukan karena pesan `toomanyrequests` yang sama.
- Run **50179597081**, job `WebKit (1/3)`, juga memuat beberapa `toomanyrequests: Rate exceeded` saat menyiapkan image `public.ecr.aws/supabase/*`. Ini menjadi run tambahan yang lebih jelas untuk gejala pembatasan registry.
- Run **50229378711**, SHA `6a36e3377b06f05b9ea1242acf69b74cf6ce164f`, berstatus `cancelled`. Metadata job menunjukkan `check` dibatalkan pada langkah `Jalankan Supabase lokal dan terapkan migrasi`, sebelum langkah fixture P90 berjalan. Log job yang dibutuhkan untuk memverifikasi pesan kunci tidak tersedia melalui GitHub, sehingga run ini tidak dipakai sebagai bukti gejala.
- Pada log yang dapat diakses untuk run 50226393631, 50179597081, 50189892406, 50199906471, dan 50263016804, saya tidak menemukan kutipan `could not obtain lock on public.undangan` atau `could not obtain lock on hrd.kerusakan`. Catatan `QA-P123.md` menyebut pesan tersebut pada pemeriksaan sebelumnya, tetapi kecocokan pesan dengan run yang disebut kartu belum dapat dipastikan dari log run yang tersedia.

### Dugaan akar masalah

- Pemakaian `NOWAIT` pada `p90_kunci.sql` membuat fixture berhenti ketika transaksi lain masih memegang salah satu tabel yang sama. Advisory lock di `tests/p90-data-contoh.spec.ts:157-165` hanya mengatur satu proses tes P90 dan belum membuktikan bahwa fixture lain yang berbagi database memakai koordinasi yang sama. Ini dugaan berdasarkan struktur kode, bukan pesan galat yang berhasil dicocokkan ke run tertentu.
- Banyak job hosted menyiapkan Supabase secara bersamaan dan helper image hanya memiliki satu percobaan ulang. Kombinasi itu diduga memperbesar peluang registry publik menjawab `toomanyrequests`. Fakta rate limit terverifikasi dari log, sedangkan hubungan sebab-akibat dengan jumlah job belum terukur.

## Yang dibuat

1. **Satu commit untuk fixture P90, diawali diagnosis.** Pesan `could not obtain lock on public.undangan` dan `hrd.kerusakan` belum terbukti di log CI mana pun yang bisa diakses (hanya tercatat di `QA-P123.md`). Langkah pertama: cari bukti nyata, yaitu jalankan ulang CI cabang ini atau cari di run lain yang log-nya tersedia, dan catat run, job, serta kutipan pesan di DEV-P126. Bila gejala terbukti, perbaiki koordinasi kunci fixture P90 agar tes yang berbagi database tidak saling menunggu atau gagal mengambil kunci. Bila gejala tidak bisa dibuktikan setelah dua upaya, jangan mengubah berkas tes P90: catat di DEV/QA dan laporkan ke Orchestrator, lalu lanjutkan butir 2. Pertahankan semua asersi hasil, pemeriksaan `NOWAIT` yang memang menjadi bagian dari pengaman, dan cakupan tes. Jangan melonggarkan atau menghapus asersi.
2. **Satu commit untuk ketahanan unduhan image Docker.** Tambahkan percobaan ulang dengan jeda terbatas dan/atau gunakan cache atau login registry yang sudah tersedia. Jangan membuat akun, kunci, atau rahasia baru. Jangan mengubah nama image atau versinya. Perubahan workflow hanya boleh menangani kegagalan unduhan image dan harus tetap membuat kegagalan akhir terlihat bila seluruh percobaan habis.
3. **Satu commit untuk bukti.** Buat `docs/modul/qa-bersama/DEV-P126.md` dan `docs/modul/qa-bersama/QA-P126.md` yang berisi kondisi sebelum dan sesudah, run CI yang diperiksa, gejala yang benar-benar muncul, hasil uji lokal, dan hasil CI cabang.

## Tidak termasuk

- Kode aplikasi, migrasi, perubahan perilaku, tampilan, aturan bisnis, data, hak akses, atau biaya.
- Melonggarkan, menonaktifkan, melewati, atau menghapus pemeriksaan maupun asersi.
- Membagi Chromium menjadi shard.
- Mengganti image Docker atau versi image.
- Membuat akun, login registry baru, kunci, token, atau rahasia baru.
- Production dan data Production.

## Berkas bersama yang boleh disentuh

- `.github/workflows/ci.yml`, hanya untuk butir 2 dan hanya pada langkah yang terkait ketahanan unduhan image Docker.
- Berkas tes P90 yang ditemukan, yaitu `tests/p90-data-contoh.spec.ts`, `scripts/data-contoh/test_p90.py`, dan `scripts/data-contoh/p90_kunci.sql`, hanya untuk butir 1.
- `scripts/lokal/image-edge.mjs` bila perbaikan butir 2 membutuhkan helper unduhan yang sudah dipakai workflow.
- `docs/modul/qa-bersama/DEV-P126.md` dan `docs/modul/qa-bersama/QA-P126.md` untuk butir 3.

## Kriteria selesai

- Setiap butir pada bagian Yang dibuat selesai dalam satu commit terpisah dan seluruh perubahan hanya berada pada berkas yang diizinkan.
- CI cabang hijau pada SHA kepala, termasuk `check`, `Chromium (1280)`, dan seluruh job WebKit yang dijalankan.
- Ada tiga run CI berurutan pada SHA atau rangkaian SHA tugas yang tidak mengalami dua gejala tersebut. Bila fixture atau rate limit terjadi karena sebab luar setelah perbaikan, DEV/QA mencatat run, pesan, job, dan sebab luar apa adanya tanpa menyamarkan kegagalan.
- Tidak ada asersi yang dilonggarkan atau dihapus. Tidak ada image atau versi image yang diganti.
- DEV-P126.md dan QA-P126.md terisi dengan kondisi sebelum/sesudah, bukti run, dan batas verifikasi.

## Cara uji Owner

- Tidak ada uji layar atau uji Production.
- Periksa diff dan pastikan hanya berkas pada daftar Berkas bersama yang boleh disentuh yang berubah.
- Periksa bahwa semua asersi tes P90 tetap ada dan CI cabang hijau pada SHA kepala.
- Periksa tiga run CI berurutan. Pada setiap run, pastikan tidak ada `could not obtain lock` untuk `public.undangan` atau `hrd.kerusakan` dan tidak ada `toomanyrequests` saat unduhan image Docker, atau pastikan DEV/QA mencatat bukti sebab luar bila registry memang sedang membatasi unduhan.

Ikuti `AGENTS.md`. Jangan mencetak isi `.env`, kunci, token, rahasia, atau data pribadi. Jangan menyentuh checkout akar `/Users/iebtek/Documents/claude-project/ssn-platform`.
