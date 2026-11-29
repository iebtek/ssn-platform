# QA P9p — Perilaku isian angka di CK

- Jalur lokal `ssn-ck-jalur-2`. Matriks menguji 25 jenis isian pada Chromium 360 dan 1280. Klik simpan hanya digunakan untuk membuka tahap Packing pada Log contoh.
- Pemeriksaan **a** mengetik `25000` menjadi `25.000`, **b** menghapus nol terakhir menjadi `2.500`, **c** menolak huruf dan spasi, **d** menolak tempelan `12a`, **e** menampilkan `12,5` untuk desimal atau menolak koma pada bilangan bulat. **−** memeriksa tanda minus di awal dan akhir. Prefix rupiah dipertahankan pada isian yang memilikinya.
- Tidak ada isian sampel yang memang boleh negatif. Isian yang gagal tetap menjalankan semua pemeriksaan. `test.fail` menandai gejala yang sudah diketahui setelah tes memastikan daftar gejala cocok. Perubahan gejala atau kegagalan membuka form tetap membuat tes gagal.

## Hasil di 360 dan 1280

Kedua ukuran memberi hasil yang sama. Dari 25 isian, 6 lulus seluruh pemeriksaan dan 19 memiliki temuan yang ditandai `test.fail`. Rangkaian Playwright selesai tanpa kegagalan tak terduga, dengan 25 tes dijalankan dan 2 `fixme` dilewati pada tiap ukuran. Typecheck, lint, unit, dan build lulus. Lint melaporkan satu peringatan lama untuk impor yang tidak dipakai di spec P8g3.

| Menu dan jumlah isian | Isian | a | b | c | d | e | − |
| --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| Bahan Baku (5, termasuk 2 di dialog Frekuensi opname) | Harga beli | ✓ | ✓ | ✓ | ✓ | ✓ | Gagal |
| | Konversi satuan | ✓ | ✓ | ✓ | ✓ | ✓ | Gagal |
| | Min | ✓ | ✓ | ✓ | ✓ | ✓ | Gagal |
| | Ulangi setiap | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| | Tanggal | Gagal | Gagal | ✓ | ✓ | ✓ | Gagal |
| Purchase Order (2) | Jumlah | ✓ | ✓ | Gagal | Gagal | ✓ | Gagal |
| | Harga satuan | ✓ | ✓ | Gagal | Gagal | ✓ | Gagal |
| Faktur Pembelian (3) | Diterima | ✓ | ✓ | Gagal | Gagal | ✓ | Gagal |
| | Harga Beli | ✓ | ✓ | Gagal | Gagal | ✓ | Gagal |
| | Total (Rp) | ✓ | ✓ | Gagal | Gagal | ✓ | Gagal |
| Stok Opname (1) | Jumlah fisik | ✓ | ✓ | Gagal | Gagal | ✓ | Gagal |
| Stok Terbuang (1) | Jumlah | ✓ | ✓ | Gagal | Gagal | ✓ | Gagal |
| Rencana Produksi (2) | Batch | ✓ | ✓ | ✓ | ✓ | Gagal | ✓ |
| | Jumlah Botol 150 ml | ✓ | ✓ | ✓ | ✓ | Gagal | ✓ |
| Log Produksi (8) | Batch masak | ✓ | ✓ | ✓ | ✓ | Gagal | ✓ |
| | Hasil Real | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| | Berat sebelum diproses | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| | Berat setelah diproses | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| | Hasil sampingan | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| | Dipacking | ✓ | ✓ | ✓ | ✓ | Gagal | ✓ |
| | Tidak lolos QC | ✓ | ✓ | ✓ | ✓ | Gagal | ✓ |
| | Terbuang karena gagal QC | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Penjualan ke Outlet (2) | Jumlah, sebagai Inventory | ✓ | ✓ | ✓ | ✓ | ✓ | Gagal |
| | Harga Jual, sebagai Manager | ✓ | ✓ | ✓ | ✓ | ✓ | Gagal |
| Harga Produk (1) | Harga Jual, sebagai Owner | ✓ | ✓ | ✓ | ✓ | ✓ | Gagal |

## Sisa untuk PM

Jalur di bawah relatif terhadap `apps/web/app/central-kitchen/`.

- `bahan-baku/form.tsx:264,282,332`: Konversi, Harga beli, dan Min membiarkan tanda minus di awal. `bahan-baku/angka.tsx:37–60` memberi validasi isian saat mengisi nilai negatif, tetapi tanda tetap tampak.
- `bahan-baku/jadwal.tsx:146–152`: Tanggal bulanan memakai isian angka bawaan browser. Isian menampilkan `25000` dan `2500` tanpa pemisah dan membiarkan `-12`; tanda minus di akhir mengosongkan nilai yang terbaca. Pemeriksaan ini menguji tampilan ketika mengetik. Batas tanggal 1–31 tetap berlaku pada dialog.
- `purchase-order/pembelian.tsx:935,988,1031`: Harga satuan dan Jumlah PO, serta Harga Beli, Diterima, dan Total Faktur, membiarkan huruf, spasi di tengah angka, tempelan `12a`, dan tanda minus tampil.
- `stok-opname/layar.tsx:746,795`: Jumlah fisik Opname dan Jumlah Terbuang menunjukkan perilaku masukan yang sama.
- `rencana-produksi/form-rencana.tsx:132,144` dan `log-produksi/form-log.tsx:227,389–390`: Jumlah botol rencana, batch rencana dan masak, Dipacking, serta Tidak lolos QC menampilkan `12,` setelah koma diketik pada isian bilangan bulat.
- `penjualan-ke-outlet/page.tsx:148,154` dan `harga-produk/page.tsx:86`: Jumlah dan Harga Jual baris Nota serta Harga Jual master membiarkan tanda minus di awal.

Acuan Produksi dan Acuan Packing masih `test.fixme` sesuai brief, aktif setelah P9o digabung. WebKit, perangkat fisik, dan penyimpanan masukan yang tidak sah belum diuji. Perubahan hanya mencakup tes dan laporan QA.
