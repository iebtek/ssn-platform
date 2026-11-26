# P0f · Bukti uji

| Kriteria | Hasil dan bukti |
|---|---|
| Cabang hanya dokumen, layar, database | Lulus pada commit Git satu berkas di repo sementara. Tes mengeksekusi skrip yang dipakai Actions dan memeriksa keempat keluarannya. Dokumen melewati semua kelompok, layar memilih kode dan web, SQL memilih kode dan database. |
| Seluruh perubahan terhadap main | Lulus. Commit dokumen sesudah perubahan skrip CK tetap memilih tes database. Ada juga contoh Auth, paket domain, dan skrip cadangan. |
| Main menjalankan semuanya | Lulus pada pemilih dengan referensi main untuk ketujuh kasus. Workflow memakai keluarannya untuk tes kode, SQL, fixture, simpan bersamaan, build, browser dan uji cadangan. Push main sesudah penggabungan menjadi verifikasi langsung. |
| Pembatalan dan duplikasi | Konfigurasi diperiksa: satu pemicu push, grup cabang yang sama membatalkan run lama; run main memakai ID tersendiri. Push pelepasan cache dilakukan ketika run sebelumnya masih menjalankan Playwright. [Run terdahulu](https://github.com/iebtek/ssn-platform/actions/runs/45850089617) |
| Cadangan dan Staging | Uji perjalanan cadangan data contoh lulus pada push P0f. Jadwal malam dan bulanan serta pemicu Staging diperiksa lewat diff. Uji pulih dengan penyimpanan eksternal belum dijalankan untuk P0f. |
| Auth setelah PATCH | Delapan tes Auth lulus. Skenario baca langsung cocok, cocok kedua kali, koneksi baca putus sebentar, serta lima kali belum cocok. Tes menghitung panggilan baca dan jeda; hanya satu PATCH per skenario. |
| Lingkup | Perubahan terbatas pada workflow, skrip pemilih beserta tes, dua laporan P0f, serta tambahan Auth dan tes yang disetujui Owner. |
| Biaya | Sampel sebelum 9 menit/push. Sesudah pemilihan diperkirakan 1 menit untuk dokumen/kode ringan, 3 untuk database, 8 untuk layar, 9 untuk gabungan. Proyeksi job pemeriksaan utama dari 6.030 menjadi 4.230–5.190 menit/bulan pada ritme 25–26 November dan 20 hari aktif. Asumsi, biaya job tambahan dan keterbatasan akses tagihan ada di DEV-ci.md. |

Uji pemilihan dapat diulang dengan `python3 -m unittest discover -s scripts/ci`; uji Auth dengan `python3 -m unittest discover -s scripts/auth-staging`. Contoh commit dijalankan sebagai bagian dari CI. Ukuran layar Playwright mencakup Chromium 360 dan 1280 px serta WebKit 360 px.

[CI cabang P0f](https://github.com/iebtek/ssn-platform/actions/workflows/ci.yml?query=branch%3Acodex%2Fp0f) · [Uji cadangan data contoh](https://github.com/iebtek/ssn-platform/actions/runs/45848550440)

Belum terukur langsung: biaya tagihan akun, waktu tiga push terpisah di GitHub untuk cabang murni dokumen/layar/database, serta penghematan bulanan nyata. Percobaan Auth menggunakan data contoh. Penerapan Auth sebenarnya mengikuti alur Staging sesudah PM menggabungkan.

Pada push pertama P0f, typecheck, lint, unit, build, SQL, fixture CK, uji bersamaan dan rangkaian Playwright semuanya hijau. Job utama memakai 9 menit setelah pembulatan dan uji cadangan memakai 2. [Run lengkap](https://github.com/iebtek/ssn-platform/actions/runs/45848550437)

Percobaan cache browser: tanpa cache 35 d, cache kosong 39 d ditambah simpan 9 d, pemakaian ulang 94 d termasuk pemulihan. Cache browser dilepas. [Pengukuran ulang](https://github.com/iebtek/ssn-platform/actions/runs/45850089617)
