# DEV P9q — InputAngka ketat sebagai bawaan

Pemformat bersama memeriksa teks mentah sebelum membentuk pemisah ribuan. Spasi dan karakter asing ditolak, tanda minus hanya diterima dengan `bolehNegatif`, dan satu koma pun ditolak bila `desimal={0}`. Awalan Rp tetap diterima dan dibentuk untuk isian `uang`. `InputAngka` mempertahankan nilai sebelumnya saat masukan ditolak, memakai jalur pemulihan kursor P8e3 untuk edit yang diterima, dan meneruskan teks angka terformat ke pemanggil. `bolehNegatif` diuji di unit dan belum dipakai oleh form mana pun. Kedua prop lama dihapus dari pemanggil dan ditolak oleh tes penjaga.

| Pemakai yang dicek | Validasi yang tetap berlaku |
| --- | --- |
| Bahan Baku — Harga beli, Konversi, Min | `bahan-baku/angka.tsx` tetap memakai `required` untuk isian wajib dan `setCustomValidity` untuk nilai di luar aturan positif atau batas presisi. Pemeriksaan tanda minus menyatu dengan pola digit nonnegatif. |
| Frekuensi opname — Ulangi setiap, Tanggal | `bahan-baku/jadwal.tsx` tetap memeriksa pengulangan positif serta tanggal 1–31 sebelum Terapkan. Parser bersama kini menolak koma di kedua isian bilangan bulat. |
| Purchase Order dan Faktur Pembelian — Jumlah/Diterima, Harga, Total | `purchase-order/pembelian.tsx` masih memeriksa jumlah, harga, nominal, dan batas penerimaan ketika simpan. Tempelan teks salah tidak mengubah draf atau nilai subtotal. |
| Stok Opname dan Stok Terbuang — Jumlah fisik, Jumlah | `stok-opname/layar.tsx` masih menghitung konversi, memeriksa rincian per satuan, dan memvalidasi data sebelum simpan. Isian kosong dan angka di luar batas tetap ditangani oleh validasi tersebut. |
| Rencana Produksi, Log Produksi, Penjualan ke Outlet, Harga Produk | Semua lewat pembungkus `rencana-produksi/tampilan.tsx`. Validasi batch, jumlah, harga, dan QC tetap di form/alur masing-masing. Pembungkus meneruskan nilai hasil pemformatan tanpa pemeriksaan minus tambahan. |
| Acuan Produksi dan Acuan Packing | Pembungkus `acuan-produksi/form.tsx` masih menandai isian kosong atau di luar rentang angka. Jumlah, takaran, biaya tambahan, hasil standar, toleransi, dan isi kemasan ikut memakai aturan bawaan baru. |
| Contoh Komponen — Jumlah | `_bersama/isian.tsx` masih menghitung konversi dan menampilkan “Periksa jumlah dan satuan” untuk nilai yang tidak dapat dikonversi. |

Batch Rencana (`form-rencana.tsx:144`), serta Batch Masak, Dipacking, dan Tidak lolos QC (`form-log.tsx:227,389–390`) mengirim `desimal={0}` sesuai perluasan wilayah dari PM. Jumlah Botol 150 ml di Rencana sudah mengirim `desimal={0}` lewat baris varian (`form-rencana.tsx:132–134`). Matriks memeriksa bahwa kelima isian itu mempertahankan angka 12 saat koma diketik.

## Sisa untuk PM

Tidak ada pemanggil yang tertinggal.
