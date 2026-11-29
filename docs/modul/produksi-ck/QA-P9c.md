# QA P9c · Pembaca resep Excel

## Ringkasan skrip cek

| Ukuran | Jumlah |
| --- | ---: |
| Produk CK terbaca | 61 |
| Sesudah Old/Riset | 55 |
| Sesudah tiga produk usang | 52 |
| Dagang PRD 164 dilewati | 14 |
| Draf versi 1 | 28 |
| Varian kemasan ulang | 10 |
| Usulan Kemasan jual | 10 |
| Usulan Kemasan jual perlu ditinjau | 10 |
| Usulan Acuan Packing | 0 |
| Usulan Acuan Packing perlu ditinjau | 0 |
| Varian dengan induk hilang atau ambigu | 0 |
| Sub Produk | 4 |
| Sub-resep tertaut | 7 |
| Penunjuk sub-resep eksplisit | 14 |
| Penunjuk sub-resep unik | 9 |
| Nama sumber unik sebelum Dagang dilewati | 96 |
| Nama sumber unik sesudah Dagang dan normalisasi | 82 |
| Nama bahan cocok otomatis | 70 |
| Nama bahan tidak cocok | 0 |
| Koreksi | 1 |
| Usulan hasil sampingan | 1 |
| Draf dengan hasil real awal | 13 |
| Produk tanpa usulan Kemasan jual | 18 |
| Draf yang perlu ditinjau | 24 |
| Ditolak karena putaran, kedalaman, atau nama ambigu | 0 |

Tahapan 61 → 55 → 52 cocok dengan PRD. Setelah 14 Dagang dilewati, 38 entri terbagi menjadi 28 Draf dan 10 varian. Sembilan penunjuk unik tersebar di 14 baris. Sepuluh penunjuk menjadi tautan varian dan empat tetap sub-resep. Tiga baris tambahan cocok langsung dengan nama sumber, sehingga ada tujuh tautan sub-resep pada Draf.

Hitungan sebelum filter Dagang mendapat 96 nama sumber, selisih tiga dari patokan 99 di PRD. Penyebab selisih belum terverifikasi. Skrip menemukan 13 hasil real awal pada Draf tersaring. Catatan PRD awal menyebut 16 produk. Dua eksekusi skrip menghasilkan ringkasan identik.

## Masalah untuk Owner

- **Isi dan komposisi packing, 10 varian.** Minyak Bawang 150ml dan 250ml, Chili Oil Dimsum 10ml, 250ml dan 300ml, Wonton 10pcs, Dimsum 10pcs, Dimsum Goreng Keju 4pcs, serta Saos Mentai 70g dan 250g. Baris induknya menunjuk resep sumber dengan takaran kosong. Kesepuluh varian juga tidak memiliki baris komposisi packing, sehingga skrip belum membentuk Acuan Packing.
- **Takaran sub-resep, 6 baris.** Wonton, Dimsum Goreng Keju, Bakso Keju, Tahu Bakso, Tahu Cirawang, dan Cilok.
- **Takaran atau satuan bahan, 11 baris.** Chili Oil Dimsum memakai Ebi/udang kering, Gula pasir, Minyak Goreng, Saos tiram, dan Minyak Wijen. Dimsum Goreng Keju memakai Plastik Vacum 20x30cm. Saos Mentai memakai Plastik Buram 20x35. Bubuk Chocholate dan Bubuk Strawberry masing-masing memakai Plastik PE 6x15 dan Plastik Buram 20x35.
- **Keputusan Owner.** Bumbu Kuah Creamy Kerry tercatat untuk diputuskan. Dimsum Goreng Keju perlu keputusan soal Adonan Wonton tanpa daun Pre. Kulit sisa produksi Minyak Bawang dicatat sebagai usulan hasil sampingan. Koreksi CK-Adonan Wonton diterapkan sekali.
- **Kemasan jual.** Owner perlu menambah Kemasan jual untuk 18 Produk yang belum mendapat usulan. Daftar per produk tersedia di `laporan.perluKemasanJual`.

## Bukti otomatis

Delapan tes fixture buatan memeriksa aturan impor dan revisi kemasan. Kasus revisi mencakup konversi isi, pembagian komposisi, gabung packing dengan urutan bahan berbeda, induk hilang dan ambigu, pembagi tak jelas, bahan tak cocok, dan hasil pembagian melebihi tiga desimal.

Tes domain lulus 290 dengan dua kasus lama dilewati. Cakupan baris domain 90,05% dan pembaca resep 98,08%. Typecheck, lint, unit, dan build lulus dengan jalur 1. Integrasi RPC dan peninjauan Owner belum diuji. Perubahan hanya pada pembaca dan skrip lokal sehingga tes browser tidak dijalankan.
