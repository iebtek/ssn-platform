# DEV P10b · Barang pembelian dan filter Acuan Produksi

- Purchase Order dan Faktur Pembelian memakai daftar bersama yang sama. Barang dan Total barang muncul setelah Supplier dan mengikuti pilihan Kolom. Total barang menghitung baris yang tersimpan, termasuk pada Draf dan Void.
- Pencarian mencocokkan nomor dokumen, nama supplier, nomor supplier, atau nama barang. Sel Barang memakai pola potong dan judul lengkap dari `TeksSel`, dengan nama yang cocok di depan seperti tab Purchase Order pada mockup owner.
- `SelBarang` disalin persis dari cabang P10a. Komponen memakai token warna `warning` untuk sorotan dan menampilkan “—” untuk daftar kosong.
- Baris Void di PO dan Faktur memakai ikon mata langsung seperti Stok Opname dan Penjualan pada P10a. Daftar Pembelian memakai kembali cabang tombol ikon yang sudah ada. Ikon Cetak tetap tersedia pada PO Void sesuai PRD 154.
- Dua asersi nama barang di P4 dibatasi ke baris barang pada tabel Penerimaan Faktur. Nama yang sama juga dapat muncul di daftar dokumen di balik form. Asersi terkait pada P4 UI dan P9t sudah berada di tabel atau pemilihnya. Alur Stok dan P5 Stok menguji nama barang di layar stok.
- Filter Acuan Produksi mengikuti bilah Log Produksi lewat `TabelCK` dan `ProductFilter`. Pilihan dalam satu filter digabung dengan OR dan antarfilter dengan AND. Status membaca status produk. Draf membaca keberadaan versi Draf. Perubahan pilihan kembali ke halaman 1.
- Migrasi menambah `barang text[]` di akhir kedua view. Nama diambil dari Bahan Baku, termasuk ketika bahan lama sudah dihapus lunak, dengan urutan baris dokumen. `CREATE OR REPLACE VIEW` menjaga izin yang ada dan definisi mempertahankan `security_barrier` serta penyamaran harga.
- Daftar meminta kolom barang dalam kueri dokumen yang sama. Jika database lama mengembalikan `42703` atau `PGRST204` untuk kolom itu, kueri diulang tanpa kolom tersebut dan kedua sel menampilkan “—”. Dokumen yang diketahui kosong tetap memiliki Total barang 0. Pemilih PO memakai proyeksi tanpa barang karena tidak menampilkannya.

## Sisa untuk PM

- Jalankan ulang spec P10a dan P10b setelah kedua cabang digabung. Tes penjaga lengkap P10a saat dijalankan di P10b berhenti pada nomor Void bergaris di Stok Opname (`stok-opname/layar.tsx:467`), yang ditangani cabang P10a.
