# QA P0g · WebKit 360 dan laporan durasi

Implementasi putaran awal diuji pada `be2ef70` (basis `4b95514`).

## Putaran awal: percobaan pertama dan ulang

| Skenario | CI lama, pertama | CI lama, retry | Lokal baseline `4b95514`, pertama | Lokal sesudah perbaikan, 5 percobaan pertama |
| --- | --- | --- | --- | --- |
| Alur satu hari Manager | Timeout 120 dtk ketika mencari aksi Rencana | Lulus, durasi tidak tercatat | Lulus, 10,409 dtk | 11,247 · 9,754 · 10,443 · 9,506 · 11,100 dtk. 5/5 lulus |
| Faktur tanpa PO, filter Tanpa nota | Timeout 120 dtk, aksi terakhir tidak tercatat | Lulus, durasi tidak tercatat | Lulus, 3,205 dtk | 2,594 · 2,298 · 2,389 · 2,348 · 2,895 dtk. 5/5 lulus |

Baseline lokal mengizinkan satu retry untuk membedakan percobaan pada keluaran JSON. Kedua kasus lulus langsung, sehingga retry tidak dijalankan. Percobaan awal dengan cadangan skema lama diabaikan dari pembandingan. Pada skema lama, Faktur gagal memeriksa `status_bayar` pada percobaan pertama (2,107 dtk) dan retry (3,696 dtk). Setelah migrasi jalur 2 disusulkan sampai `20261206000300`, kondisi ini hilang. Gejala skema lama berbeda dari timeout historis.

Data lokal berupa data uji yang sudah ada di jalur 2 ditambah fixture unik setiap percobaan. Nota memakai Edge mode contoh. Baseline memakai satu worker pada beban satu menit 3,74. Putaran 5× memakai satu worker pada beban awal 9,21. Durasi pemanggilan Playwright 5× sekitar 69,93 dtk. Waktu ini mencakup jeda dan penyiapan worker, sedangkan kolom durasi kasus di atas berasal dari hasil masing-masing percobaan.

| Tahap terukur sesudah perbaikan | Rentang lima percobaan |
| --- | ---: |
| Fixture awal Manager | 185–273 ms |
| Tambah baris Rencana hari ini | 68–91 ms |
| Kembali ke daftar Rencana | 42–49 ms |
| Isi pencarian sampai baris tampil | 21–40 ms |
| Klik tombol Lihat rencana | 32–41 ms |
| Empat tahap sebelum Rencana, dari Beranda awal sampai uji simpan operator | 4,106–4,701 dtk |
| Fixture bahan dan Supplier untuk Faktur | 88–142 ms |
| Isi Faktur | 825–1.071 ms |
| Foto dan simpan Final | 336–442 ms |
| Cek dan pakai harga Faktur | 239–322 ms |
| Cari nomor dan terapkan filter | 163–198 ms |

## Uji gabungan dan 10 kasus terlama

Uji dua worker di `webkit-360` memakai data uji yang sama dengan fixture unik tiap kasus. Beban awal 7,66 pada 8 CPU. Dari 12 tes, 11 lulus langsung dan satu gagal dalam 2,2 menit. Manager lulus dalam 12,95 dtk dan Faktur tanpa PO dalam 5,10 dtk. Tanpa retry.

Kasus Inventory di P11o menghabiskan 120 detik saat menunggu tombol Lihat stok setelah Nota final. Tangkapan konteks memperlihatkan kotak Cari barang kosong dan tabel tanpa filter. Langkah pencarian stok ini identik dengan baseline. Penyebab nilai pencarian tidak bertahan belum diverifikasi. Ini terjadi sesudah skenario Inventory mencapai penjualan, di luar dua langkah sasaran P0g.

Tabel berikut cocok antara log dan ringkasan lokal. Detik per kasus menjumlahkan waktu kerja percobaan. Beberapa tes berjalan serentak.

