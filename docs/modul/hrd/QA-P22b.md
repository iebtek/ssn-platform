# QA P22b — Kartu ringkasan dan Onboarding

| Kriteria | Bukti lokal |
| --- | --- |
| Catatan SOP mengikuti buka/tutup | `p22-onboarding.spec.ts` memeriksa latar putih pada pembungkus dan panel, catatan yang baru muncul setelah dibuka, dan tautan ke Dokumen. Panah kanan memindah fokus tab. Muat ulang mengingat tab yang dipilih. |
| Kedua tab kosong | Tes yang sama memeriksa kedua tab tanpa tombol buka, tanpa catatan atau kalimat lama, dan segmen abu selebar bilah. Posisi bilah diperiksa relatif ke kartu dengan toleransi satu piksel CSS untuk pembulatan subpiksel. |
| Detail Onboarding | Tes memeriksa tautan Atur dokumen dan Lihat SPK, serta keadaan selesai dan dialog centang/batal. Tangkapan menunjukkan bulatan hijau dan pesan SOP di baris langkah. |
| Dokumen | `p22b-dokumen.spec.ts` membuktikan tombol pintas Template SPK hilang, opsi Template tetap tersedia dan tindakan Atur di baris membuka dialog. |
| Faktur | Seluruh `p13e-po-belum-difaktur.spec.ts` lulus di tiga proyek, termasuk gulir, kontras terang/gelap, aksi Buat/Lanjutkan, dan pemulihan galat. `p22b-kartu-faktur.spec.ts` memeriksa tab Perlu cek harga, tujuan aksi, catatan di tab PO, dan keadaan kosong. |

Typecheck, lint, unit, dan build Webpack lulus. Putaran Playwright mencatat 16 lulus dan dua kegagalan cek posisi karena selisih subpiksel 0,56 px. Setelah pengukuran diikat ke tepi kartu dan memakai toleransi satu piksel CSS, ulangan skenario onboarding lulus pada Chromium 360, Chromium 1280, dan WebKit 360. P22b tidak mengubah database.

## Tangkapan banding

| Keadaan | HP 360 | Laptop 1280 |
| --- | --- | --- |
| Ringkasan tertutup | [360](qa-screenshot/p22b/banding-tutup-360.png) | [1280](qa-screenshot/p22b/banding-tutup-1280.png) |
| Tab Onboarding dibuka | [360](qa-screenshot/p22b/banding-onboarding-360.png) | [1280](qa-screenshot/p22b/banding-onboarding-1280.png) |
| Tab Perlu pengganti dibuka | [360](qa-screenshot/p22b/banding-pengganti-360.png) | [1280](qa-screenshot/p22b/banding-pengganti-1280.png) |
| Tab Perlu pengganti kosong | [360](qa-screenshot/p22b/banding-kosong-360.png) | [1280](qa-screenshot/p22b/banding-kosong-1280.png) |
| Tab Perlu cek harga | [360](qa-screenshot/p22b/banding-cek-harga-360.png) | [1280](qa-screenshot/p22b/banding-cek-harga-1280.png) |
| Detail Onboarding | [360](qa-screenshot/p22b/banding-detail-360.png) | [1280](qa-screenshot/p22b/banding-detail-1280.png) |
| Langkah SOP tanpa dokumen | [360](qa-screenshot/p22b/banding-detail-sop-360.png) | [1280](qa-screenshot/p22b/banding-detail-sop-1280.png) |
| Dokumen | [360](qa-screenshot/p22b/dokumen-360.png) | [1280](qa-screenshot/p22b/dokumen-1280.png) |

Data tangkapan berasal dari fixture fiktif, sehingga jumlah dokumen dan tanggal berbeda dari mockup. Staging, akun Google sungguhan, dan iPhone fisik belum diuji.

## Ulang setelah ralat latar putih

- `p22-onboarding.spec.ts` lulus di tiga proyek. Cek memastikan pembungkus dan panel memakai warna kartu yang sama tanpa gradasi, ikon catatan berada di kiri awal teks, judul Perlu pengganti satu baris di laptop, dan langkah baca kosong memakai judul Baca SOP.
- `p22b-kartu-faktur.spec.ts` dan `p15b-hrd-komunikasi.spec.ts` lulus 9/9 di Chromium 360, Chromium 1280, dan WebKit 360 pada build akhir. Posisi bilah kedua tab Faktur dibandingkan di laptop, tempat bilah sejajar dengan judul. Pada HP, teks panjang Cek harga membungkus dan area sentuh minimal 36 px. Spes P15b tetap utuh.
- Ketiga skenario PO P13e lulus di masing-masing proyek. Tangkapan PO sebelum dan sesudah punya ukuran sama. Latar pembungkus mengikuti ralat putih. Posisi layar dan perilaku PO diperiksa lewat tes lama.
- `p14b-nota-cek-harga.spec.ts` lulus 15 skenario dalam mode AI Contoh di tiga proyek. Tiga skenario mode Contoh mati dilewati sesuai setelannya. Typecheck, lint, unit, dan build Webpack lulus. Tangkapan atas memakai build ralat, termasuk kedua ukuran tab Perlu cek harga.

## Putaran 3

- Data Karyawan: cek posisi bilah antar-tab, tinggi aksi Buka dan Tidak perlu minimal 36 px di 360 px, serta ikon dan kelompok titik-tautan pada catatan SOP.
- Faktur: cek ukuran huruf keterangan setara dengan PO, posisi bilah kedua tab, dan batas kanan judul serta keterangan pada simulasi zoom 125% di Chromium 1280. Cek lencana umur lama dan baru, tooltip teks Yang beda, dan catatan PO yang menjaga kata terakhir bersama titik dan tautan.
- Tangkapan banding di atas diperbarui pada 360 dan 1280 px. Tangkapan komponen diambil tanpa toast menutupi kartu.
- Typecheck, lint, unit, dan build statis Webpack lulus. P22 dan kedua spes P22b lulus 9/9 pada build akhir. P13e, P14b, dan P15b lulus 30 skenario regresi di Chromium 360, Chromium 1280, dan WebKit 360. Tiga skenario P14b yang memerlukan mode Contoh mati dilewati. Berkas tes P15b tetap utuh.
- Zoom diuji lewat CSS `zoom: 1.25` pada viewport 1280. CI, Staging, dan perangkat fisik belum diuji pada putaran ini.

## Tinggi baris tabel laptop

- Pada 1280 px, kedua tab Data Karyawan dan Perlu cek harga memiliki tinggi baris terukur 40 px, sama dengan tabel PO belum difakturkan. Pada 360 px, area sentuh Buka, Tidak perlu, dan Cek harga tetap minimal 36 px.
- `p22-onboarding.spec.ts` dan `p22b-kartu-faktur.spec.ts` lulus 6/6 di Chromium 360, Chromium 1280, dan WebKit 360. Typecheck, lint, unit, dan build statis Webpack lulus.
- Tangkapan 1280 px untuk Onboarding, Perlu pengganti, dan Perlu cek harga pada tabel di atas memakai hasil build ini. CI, Staging, dan perangkat fisik belum diuji.
