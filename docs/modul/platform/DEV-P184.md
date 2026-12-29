# DEV P184 · Mesin tes CI untuk UT-1 dan UT-2

## Cakupan

Perubahan hanya menyentuh skrip tes CI dan tes unit skrip. Aplikasi, migrasi, asersi, batas waktu, dan jumlah retry tes tidak diubah. P183 dan P182-A tersedia sebagai cabang pendahulu, tetapi peluncuran CI cabang tetap menunggu orchestrator.

## UT-1 · Supabase gagal menyala

`pnpm jalur start` sekarang membungkus penyalaan dengan `jalankanMulaiCI`. Hanya saat `GITHUB_ACTIONS=true`, kegagalan pertama dicatat ke log, Supabase dibersihkan memakai `supabase stop --project-id ... --no-backup`, lalu penyalaan diulang tepat sekali. Kegagalan pembersihan dicatat dan percobaan kedua tetap dijalankan. Di luar CI alur lama tetap dipakai.

Tes unit di `scripts/lokal/port.test.mjs` membuktikan urutan penyalaan, pembersihan, dan satu percobaan ulang, serta membuktikan lokal tidak mengulang. Tidak ada tes browser atau tes database yang diulang.

## UT-2 · Diagnosis P90

Run CI `#52347163613` tidak dapat diambil dari sesi ini. `gh run view` gagal tersambung ke GitHub API, dan pencarian publik tidak menemukan run tersebut. Karena itu bukti run asli belum tersedia.

Pemeriksaan sumber menunjukkan dugaan belum terbukti.

- `tests/p90-data-contoh.spec.ts` menunggu lock transaksi pada `public.profil` dan `public.undangan`, lalu menjalankan fixture P90. Tidak ada pematian cron di sana.
- `tests/p92-periode-gaji.mjs` memang mematikan semua job aktif, menunggu job yang sedang berjalan, dan memulihkannya di akhir. Pola itu sesuai untuk P92 yang memang diuji terhadap penjadwal Berkah.
- Migrasi menjadwalkan `hrd-kunci-voucher-berkah` untuk fungsi Berkah yang memakai advisory lock `152612150056` dan memperbarui data bonus. Pencarian migrasi tidak menemukan cron yang menulis `hrd.log_checkpoint`.
- Cron retensi logistik membaca data foto terkait `hrd.log_checkpoint`, tetapi fungsi itu menjalankan pekerjaan retensi dan tidak menunjukkan penulisan baris checkpoint.
- P90 sendiri memiliki `p90_kunci.sql` yang sengaja mengunci `hrd.log_checkpoint` dengan `NOWAIT` untuk pemeriksaan fixture. Ini adalah lock dari tes, bukan bukti penjadwal.

Dengan bukti yang tersedia, UT-2 tidak mengubah `tests/p90-data-contoh.spec.ts`. Mematikan cron tanpa bukti akan menyembunyikan penyebab dan mengubah kondisi tes.

## Berkas yang harus ikut berubah

- `scripts/lokal/jalur.mjs`
- `scripts/lokal/mulai-ci.mjs`
- `scripts/lokal/port.test.mjs`
- `docs/modul/platform/DEV-P184.md`
- `docs/modul/platform/QA-P184.md`

## Sisa untuk PM

- Jalankan CI cabang `codex/p184` dan lampirkan log langkah `Supabase start` untuk membuktikan retry UT-1 di runner.
- Ambil log run `#52347163613` atau run 26 dan 27 Desember. Bila ada bukti job penjadwal memegang lock `hrd.log_checkpoint`, lanjutkan perubahan UT-2 dengan pola P92 dalam commit terpisah.

## Pembaruan UT-2 · bukti CI tambahan

Log CI yang sekarang tersedia mengubah diagnosis sebelumnya.

- Run 26 Des (`52060070481`) gagal pada `hrd.log_checkpoint` di `tests/p90-data-contoh.spec.ts:202`.
- Run 27 Des (`51875169433`) gagal pada `public.undangan` di baris yang sama.
- Run P182-A `#52406346626`, job `162107196610`, gagal pada `public.undangan` di baris 202. Percobaan berikutnya mencapai baris 187 dan menerima `sudah_lengkap`, karena percobaan pertama sudah berhasil mengisi fixture sebelum cleanup gagal.
- Run `#52347163613` memperlihatkan pola yang sama pada `public.undangan`. Retry menerima `sudah_lengkap`, bukan `terisi`.

Pola ini membuktikan lock kompetitif pada database CI dan cleanup P90 yang tidak selesai ketika lock diambil tes lain. Pola ini tidak membuktikan bahwa `pg_cron` atau penjadwal memegang lock `hrd.log_checkpoint`. Run 26 hanya membuktikan tabel itu sedang terkunci saat `NOWAIT` dijalankan. Run 27 dan P182-A juga menunjukkan tabel identitas yang berbeda, sehingga penyebabnya bukan satu penjadwal khusus `hrd.log_checkpoint`.

Tidak ada perubahan kode UT-2. Menambah cron-off, retry cleanup, atau menerima `sudah_lengkap` akan mengubah kondisi/asersi tanpa identitas pemegang lock. Perbaikan isolasi masih menunggu bukti tes pesaing atau snapshot `pg_locks` saat gagal.
