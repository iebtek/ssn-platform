# QA-P169-B

## Bukti yang dijalankan

- `git diff --check` lulus setelah setiap kelompok perubahan.
- Pemeriksaan kode menemukan perubahan hanya pada lima layar unggah, satu textarea bersama, satu layar galat, dan Design Hub.
- Commit terpisah tersedia untuk empat butir brief.
- TypeScript domain, db, UI, dan aplikasi web lulus.
- Lint penuh lulus dengan tiga warning lama di `docs/`, tanpa error.
- Test Turbo lulus dengan 3 task, 440 test domain lulus dengan 2 skip, dan test web lulus.
- Build jalur 4 lulus.
- Playwright P163 lulus 18/18 pada Chromium 360 dan 1280. Tes ukuran, fokus, textarea, dan mode terang/gelap lulus 4/4.
- Playwright P76 Omzet lulus 2/2. Playwright P119 pemilih bukti Bayar lulus 2/2 pada 360 dan 1280.
- Screenshot P163 dan P165 tersimpan di `docs/modul/ui/qa-screenshot/p169-b/`.
- Saat mereproduksi CI 51985510131, fixture `p14b-nota-fixture.ts` menerima HTTP 503 ketika Storage API lokal tidak aktif. Setelah Storage API lokal diaktifkan, P147 dan P14a lulus 26/26 pada Chromium 1280 dan WebKit 360. Penyebab CI tersebut belum dikonfirmasi dari log job.
- Log CI 51990468533 menunjukkan input QRIS kehilangan label, tes Maintenance masih memilih label lama, dan Data Pembeli menampilkan dua alert Telepon. Pemilih QRIS diberi label kembali, fixture Maintenance memakai label baru, dan pesan Telepon tampil sekali di bawah isian.
- Uji ulang P14c-2, P36, P8f, dan kedua kasus P91 lulus 15/15 pada Chromium 360, Chromium 1280, dan WebKit 360. Navigasi Penjualan P8c lulus 1/1 saat diulang di WebKit 360.

## Kriteria

- Pemilih berkas diuji melalui P163, P76, dan P119. Unggah QRIS serta unggah laporan dan hasil pengerjaan Maintenance juga lulus lewat P14c-2, P36, dan P91. Foto Nota, Foto QC, dan Foto Stok Terbuang belum diperiksa satu per satu sebagai bagian QA brief.
- Textarea minimum 92 px, padding 9 px 11 px, dan placeholder contoh: **lulus** lewat typecheck, build, dan tes P163 pada terang/gelap.
- Pesan galat di bawah isian, `aria-describedby`, `aria-invalid`, dan mode gelap: **lulus untuk Data Karyawan dan Data Pembeli**. Galat umum simpan/muat tetap di tempat semula. Layar lain yang tidak memiliki galat per isian belum dibuktikan.
- Design Hub untuk tiga pola: **lulus**. Bagian `unggah-keterangan-galat` ditambahkan pada `index.html`.

## Asersi tes

Asersi P163 beralih dari placeholder `Tuliskan penjelasan singkat…` ke `Contoh: Sakit dan perlu istirahat di rumah…`. P36, P91 alur 4, dan P91 tugas Owner memilih `Pilih foto` menggantikan `Tambah foto`. P14c-2 mencocokkan label input `Foto QRIS` secara persis. P8f tetap memeriksa satu alert dan menambah pemeriksaan `aria-invalid` serta deskripsi yang dibaca pembaca layar.

## Belum terbukti

Perangkat iPhone asli belum diuji. Pada tes P9i sebelumnya, Chromium 360 sempat menemukan dua tombol `Tambah pembeli`, sementara Chromium 1280 lulus. Tes P163 awal lulus setelah build diulang dengan konfigurasi jalur 4.

Hasil CI sesudah perbaikan masih menunggu putaran berikutnya.
