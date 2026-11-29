# DEV P9m — Butir Sebagian audit

Inventaris sebelum pengerjaan memakai 48 baris berstatus **Sebagian** pada audit P9i. Satu rentang atau pasangan skenario dihitung sebagai satu baris, mengikuti audit.

| Bagian audit | A · Bisa dikerjakan sekarang | B · Butuh database | C · Butuh keputusan atau contoh |
| --- | --- | --- | --- |
| Keputusan 155–202 | — | 155, 158, 164, 165, 178, 186 | 189, 190, 193 |
| Daftar penerimaan §7 fase 2 | 1175, 1183 | 1137, 1141, 1142, 1146, 1149, 1156, 1163, 1178, 1201 | 1138, 1139, 1140, 1147, 1150, 1154, 1155, 1173, 1177 |
| Aturan stok §6.3–6.4 | — | 1053–1055, 1056 | — |
| Skenario §8 | — | 3, 5, 24, 34–35, 39–40, 45, 46–47, 48, 54–56, 76–77 | 2, 7, 14, 29, 32, 37, 49 |
| **Total** | **2** | **27** | **19** |

## A. Lingkup pengerjaan

- **1175, Acuan Produksi.** Isi hasil real awal pada Bumbu Kencur dengan angka fiktif. Peragakan peringatan yang sudah dikembalikan fungsi aktivasi domain dan ditampilkan pada kotak hasil aktivasi Acuan Produksi. Aktivasi tetap berhasil.
- **1183, Log Produksi.** Sembunyikan Void saat filter Status kosong. Pilihan Void dan hitungannya tetap ada di filter dan barisnya bisa dibuka baca saja. Pakai tabel, filter Status, dan aksi Lihat Log yang sudah ada.

## B. Ketergantungan database

- Validasi master, izin server, dan perlindungan dokumen yang merujuk master mencakup 155, 164, 178, 186, 1178, serta skenario 34–35 dan 46–47.
- Pemasukan resep dan bahan dari parser ke katalog sebagai Draf mencakup 1137, 1141, 1142, 1146, 1149 serta skenario 3 dan 45.
- Penyimpanan versi dan harga, keterkaitan Rencana dengan Log, arsip modal, transaksi stok dan QC mencakup 158, 165, 1156, 1163, 1201, 1053–1055, 1056 serta skenario 5, 24, 39–40, 48, 54–56, dan 76–77.

## C. Pertanyaan untuk PM dan Owner

1. Pola kelompok induk–varian Daftar Stok (189). **A** Tiru Harga Produk dan tunjuk penanggung jawab Daftar Stok. **B** Siapkan contoh khusus Daftar Stok.
2. Cakupan audit 190 dan 193. **A** Tinjau layar fase 2 dan layar lain secara terpisah bersama penanggung jawabnya. **B** Tutup bersama setelah semua layar CK ditinjau.
3. Keputusan impor (1138, 1139, 1140, 1147, skenario 32). **A** Tinjau kategori Bumbu Kuah Creamy Kerry dan selisih dari angka lama 99 nama bahan dan 16 hasil real awal. Pakai laporan parser selama integrasi. **B** Terima angka P9c (96 dan 13), tetapkan kategori, dan siapkan contoh laporan pengecualian di layar.
4. Acuan angka uji modal (1150, skenario 2 dan 29). **A** Pakai Excel yang sudah diverifikasi Owner dan minta angka serta satuan untuk tiga produk dan Dana Cair. **B** Tetapkan angka pembanding baru.
5. Selisih Standar bertanda, misalnya +875 (1154, 1155, skenario 29). **A** Tampilkan terpisah dari Waste setelah mendapat contoh posisi di Log. **B** Pertahankan tampilan Waste saat ini dan perbarui skenario lama.
6. Resep lama dengan standar kosong (skenario 7). **A** Tetap wajibkan standar lebih dari nol sebelum aktivasi, seperti sekarang. **B** Izinkan Log menyimpan hasil untuk resep lama tanpa standar dan putuskan tampilan Waste-nya.
7. Modal versi Aktif (1173, skenario 37). **A** Selaraskan PRD lama dengan P9a. Versi Aktif mengikuti harga kini dan versi Diganti mempertahankan harga beku. **B** Bekukan harga sejak aktivasi dan revisi P9a.
8. Daftar Acuan ketika dicari menurut bahan (1177, skenario 49). **A** Pertahankan pencarian yang sudah ada. **B** Tampilkan daftar bahan sebagai sub-baris sesuai 193 setelah mendapat contoh.
9. Skenario responsif lama (14). **A** Sesuaikan skenario dengan aturan terbaru untuk gulir internal tabel, tombol, dan visibilitas HPP sesuai 169. **B** Pertahankan kriteria lama dengan menetapkan pengecualiannya.

Saran jawaban: 1 A, 2 A, 3 A, 4 A, 5 A, 6 A, 7 A, 8 A, 9 A.
