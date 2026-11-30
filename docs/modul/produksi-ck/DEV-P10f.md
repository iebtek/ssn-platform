# DEV P10f — Jarak setelah kolom angka

- `TableHead` dan `TableCell` bersama menandai prop `angka` yang sudah ada. Aturan jarak di `tabel-dasar.tsx` membaca sel tetangga, lalu memberi padding kanan 24 px saat kolom berikutnya berupa teks atau aksi. Judul dan isi ikut aturan yang sama. Padding kiri berikutnya tetap 6 px. Kolom angka berurutan tetap berjarak 12 px, dan tepi tabel tetap 16 px.
- Pergerakan Stok, Riwayat Harga Beli, daftar Inventori/Opname/Terbuang, daftar PO/Faktur, dan pemakai `TabelCK` seperti Penjualan, Rencana, Log, Harga Produk dan Acuan ikut karena memakai `tabel-dasar`. Detail dan dialog yang memakai pasangan komponen tersebut ikut mencakup form Bahan Baku, pembelian, Acuan, dan tabel produksi. Pengaturan kolom, perataan, kartu, dan pagination memakai jalur yang sama seperti sebelumnya.
- Selector mengecualikan kepala kelompok Inventori yang mewakili kolom angka. Pada pemilih barang Penjualan, Satuan mulai terlihat di breakpoint `sm`. Jarak baru berlaku sejak Satuan terlihat.

## Sisa untuk PM

- Audit juga menemukan tabel cetak HTML dengan perataan angka sendiri di `acuan-produksi/cetak.tsx:31`, `acuan-packing/cetak.tsx:25`, dan `penjualan-ke-outlet/cetak.tsx:23`. Tabel cetak tersebut berada di luar wilayah P10f dan memakai aturan cetak masing-masing.
- `purchase-order/isian-pembelian.tsx:433` dan `:464` menandai kepala Jumlah/Diterima dan Sisa sebagai angka, sedangkan sel isinya mengatur perataan melalui input. Penyelarasan penanda pada form perlu dikoordinasikan dengan P10d.
