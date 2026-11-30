# DEV P11h · Keputusan K2 untuk impor resep

Hasil terbaru `python3 scripts/ck/cek-impor-resep.py --masalah`, memperbarui angka K2 di [DEV-P11c](DEV-P11c.md) dengan workbook sumber yang sama.

| Pemeriksaan pembaca workbook | P11c | P11h |
| --- | ---: | ---: |
| Calon Draf | 28 | 29 |
| Calon Draf perlu ditinjau | 24 | 25 |
| Usulan Kemasan jual perlu ditinjau | 10 | 10 |
| Usulan Acuan Packing lengkap | 0 | 0 |
| Produk tanpa usulan Kemasan jual | 18 | 19 |
| Nama bahan unik sebelum filter Dagang | 96 | 99 |
| Nama bahan tanpa padanan dari calon Draf | 0 | 3 |

- **Bumbu Kuah Creamy Kerry** kini keluar sebagai calon Draf perlu ditinjau. Barisnya ada di kelompok arsip workbook, jadi pengecualian K2 berlaku pada filter awalan dan arsip khusus nama ini. Produk lain mengikuti penyaringan yang sama.
- Ketiga bahan tanpa padanan berasal dari Creamy Kerry, yaitu **CK Cheese kerry Pure**, **CK Keju Bubuk Kerry Mix**, dan **Premix F**. Pembaca juga melaporkan master produk Creamy Kerry belum cocok dan resepnya kosong.
- **CK-Dimsum Goreng Keju** tetap memakai rujukan Adonan Wonton pada calon Draf. Laporan pratinjau kini menampilkan **CK-Dimsum Goreng Keju · Adonan Wonton tanpa daun Pre** sebagai pekerjaan untuk ditinjau. Kontrak impor saat ini mencari produk sumber dan produk tujuan di master yang sudah ada.
- Penanda tinjau pada 24 calon Draf sebelumnya dan 10 usulan kemasan tetap berlaku. Dialog Impor P11c mengambil nama dari calon Draf bertanda tinjau serta laporan masalah, termasuk nama varian dengan isi dan komposisi kosong.

## Sisa untuk PM

- Creamy Kerry memerlukan satu master produk dengan nama yang cocok agar dialog dapat mengirim calon Draf itu. Dengan master hasil baca workbook saat ini, dialog akan menandainya perlu ditinjau dan melewatinya saat simpan. Cocokkan bahan atau isi resep yang belum lengkap sebelum aktivasi.
- Siapkan **Adonan Wonton tanpa daun Pre** sebagai Sub Produk terpisah dan ganti rujukan pada Draf Dimsum sebelum aktivasi. Membuat master sub-resep dan menyambungkannya otomatis saat impor memerlukan perluasan kontrak RPC atau alur impor tersendiri.
- Hitungan di atas berasal dari pembaca workbook lokal. Penyimpanan resep dari workbook asli dan uji Staging belum dijalankan.

## Uji lokal

- Typecheck, lint, unit, dan build lulus. Lint mencatat satu peringatan lama di P8g3.
- Uji impor Excel sintetis P11c lulus di Chromium 360 dan 1280. Uji memeriksa pembuatan Draf dan pengulangan impor yang melewati Draf yang sama.
