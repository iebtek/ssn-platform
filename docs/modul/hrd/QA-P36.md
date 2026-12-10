# QA P36 — Maintenance

Pengujian memakai data fiktif dan Supabase lokal jalur 1. Tangkapan aplikasi diambil dari hasil build statis dalam mode terang. Setiap banding menampilkan bingkai mockup Owner di kiri dan aplikasi di kanan.

## Bukti perilaku

| Kriteria | Pemeriksaan |
| --- | --- |
| Lapor sampai verifikasi ulang | `p36-maintenance.spec.ts` memakai foto di Storage lokal, alur Crew → Manager → Logistik → Manager, draf tanpa tombol Mulai, Batal dan Lanjut mengubah, pengembalian beralasan, penyelesaian ulang, dan koreksi. |
| Hak akses | SQL memeriksa Crew pada outlet sendiri, penolakan outlet lain dan HRD, akses Logistik setelah Valid, serta pembatasan snapshot ke Owner. Spec menu P35 mengecek akses alamat langsung dari akun peran berbeda. |
| Nominal, SLA, dan lintas bulan | Tes domain memeriksa enam tarif Sendiri/Vendor, catatan nominal manual, status akhir, pembulatan pokok, serta hitungan lintas bulan. SQL memeriksa tunjangan Rp0 dan snapshot yang tetap. Browser memastikan laporan terlambat menampilkan Rp0. |
| Verifikasi massal | SQL memeriksa dua baris sah dan pembatalan transaksi bila ada baris yang tidak memenuhi syarat. Browser memeriksa bilah pemilihan dan alasan wajib saat Belum sesuai. |
| Pemberitahuan | SQL memeriksa penerima Owner, Manager, Logistik. Browser memeriksa pembukaan detail dari lonceng pada halaman yang sama. Klik modifier dan tengah membuka tab di Chromium. Di WebKit headless keduanya tidak membuka tab, sehingga pemeriksaan WebKit mencakup klik biasa dan pembukaan alamat yang dipakai tab baru. |
| Centang semua saat memuat | Browser menahan hasil daftar dan memeriksa bahwa centang nonaktif tanpa pemicu tooltip. Sesudah respons kosong, tooltip menjelaskan hasil kosong. |
| Retensi 60 hari | SQL membuktikan batas usia, penolakan akses klien ke daftar global, dan jadwal per jam. Tes worker membuktikan otorisasi, permintaan hapus ke Storage API dan penanganan kegagalan. |

Typecheck, lint, unit dan build statis Webpack lulus. Lint mencatat dua peringatan lama pada `hrd-review.js`. Unit monorepo mencatat 346 lulus dan 2 dilewati, ditambah 4 tes Node untuk retensi dan pemilihan semua. Database kosong menerapkan 111 migrasi secara berurutan. Seluruh 2.188 asersi SQL dari 57 berkas lulus, termasuk 45 asersi Maintenance. Pemeriksaan konkurensi Faktur dan antrean Wallet tiruan juga lulus dari klon database lokal.

Playwright mencatat 16 skenario Maintenance dan lonceng lulus pada Chromium 360/1280 dan WebKit 360. Regresi akses, keseragaman daftar serta kartu lama menambah 99 skenario lulus. Enam skenario dilewati sesuai profil atau mode tangkapan, termasuk dua klik native di WebKit headless. Putaran awal menangkap keterbatasan klik tengah WebKit saat menunggu tab, dan kasus alamat tujuan tetap lulus pada putaran akhir. Tabel ringkasan HP bergeser secara horizontal dengan pergeseran kolom pertama dan Aksi maksimal 1 px.

## Acuan layar