| Profil | Berkas | Judul kasus | Detik total | Percobaan |
| --- | --- | --- | ---: | ---: |
| webkit-360 | tests/p11l-alur-satu-hari.spec.ts | P11o · alur satu hari dan batas akses Inventory | 120.01 | 1 |
| webkit-360 | tests/p11l-alur-satu-hari.spec.ts | P11o · alur satu hari dan batas akses Manager | 12.95 | 1 |
| webkit-360 | tests/p11l-alur-satu-hari.spec.ts | P11l · PO sampai penjualan satu hari, saldo dan modal konsisten antarmenu | 10.39 | 1 |
| webkit-360 | tests/p14z2-cek-harga.spec.ts | P14z2 · pembacaan berjalan lalu selesai dengan AI Contoh | 6.97 | 1 |
| webkit-360 | tests/p14z2-cek-harga.spec.ts | P14z2 · panel Nota supplier serta konfirmasi Inventory | 5.30 | 1 |
| webkit-360 | tests/p14z-cek-harga.spec.ts | P14z · tanpa PO perlu dicek dan muncul pada filter Tanpa nota | 5.10 | 1 |
| webkit-360 | tests/p14z-cek-harga.spec.ts | Harga dari PO oleh Inventory › P14z · harga PO hanya bisa diubah tanpa nota dan masuk Perlu cek harga | 4.91 | 1 |
| webkit-360 | tests/p14z2-cek-harga.spec.ts | P14z2 · baca ulang muncul setelah dua kali perkiraan | 4.70 | 1 |
| webkit-360 | tests/p14z-cek-harga.spec.ts | P14z · perbandingan nota di tabel, AI kurang yakin, dan edit Siap dibayar | 4.43 | 1 |
| webkit-360 | tests/p14z-cek-harga.spec.ts | P14z · tanpa nota dari PO langsung siap, lalu harga masih bisa dikoreksi | 3.97 | 1 |

## Perintah dan cakupan

`SSN_JALUR=2 NOTA_AI_MODE=contoh` dipakai untuk tes browser. Build aplikasi menggunakan `pnpm jalur build`.

- Baseline `pnpm jalur test tests/p11l-alur-satu-hari.spec.ts tests/p14z-cek-harga.spec.ts --grep 'batas akses Manager|muncul pada filter Tanpa nota' --project=webkit-360 --workers=1 --retries=1 --reporter=json`.
- Uji 5× memakai perintah yang sama dengan `--retries=0 --repeat-each=5`.
- Uji gabungan `pnpm jalur test tests/p11l-alur-satu-hari.spec.ts tests/p14z-cek-harga.spec.ts tests/p14z2-cek-harga.spec.ts --project=webkit-360 --workers=2 --retries=0 --reporter=list,./scripts/ci/playwright-ci-reporter.ts`. Ringkasan GitHub Actions disimulasikan dengan `GITHUB_STEP_SUMMARY` mengarah ke berkas lokal.
- Langkah singkat memakai `NEXT_PUBLIC_APLIKASI_LAMA_URL='' pnpm jalur build`, lalu `PW_LAPORAN=alamat-kosong pnpm jalur test tests/area.spec.ts --grep "alamat kosong" --project=webkit-360 --workers=1 --retries=0 --reporter=list,./scripts/ci/playwright-ci-reporter.ts` dengan alamat tetap kosong dan ringkasan diarahkan ke berkas yang sama. Lulus 1/1 pada percobaan pertama (1,79 dtk). Log dan ringkasan memberi judul “Alamat aplikasi lama kosong”, dan bagian “Suite utama” tetap ada di ringkasan.
- `node --test scripts/ci/playwright-ci.test.mjs` lulus 5 tes. `python3 -m unittest discover -s scripts/ci` lulus 3 tes. Typecheck, lint, unit dan build lulus. YAML workflow terbaca.

## CI awal dan CI tinjauan PM

