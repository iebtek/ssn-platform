# QA P0g · WebKit 360 dan laporan durasi

Commit implementasi yang diuji `be2ef70` (basis `4b95514`).

## Percobaan pertama dan ulang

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

CI historis 47562123456 mencatat langkah browser 16 menit 6 detik dan durasi keseluruhan 19 menit 40 detik. Sesudah perubahan, durasi langkah browser dan durasi CI keseluruhan dengan cakupan sebanding menunggu run cabang oleh PM. Timeout CI belum terulang di lokal dan penyebab pastinya belum terbukti.
