# QA P9c · Pembaca resep Excel

## Ringkasan skrip cek

| Ukuran | Jumlah |
| --- | ---: |
| Produk CK terbaca | 61 |
| Sesudah Old/Riset | 55 |
| Sesudah tiga produk usang | 52 |
| Dagang PRD 164 dilewati | 14 |
| Draf versi 1 | 38 |
| Sub Produk | 10 |
| Sub-resep tertaut | 17 |
| Penunjuk sub-resep eksplisit | 14 |
| Penunjuk sub-resep unik | 9 |
| Nama sumber unik sebelum Dagang dilewati | 96 |
| Nama sumber unik sesudah Dagang dan normalisasi | 82 |
| Nama bahan cocok otomatis | 70 |
| Nama bahan tidak cocok | 0 |
| Koreksi | 1 |
| Usulan hasil sampingan | 1 |
| Draf dengan hasil real awal | 13 |
| Produk yang perlu Kemasan jual | 28 |
| Draf yang perlu ditinjau | 32 |
| Ditolak karena putaran, kedalaman, atau nama ambigu | 0 |

Tahapan 61 → 55 → 52 cocok dengan PRD, lalu keputusan 164 menyisakan 38 calon resep. Hitungan sebelum filter Dagang mendapat 96 nama sumber, selisih tiga dari patokan 99 di PRD. Penyebab selisih nama itu belum terverifikasi. Sembilan penunjuk unik tersebar di 14 baris. Tiga baris lain cocok langsung dengan nama produk sumber. Angka 13 hasil real awal dihitung pada 38 Draf tersaring, sedangkan catatan awal PRD menyebut 16 produk. Dua eksekusi skrip menghasilkan ringkasan identik.

## Masalah untuk Owner

- **Takaran sub-resep, 16 baris.** Minyak Bawang 150ml dan 250ml, Chili Oil Dimsum 10ml, 250ml, dan 300ml, Wonton, Wonton 10pcs, Dimsum 10pcs, Dimsum Goreng Keju, Dimsum Goreng Keju 4pcs, Bakso Keju, Tahu Bakso, Tahu Cirawang, Cilok, Saos Mentai 70g, dan Saos Mentai 250g.
- **Takaran atau satuan bahan, 11 baris.** Chili Oil Dimsum memakai Ebi/udang kering, Gula pasir, Minyak Goreng, Saos tiram, dan Minyak Wijen. Dimsum Goreng Keju memakai Plastik Vacum 20x30cm. Saos Mentai memakai Plastik Buram 20x35. Bubuk Chocholate dan Bubuk Strawberry masing-masing memakai Plastik PE 6x15 dan Plastik Buram 20x35.
- **Keputusan Owner.** Bumbu Kuah Creamy Kerry tercatat untuk diputuskan. Dimsum Goreng Keju perlu keputusan soal Adonan Wonton tanpa daun Pre. Kulit sisa produksi Minyak Bawang dicatat sebagai usulan hasil sampingan. Koreksi CK-Adonan Wonton diterapkan sekali.
- **Kemasan jual.** Owner perlu mengisi 28 Produk. Daftar per produk tersedia di `laporan.perluKemasanJual`.

## Bukti otomatis

Enam tes fixture buatan lulus. Tes memeriksa filter produk, pencocokan tanpa SKU, padanan, satuan dasar, Draf versi 1, hasil real, koreksi M75, hasil sampingan, pertanyaan Owner, siklus, kedalaman, dan pengulangan.

Tes domain lulus 288 dengan dua kasus lama dilewati. Cakupan baris pengukuran domain 90,05%, dan pembaca resep 99,30%. Typecheck, lint, unit, dan build lulus di jalur 1. Integrasi RPC, penyimpanan, aktivasi, serta peninjauan Owner belum diuji. Browser tidak diperlukan karena perubahan hanya menyentuh parser dan skrip lokal.