| Run | Worker dan beban awal | Manager WebKit 360 | Faktur tanpa PO WebKit 360 | Langkah browser utama | CI keseluruhan |
| --- | --- | --- | --- | ---: | ---: |
| [CI awal P14z2](https://github.com/iebtek/ssn-platform/actions/runs/47562123456) | 3 worker, beban 6,79 pada 8 CPU | Timeout 120 dtk, retry lulus | Timeout 120 dtk, retry lulus | 16m 06d | 19m 40d |
| [CI tinjauan P0g](https://github.com/iebtek/ssn-platform/actions/runs/47567741061) pada `a8b2553` | 2 worker, beban 17,00 pada 8 CPU | Pertama gagal pada asersi baris (batas 5 dtk), retry lulus. Total kedua percobaan 29,07 dtk | Lulus pertama tanpa retry. Durasi kasus tidak tercatat di log atau 10 terlama | 24m 32d | 31m 08d |

Log CI awal tidak memuat durasi retry. Log CI tinjauan tidak merinci durasi masing-masing percobaan Manager. Kedua run berjalan dengan beban dan jumlah worker yang berbeda, sehingga selisih durasi belum bisa dipakai untuk menilai penghematan P0g. Hasil pertama, tabel 10 terlama, dan durasi pada commit revisi menunggu CI cabang oleh PM.

Pada CI tinjauan, pemeriksaan Manager mencari produk fixture dan tombol bertanggal 6 Desember 2026. Kemungkinan tanggal berbeda saat proses melewati tengah malam WIB belum diuji. Gejala Inventory pada putaran awal lokal terjadi di Inventori Stok sesudah Nota final dan dicatat terpisah dari kegagalan Manager di Rencana Produksi.

## Verifikasi lokal revisi `7567375`

WebKit 360, lima pengulangan, satu worker, beban awal 2,65 pada 8 CPU. Data uji jalur 2 dengan fixture unik tiap percobaan dan Edge Nota mode contoh. Durasi pemanggilan Playwright 59,54 dtk.

| Skenario | Hasil dan durasi tiap percobaan pertama | Retry |
| --- | --- | --- |
| Alur satu hari Manager | 5/5 lulus. 9,447 · 8,973 · 8,811 · 8,597 · 8,742 dtk | Dinonaktifkan |
| Faktur tanpa PO, filter Tanpa nota | 5/5 lulus. 2,264 · 2,026 · 2,088 · 2,070 · 2,053 dtk | Dinonaktifkan |

`node --test scripts/ci/playwright-ci.test.mjs` lulus 7/7, termasuk dua regresi reporter. Tes pemilih CI Python lulus 3/3. `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `SSN_JALUR=2 pnpm jalur build` lulus. Perintah WebKit 5× sama seperti pada putaran awal, dengan reporter `list,json` dan hasil JSON lokal terpisah melalui `PLAYWRIGHT_JSON_OUTPUT_FILE`.

Putaran gabungan P11l, P14z dan P14z2 memakai WebKit 360, dua worker, beban awal 4,58 pada 8 CPU, dan maksimum satu retry. Durasi pemanggilan 128,63 dtk. Dari 12 kasus, 11 lulus pertama dan satu lulus saat retry.

| Skenario | Percobaan pertama | Retry |
| --- | --- | --- |
| Manager | Lulus, 9,767 dtk | Tidak dijalankan |
| Faktur tanpa PO | Lulus, 2,017 dtk | Tidak dijalankan |
| P11o Inventory | Lulus, 8,268 dtk | Tidak dijalankan |
| P11l Owner | Timeout, 120,003 dtk | Lulus, 6,916 dtk |

P11l Owner timeout ketika menunggu tombol Lihat stok varian setelah selesai produksi, di `tests/p11l-alur-satu-hari.spec.ts:73`. Ini langkah pencarian stok yang sama dengan temuan Inventory lama, tetapi dipanggil dari tahap berbeda. Putaran ini tidak mengulang kegagalan Inventory dan belum membuktikan penyebab pencarian stok gagal.

Perintah gabungan sama dengan putaran awal, dengan `--retries=1 --reporter=list,json,./scripts/ci/playwright-ci-reporter.ts`. Tabel reporter di bawah cocok antara log dan ringkasan lokal serta menjumlahkan percobaan pertama dan retry Owner. Waktu kerja kasus bisa bertumpang tindih.

| Profil | Berkas | Judul kasus | Detik total | Percobaan |
| --- | --- | --- | ---: | ---: |
| webkit-360 | tests/p11l-alur-satu-hari.spec.ts | P11l · PO sampai penjualan satu hari, saldo dan modal konsisten antarmenu | 126.92 | 2 |
| webkit-360 | tests/p11l-alur-satu-hari.spec.ts | P11o · alur satu hari dan batas akses Manager | 9.77 | 1 |
| webkit-360 | tests/p11l-alur-satu-hari.spec.ts | P11o · alur satu hari dan batas akses Inventory | 8.27 | 1 |
| webkit-360 | tests/p14z2-cek-harga.spec.ts | P14z2 · pembacaan berjalan lalu selesai dengan AI Contoh | 5.57 | 1 |
| webkit-360 | tests/p14z2-cek-harga.spec.ts | P14z2 · baca ulang muncul setelah dua kali perkiraan | 4.17 | 1 |
| webkit-360 | tests/p14z-cek-harga.spec.ts | P14z · perbandingan nota di tabel, AI kurang yakin, dan edit Siap dibayar | 3.04 | 1 |
| webkit-360 | tests/p14z2-cek-harga.spec.ts | P14z2 · panel Nota supplier serta konfirmasi Inventory | 2.96 | 1 |
| webkit-360 | tests/p14z2-cek-harga.spec.ts | P14z2 · tanda nota, barang luar PO, dan penyimpanan harga | 2.43 | 1 |
| webkit-360 | tests/p14z-cek-harga.spec.ts | P14z · tanpa PO perlu dicek dan muncul pada filter Tanpa nota | 2.02 | 1 |
| webkit-360 | tests/p14z-cek-harga.spec.ts | P14z · tanpa nota dari PO langsung siap, lalu harga masih bisa dikoreksi | 1.88 | 1 |

Regresi cepat `pnpm test:e2e:cepat tests/p11l-alur-satu-hari.spec.ts tests/p14z-cek-harga.spec.ts --grep 'batas akses Manager|muncul pada filter Tanpa nota' --workers=1 --retries=1 --reporter=list` di Chromium 360 lulus 2/2 pada percobaan pertama tanpa retry. Manager 7,2 dtk, Faktur 1,4 dtk, total pemanggilan 9,8 dtk.
