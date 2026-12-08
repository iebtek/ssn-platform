# QA BUG-10 — Tidak layak saat Simpan packing

| Kriteria | Bukti lokal |
| --- | --- |
| Coba beberapa urutan di dua mesin browser HP | `bug10-tidak-layak.spec.ts` menjalankan angka dulu, foto dulu, ketik cepat saat foto diproses, dan `fill()` lama. Uji awal 8/8 lulus. |
| Nilai bertahan setelah fokus pindah dan foto selesai | Tes penjaga memeriksa 3 Layak jual dan 1 Tidak layak sesudah Catatan dan sesudah foto tampil. Ringkasan menampilkan **Tidak layak (1 kemasan)** sebelum klik Simpan packing. P11l memeriksa hal yang sama pada alur Rencana. |
| Permintaan dan hasil simpan sesuai | RPC memuat 3 Layak jual, 1 Tidak layak, catatan, dan satu foto. Baca ulang Log memeriksa jumlah 4 dan dokumen Stok Terbuang. P11l juga menjaga asersi kuantitas Stok Terbuang, saldo, dan modal. |
| Sumber hilangnya angka | Gejala CI belum terreproduksi. Tidak ada perubahan aplikasi, tampilan, atau migrasi. |

iPhone fisik, kamera perangkat, dan kondisi beban runner saat kegagalan lama belum diuji. PM menjalankan CI ulang.

## Pengulangan akhir

| Spes | Chromium 360 | WebKit 360 |
| --- | --- | --- |
| Penjaga BUG-10, empat urutan × tiga | 12/12 | 12/12 |
| P11l/P11o, tiga peran × tiga | 9/9 | 9/9 |

Pengulangan awal sempat gagal pada pengisian harga PO di WebKit, sebelum mencapai Packing. Rangkaian P11l/P11o di atas diulang setelah tes beralih ke ketikan pengguna dan memeriksa nilai PO sebelum Final. Typecheck, lint, unit, dan build statis lulus. Tangkapan layar tidak diperlukan karena tampilan tidak berubah.
