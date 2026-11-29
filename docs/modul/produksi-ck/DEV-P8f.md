# DEV P8f — Penjualan dan Harga Produk

- Grup **Penjualan** berisi **Harga Produk** dan **Penjualan**. Rute `/central-kitchen/penjualan-ke-outlet/` tetap bisa dipakai. **Pembeli** ada di grup **Data Utama**.
- Form Penjualan dan Pembeli mengisi segmen terakhir di jejak halaman dari data yang sedang dibuka. Tautan nama menu menutup form dan kembali ke daftar pada rute yang sama.
- Katalog contoh dan varian jual dipakai bersama. Harga yang disimpan, Draf, Final, dan Void berlaku untuk tab yang sama melalui `sessionStorage`. Final mengurangi stok contoh, termasuk saat pengguna menyetujui stok minus. Void mengembalikannya.
- Migrasi `20261129000200_ck_pembeli.sql` menyediakan tabel `ck.pembeli`, tampilan baca `ck_pembeli`, dan RPC simpan/hapus. Semua peran CK boleh baca, Owner/Manager/Inventory boleh simpan, dan hanya Owner/Manager boleh hapus. Hapus menyembunyikan data dengan penanda hapus seperti Supplier.
- Penjualan masih memakai empat Pembeli contoh sesuai brief. Saat integrasi, isi pemilih dari Pembeli aktif dan tambahkan relasi Penjualan ke Pembeli serta cek sebelum menghapus Pembeli yang sudah dipakai.
- `_bersama/kop-cetak.tsx` memakai logo resmi dari `public/brand/`. Nota A4 dan PO sudah memakainya. Kartu resep dan cetak Log mengikuti jadwal PM.
