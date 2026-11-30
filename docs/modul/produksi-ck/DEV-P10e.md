# DEV P10e · Bilah cari dan filter

- `BilahFilter` memakai lebar kotak cari dari pola Supplier dan Stok Opname. Slot lebarnya 160 px, lalu 224 px mulai breakpoint laptop. Input CK mengisi slot dan tinggi bawaannya 32 px, setinggi tombol filter.
- Susunan mengikuti `BilahFilter` di Stok Opname. Pada HP, Cari dan Kolom satu baris dan filter di bawah bisa digulir. Di lebar laptop filter tetap satu baris bersama Cari dan Kolom. Di lebar antara HP dan laptop, filter bisa berpindah baris bila ruangnya sempit.
- Sesuai izin PM, hanya input cari `DaftarInduk` yang dipindah ke prop `cari`. Supplier, Bahan Baku, dan Pembeli kini memakai `BilahFilter`. Jarak bawah ekstra pada bilah filter HP dihapus untuk menjaga posisi tabel ketiganya sama dengan sebelum perubahan.
- Purchase Order dan Faktur memakai bilah di `purchase-order/daftar.tsx`. Stok Opname dan Stok Terbuang berbagi `stok-opname/layar.tsx`. Inventori Stok memanggil bilah langsung. Acuan Produksi, Acuan Packing, Harga Produk, Penjualan, Rencana Produksi, Log Produksi, dan contoh dokumen memakai jalur `TabelCK`.
- Tes `keseragaman-daftar` memeriksa seluruh menu daftar yang ditemukan dari sidebar. Di laptop tes membandingkan lebar Cari dengan Supplier dan posisi vertikal Cari, filter pertama, serta Kolom. Di HP tes memeriksa susunan dua baris.

## Sisa untuk PM

Audit tidak menemukan menu daftar di sidebar yang masih mengatur lebar input cari sendiri.
