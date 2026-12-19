# DEV-P129 · Stabilisasi CI P90 dan P123

## Lingkup

- Perubahan hanya pada `tests/p90-data-contoh.spec.ts` dan `tests/p123-segmen-terpilih.spec.ts`.
- Tidak ada perubahan aplikasi, migrasi, SQL fixture bersama, workflow, hak akses, timeout Playwright, atau konfigurasi keamanan.
- Jalur uji lokal yang dipakai adalah jalur 4. Database lokal sempat di-reset untuk reproduksi.

## Diagnosis dan perbaikan P90

CI awal gagal saat `kelola("isi")` mengambil kunci `public.profil` atau `public.undangan`. Transaksi pesaingnya belum dapat diidentifikasi dari worktree ini. Pola gagal terjadi saat persiapan data contoh berjalan bersamaan dengan transaksi lain yang menyentuh tabel identitas. Pengaman pengisian tetap memakai `LOCK TABLE ... NOWAIT` dari `scripts/data-contoh/p90_kunci.sql`.

Tes sekarang menunggu paling lama 3 detik sampai lock transaksi pada dua tabel identitas selesai, lalu menjalankan mutasi P90 sekali. Penantian hanya membaca `pg_locks`. Bila lock tetap ada, `kelola` tetap menerima kegagalan `NOWAIT` sehingga kegagalan berkepanjangan tidak disamarkan. Penantian yang sama dipakai sebelum pembersihan.

## Diagnosis dan perbaikan P123

Tes lama membuat tugas pada tanggal rute lalu memindahkannya ke tanggal hari ini tanpa memeriksa apakah hari itu punya rute. Pada 19 Desember 2026, hari Sabtu tidak memiliki rute rutin. Aplikasi memberi status `Perlu atur ulang`, sehingga aksi `Tidak bisa diambil` memang tidak tersedia.

Tes sekarang memindahkan tugas ke rute valid yang sudah lewat, mengikuti pola P38. Pemeriksaan visibilitas kotak cari dan aksi dilakukan sebelum interaksi dialog. Alur tetap dimulai dari tautan tugas Logistik.

## Commit per butir

- Butir P90: commit pertama setelah pemeriksaan lint dan diff.
- Butir P123: commit kedua setelah pemeriksaan lint dan diff.

## Bukti uji

- Typecheck, lint, test, dan build proyek lulus melalui shim lokal karena binary `pnpm` tidak tersedia di PATH.
- E2E dua spec berjalan 42/42 lulus pada Chromium 360, Chromium 1280, dan WebKit 360 di Supabase lokal jalur 4.

## Sisa untuk PM

- CI cabang tiga kali berurutan dan uji penuh main belum bisa diverifikasi dari worktree ini. PM menjalankan pemeriksaan CI setelah push sesuai kriteria brief.
- Reset jalur 4 sempat melaporkan kegagalan seed lama saat memanggil `ck_simpan_po` tanpa peran Purchasing. E2E tetap berjalan dan lulus setelah build lokal.
