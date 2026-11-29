# DEV P9n — Pagination seragam

- `TabelCK` selalu memberi ruang tersisa kepada wadah tabel. Hapus prop `ringkas` dari `TabelCK` dan `DaftarInduk` beserta pemanggilan di Pembeli, Penjualan, dan Harga Produk. Perubahan di tabel bersama terbatas pada penghapusan opsi itu untuk memudahkan penggabungan dengan P9j.
- Pembeli memakai subjudul **Daftar pembeli Central Kitchen** mengikuti Supplier. Wadah daftar Penjualan mengikuti pola pengisian tinggi dari daftar Supplier dan Purchase Order. Harga Produk kembali memakai pengisian tinggi bawaan `TabelCK`.
- Tes membaca tautan sidebar CK setelah grup dibuka. Beranda dikecualikan secara eksplisit. Setiap daftar diukur saat pertama dibuka dan setelah pencarian tanpa hasil. Pembanding jarak pagination adalah Supplier pada ukuran yang sama.