| Keadaan | 360 px | 1280 px |
| --- | --- | --- |
| Lapor kerusakan | [Banding](qa-screenshot/p36/banding-lapor-360.png) | [Banding](qa-screenshot/p36/banding-lapor-1280.png) |
| Ringkasan tertutup | [Banding](qa-screenshot/p36/banding-mtKartuTutup-360.png) | [Banding](qa-screenshot/p36/banding-mtKartuTutup-1280.png) |
| Tab Perlu validasi terbuka | [Banding](qa-screenshot/p36/banding-mtKartuValidasi-360.png) | [Banding](qa-screenshot/p36/banding-mtKartuValidasi-1280.png) |
| Tab Perlu verifikasi terbuka dan pilihan massal | [Banding](qa-screenshot/p36/banding-mtValidasi-360.png) | [Banding](qa-screenshot/p36/banding-mtValidasi-1280.png) |
| Detail validasi | [Banding](qa-screenshot/p36/banding-mtDet1-360.png) | [Banding](qa-screenshot/p36/banding-mtDet1-1280.png) |
| Detail verifikasi | [Banding](qa-screenshot/p36/banding-mtDet2-360.png) | [Banding](qa-screenshot/p36/banding-mtDet2-1280.png) |
| Alasan Belum sesuai | [Banding](qa-screenshot/p36/banding-mtTolak-360.png) | [Banding](qa-screenshot/p36/banding-mtTolak-1280.png) |
| Koreksi status | [Banding](qa-screenshot/p36/banding-mtKoreksi-360.png) | [Banding](qa-screenshot/p36/banding-mtKoreksi-1280.png) |
| Tugas maintenance | [Banding](qa-screenshot/p36/banding-mtTugas-360.png) | [Banding](qa-screenshot/p36/banding-mtTugas-1280.png) |
| Tab Tunjangan terbuka | [Banding](qa-screenshot/p36/banding-mtTunjangan-360.png) | [Banding](qa-screenshot/p36/banding-mtTunjangan-1280.png) |
| Detail tugas baru | [Banding](qa-screenshot/p36/banding-mtDet0-360.png) | [Banding](qa-screenshot/p36/banding-mtDet0-1280.png) |
| Detail setelah Simpan draf | [Banding](qa-screenshot/p36/banding-mtDet3-360.png) | [Banding](qa-screenshot/p36/banding-mtDet3-1280.png) |
| Detail setelah dikembalikan | [Banding](qa-screenshot/p36/banding-mtDet4-360.png) | [Banding](qa-screenshot/p36/banding-mtDet4-1280.png) |

Pada HP, kolom Status mengikuti aturan bersama dan ditempatkan setelah Nomor. Aksi menempel di kanan. Tabel digeser di [bukti terpisah](qa-screenshot/p36/mtKartuVerifikasi-geser-360.png). Beberapa tangkapan formulir diperpanjang secara vertikal agar judul dan bilah aksi terlihat pada lebar yang sama. Di aplikasi, jarak kartu dan formulir, ikon, bilah keputusan massal, dan sel aksi memakai komponen yang sama dengan CK. Foto laporan dibuka lewat tombol. Tab Tunjangan tetap menampilkan daftar utama di bawahnya, serta pokok dan skor pada legenda. Isi foto, nomor, dan nominal berasal dari alur uji lokal sehingga berbeda dari contoh mockup.

## Batas bukti

Kamera HP fisik, pemasangan worker retensi pada lingkungan terpasang, login Google sungguhan, serta verifikasi Owner di Staging belum diuji. GPS dan Wallet di luar P36. Pemantau menjalankan CI setelah push.

## Uji ulang setelah tinjauan kedua

- SQL mengikuti laporan dari **Terverifikasi** ke koreksi **Belum selesai**, Simpan draf **Ditangani**, hasil baru **Perlu verifikasi**, lalu keputusan baru. Draf tidak membawa jam selesai atau persetujuan sebelumnya.
- SQL tetap membuktikan koreksi audit sebelum Final. Sesudah Final, validasi pada batas hari WIB, koreksi, dan verifikasi mendapat pesan **Bulan … sudah dikunci.** tanpa mengubah status. Snapshot tetap sama.
- SQL memeriksa nominal negatif, tidak terbaca, dan melewati batas integer. Kasus nominal valid tanpa catatan tetap diperiksa tersendiri. Playwright mengisi nominal melewati batas dengan catatan sudah terisi, memeriksa pesan dan tombol Simpan nonaktif, lalu mengoreksi nominal dan meneruskan alur.
- Pembuatan database dari nol dan seluruh `supabase test db` lulus 2.209 asersi dari 57 berkas, termasuk 66 asersi Maintenance. Typecheck, lint, unit dan empat tes Node juga lulus. Lint masih mencatat dua peringatan lama pada `hrd-review.js`.
- `scripts/ck/uji-bersamaan.mjs` lulus pada klon kosong. Dua Faktur bersamaan menghasilkan saldo 75 dari 70, dan pemeriksaan antrean Wallet menggunakan respons tiruan.
- Build statis Webpack lulus. `p36-maintenance.spec.ts` lulus 6/6 di Chromium 360, Chromium 1280, dan WebKit 360, termasuk cek nominal di form.

