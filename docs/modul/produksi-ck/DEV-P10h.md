# DEV P10h — Jarak angka di tabel cetak

- Cetak Acuan Produksi, Acuan Packing, dan Nota Penjualan mengikuti pola PO dengan memasang `jarakTabel` dari komponen bersama. Ketiganya memakai `data-angka`, penanda yang sama dengan prop `angka` pada `TableHead` dan `TableCell`. Sel HTML asli mempertahankan pembungkusan teks dan ukuran baris cetak.
- CSS Acuan dan Nota membaca `data-angka` untuk perataan kanan. Aturan jarak tetap berasal dari P10f. Nama barang di Nota dapat membungkus agar muat di area A4. Kop, isi, urutan kolom, dan margin A4 tetap mengikuti cetakan semula.
- Nota memakai markup yang sama untuk dialog cetak browser dan PDF Kirim ke WhatsApp. Salinan ekspor mempertahankan penanda dan kelas tabel bersama.

## Sisa untuk PM

- `purchase-order/cetak.tsx:22` dan `:43` sudah memakai tabel bersama untuk Harga dan Subtotal. QTY masih rata kiri bersama Satuan. Pengubahan perataan QTY pada PO berada di luar brief ini.
- `rencana-produksi/cetak-rencana.tsx:29` dan `:48` serta `log-produksi/cetak-log.tsx:32` masih memakai kelas perataan angka dari `log-produksi/form.module.css`. Ketiga tabel tersebut berada di luar wilayah P10h.
