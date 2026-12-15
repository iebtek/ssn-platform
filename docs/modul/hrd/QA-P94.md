# QA P94 · Checkpoint Logistik di WebKit 360

## 1–3. Reproduksi, sebab, dan perbaikan

- **Uji pembanding lokal.** Tiga kasus asli lulus 36/36 pada WebKit 360, masing-masing 12 kali tanpa retry. Shard pertama dihentikan setelah diketahui PostgreSQL jalur 2 memulihkan cadangan sampai migrasi 09002. Hasil parsialnya 221 lulus, 3 gagal, 1 dilewati, dan 97 belum berjalan. Kegagalan berada pada tiga tes integrasi P90/P91. Baseline diulang setelah menerapkan migrasi repo sampai 09117 pada jalur 2 tanpa reset.
- **Sebab paling mungkin.** Pada build awal, pengiriman tunggal saat koneksi stabil menampilkan catatan resmi dengan dua pembacaan data. Dua percobaan dengan koneksi putus dan kembali saat jawaban masih ditahan sama-sama hanya membaca sekali. Penolakan terlihat, catatan resmi belum tampil. Uji lokal membuktikan cacat ini pada urutan yang sengaja dibuat. Urutan yang memicu kegagalan asli di runner GitHub belum terverifikasi.
- **Perbaikan teruji.** Chromium 360 lulus 10/10 dengan `pnpm test:e2e:cepat`. Chromium 1280 dan WebKit 360 masing-masing lulus 10/10. Kedua berkas yang diuji adalah `tests/p91-alur4.spec.ts` dan `tests/p91-checkpoint-aman.spec.ts`. Typecheck, lint, tes unit, dan build lulus. Lint mencatat 3 peringatan lama di referensi dokumentasi. Tes unit mencatat 401 lulus dan 2 dilewati.

## 4. Dua kasus goyah

| Kasus | Gejala yang dilaporkan PM | Build awal | Build perbaikan |
| --- | --- | ---: | ---: |
| Pemilih jam, `p91-alur4.spec.ts:76` | Pilihan tidak seluruhnya berada di kotak gulir, lalu lulus pada retry CI | 12/12 | 12/12 |
| Kiriman baru saat antrean lama berjalan, `p91-checkpoint-aman.spec.ts:211` (sebelumnya 182) | Gagal sekali, lalu lulus pada retry CI | 12/12 | 12/12 |

Kedua pengulangan memakai WebKit 360 dengan tiga worker dan tanpa retry. Sumber kegagalan dua kasus pada runner GitHub belum terbukti. Kedua badan tes dipertahankan.

## 5. Bukti sebab-akibat dan shard penuh

Tes regresi baru gagal **3/3** di build lama pada kondisi terkendali. Ketiganya sudah menerima pesan penolakan, lalu gagal karena baris resmi belum tampil. Pada build perbaikan, tes tersebut lulus **12/12** di WebKit 360. Tes mengecek kiriman offline benar terjadi, penolakan tampil, catatan resmi tampil, dan dokumen utama tidak dimuat ulang.

Ketiga putaran yang lengkap memakai WebKit 360, jalur 2, mode contoh untuk layanan lokal, tiga worker, dan tanpa retry. Filter dan pembagian shard mengikuti CI. Perintahnya `CI=true node scripts/lokal/jalur.mjs test --grep-invert 'alamat kosong' --project=webkit-360 --shard 3/3 --workers=3 --retries=0 --reporter=line`.

| Putaran | Lulus | Gagal | Dilewati |
| --- | ---: | ---: | ---: |
| Sebelum perbaikan, skema lengkap | 319 | 0 | 3 |
| Sesudah perbaikan 1 | 319 | 0 | 3 |
| Sesudah perbaikan 2 | 319 | 0 | 3 |

## Belum terbukti

CI cabang di runner GitHub dan CI main setelah gabung, urutan persis yang memicu kegagalan asli di GitHub, serta penyebab dua kegagalan sesaat. Browser lokal memakai data sintetis. iPhone fisik dan login Google sungguhan belum diuji.
