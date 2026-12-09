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
