# DEV P11k · Gladi impor hari-H

Gladi memakai workbook Owner dan CSV supplier di lokasi sumber, Supabase lokal jalur 3 dari reset tanpa seed, dan skema main `619257b` yang sudah memuat P11i. Skrip memanggil pembaca berkas aplikasi dan fungsi database yang sama dengan form, memakai peran Owner uji. Data sumber diproses di memori dan dimasukkan hanya ke database lokal. Tidak ada data sumber atau nilai resep yang disalin ke repo.

| Langkah | Hasil | Waktu lokal |
| --- | --- | ---: |
| Baca berkas | 122 bahan, 52 produk, 28 supplier | 1,910 dtk |
| Impor data induk, termasuk cek nama dan hitung ulang | 202 dibuat, 0 diperbarui, 0 dilewati | 0,526 dtk |
| Ulangi impor sebelum menyiapkan master K2 | 0 dibuat, 0 diperbarui, 202 dilewati. Jumlah master tetap | 0,443 dtk |
| Baca kebutuhan dan siapkan master K2 | 3 bahan, 2 produk. Jumlah akhir 125 bahan, 54 produk, 28 supplier | 0,272 + 1,325 dtk |
| Periksa dan impor resep | 29 dibuat, 25 perlu ditinjau, 0 Draf dilewati | 0,112 + 0,382 dtk |
| Verifikasi Creamy Kerry, aktifkan sumber sintetis, dan simpan ulang Draf Dimsum | Creamy Kerry berisi ketiga bahan K2. Rujukan lama Dimsum diganti dengan Adonan Wonton tanpa daun Pre | 1,354 dtk |
| Stok Opname awal | 1 barang berstatus Tersimpan, mutasi Awal dan saldo sesuai jumlah uji | 0,658 dtk |
| Atur tanggal mulai stok | Nilai `ck.aturan_stok_produksi.mulai` tersimpan dan bisa dibaca kembali | 0,457 dtk |
| Uji ulang impor induk setelah resep | Ditolak `PRODUK_SUDAH_PUNYA_ACUAN` tanpa menambah master | 0,261 dtk |

Angka mengukur proses lokal termasuk panggilan psql dan verifikasi pada tiap langkah. Perkiraan pengerjaan manual ada di [runbook Owner](../../rilis/runbook-impor-prod.md).

## Catatan resep

- Sebelum terbentuk calon Draf, pembaca melewati 14 produk dagang, 8 arsip riset, dan 3 produk usang. Tidak ada calon Draf yang ditolak atau hilang karena nama master setelah penyiapan K2.
- Catatan pemeriksaan mencakup 11 kasus takaran atau satuan bahan, 6 takaran sub-resep, 1 penggantian rujukan Dimsum, 10 isi varian, dan 10 komposisi packing. Beberapa catatan mengarah ke produk yang sama.
- Form Bahan Baku mewajibkan SKU untuk ketiga bahan K2 baru. Gladi memakai SKU sintetis.
- Form Acuan mengharuskan kemasan untuk membuat Draf berjenis Produk, sedangkan impor melewati produk yang sudah punya versi. Untuk Creamy Kerry, gladi memakai alur Draf persiapan Sub Produk, hapus Draf, lalu impor. Impor menyimpan jenis Produk dan ketiga bahan yang benar.
- **Atur Bahan** baru menampilkan sumber produk yang punya versi Aktif. Sub-resep tanpa daun Pre dan jumlah opname memakai isian sintetis. Hasil gladi membuktikan alur simpan dan rujukannya. Resep operasional tetap harus diisi dan diperiksa Owner atau Manager.

## Ulangi gladi

Siapkan Supabase lokal jalur 3, reset dari awal tanpa seed, lalu jalankan perintah berikut dengan jalur berkas sumber. Skrip berhenti bila master sudah terisi atau tanggal mulai stok sudah diset.

```sh
SSN_JALUR=3 node scripts/ck/gladi-impor.mjs /jalur/workbook.xlsx /jalur/supplier.csv
```

## Sisa untuk PM

- Pengaturan tanggal mulai stok belum punya layar Owner. PM perlu mengisi dan memverifikasinya lewat proses rilis yang disetujui untuk hari-H.
- Bila perlu koreksi master secara massal sesudah resep dibuat, jalur impor awal menolak produk yang sudah memiliki Acuan. Runbook menempatkan pengulangan sebelum tahap resep dan mengarahkan koreksi berikutnya ke form per barang.
- Angka dan komposisi operasional tanpa daun Pre dan kemasan belum divalidasi. Browser dan Staging belum diuji untuk workbook ini. Prod tidak disentuh.

## Pemeriksaan

Gladi lengkap, typecheck, lint, unit, dan build lulus. Lint masih mencatat satu peringatan lama P8g3. Perubahan hanya skrip gladi dan dokumen.
