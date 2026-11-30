# DEV P10b · Barang pembelian dan filter Acuan Produksi

- Purchase Order dan Faktur Pembelian memakai daftar bersama yang sama. Barang dan Total barang muncul setelah Supplier dan mengikuti pilihan Kolom. Total barang menghitung baris yang tersimpan, termasuk pada Draf dan Void.
- Pencarian mencocokkan nomor dokumen, nama supplier, nomor supplier, atau nama barang. Sel Barang memakai pola potong dan judul lengkap dari `TeksSel`, dengan nama yang cocok di depan seperti tab Purchase Order pada mockup owner.
- Filter Acuan Produksi mengikuti bilah Log Produksi lewat `TabelCK` dan `ProductFilter`. Pilihan dalam satu filter digabung dengan OR dan antarfilter dengan AND. Status membaca status produk. Draf membaca keberadaan versi Draf. Perubahan pilihan kembali ke halaman 1.
- Migrasi menambah `barang text[]` di akhir kedua view. Nama diambil dari Bahan Baku, termasuk ketika bahan lama sudah dihapus lunak, dengan urutan baris dokumen. `CREATE OR REPLACE VIEW` menjaga izin yang ada dan definisi mempertahankan `security_barrier` serta penyamaran harga.
- Daftar meminta kolom barang dalam kueri dokumen yang sama. Jika database lama mengembalikan `42703` atau `PGRST204` untuk kolom itu, kueri diulang tanpa kolom tersebut dan kedua sel menampilkan “—”. Dokumen yang diketahui kosong tetap memiliki Total barang 0. Pemilih PO memakai proyeksi tanpa barang karena tidak menampilkannya.

## Sisa untuk PM

- Saat menggabungkan P10a, pakai versi `apps/web/app/central-kitchen/_bersama/sel-barang.tsx` milik C#1 sesuai brief. P10b sudah memakai API `SelBarang({ barang, cari })`. Jalankan kembali kedua spec integrasi setelah memakai versi bersama.