## Uji ulang CI 48428205491

- Penjaga bilah lulus 6/6 untuk validasi Maintenance, pengerjaan Logistik, dan Lapor kerusakan di 360/1280. Toleransi jarak tetap 1 px.
- Spec P21f, P35, dan P36 lulus 37 skenario di tiga profil. Dua gestur tab baru WebKit headless dilewati seperti sebelumnya. Cek fokus tabel berjalan saat RPC ditahan dan sesudah hasil kosong diterima.
- CI mencatat 167 skenario belum sempat berjalan ketika batas total 45 menit tercapai. Alur P11l/P11o untuk Owner, Manager, dan Inventory lulus di WebKit lokal. Audit akses Owner dan komposisi Acuan Packing lulus masing-masing 2/2 pada build perbaikan. Penyebab komposisi kosong di CI belum terkonfirmasi, sehingga cek P11c tetap dipertahankan.
- Skenario dua permintaan CK yang masing-masing melewati 15 detik lulus di Chromium 1280 dalam 31,8 detik. Typecheck, lint, unit, dan build Webpack lulus. Dua peringatan lint lama pada `hrd-review.js` masih tercatat.

## Uji ulang CI 48442593005

CI mencapai batas total 45 menit dengan 54 skenario belum berjalan. Kegagalan akhir yang dilaporkan adalah komposisi Packing kosong di WebKit. Skenario akses Acuan Inventory masih menunggu baris bahan dan skenario Pembeli kehilangan respons saat run berakhir.

Di jalur 1, 2.000 bahan dan saldo fiktif mereproduksi kegagalan Owner pada Komposisi setelah muat ulang. Skenario Inventory lulus tetapi memerlukan 28 detik. Pada 2.027 saldo yang sama sebagai Inventory, median tiga kali `EXPLAIN (ANALYZE, BUFFERS, TIMING OFF)` untuk 500 baris pertama turun dari 3.998,911 ms menjadi 6,500 ms. Rencana sesudah menunjukkan `InitPlan` untuk kedua izin.

Tes SQL akses view lulus 52/52, termasuk baris saldo bagi peran CK, nol baris bagi peran lain, dan `NULL` untuk harga ketika hanya izin melihat harga dimatikan di dalam transaksi tes. Seluruh 2.223 asersi SQL dari 57 berkas lulus setelah migrasi dijalankan dari database kosong. Supabase jalur 1 sudah dimatikan.

Seluruh spec P11c lulus 15/15 di Chromium 360, Chromium 1280, dan WebKit 360 dengan bahan tambahan yang sama. Di WebKit, skenario Owner lulus dalam 27,5 detik dan Inventory dalam 5,3 detik. Typecheck, lint, unit, dan build statis lulus.

Pengulangan terarah Owner dan Inventory lulus 4/4 di WebKit 360. Galat `Response has been disposed` pada Pembeli juga muncul pada tes lokal sebelum perbaikan. Sesudah fixture menunggu permintaan yang sedang berjalan sebelum halaman ditutup, skenario lulus 5/5 di Chromium 1280 dengan asersi yang sama.

Regresi P5, P11l, dan P11o lulus 6/6 di WebKit 360 dengan katalog besar. Total 30 skenario Playwright lulus setelah perbaikan terkait. Durasi suite CI penuh masih perlu dibuktikan.
