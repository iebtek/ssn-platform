# DEV P13d — Form CK selebar Penjualan

- Acuan dari layar Penjualan asli dan tangkapan owner di `referensi-lebar-penuh/`. Di Playwright 1536 px, Penjualan sebelum perubahan berukuran 1.224 px saat sidebar terbuka dan 1.404 px saat dikecilkan. Stok Opname awal tetap 1.100 px.
- `formHalaman` mengikuti lebar Penjualan. Inventori dan layar stok memakai kelas itu melalui alias `formLayout`. PO dan Faktur memakai kelas yang sama serta mempertahankan `min-w-0` yang sudah dipakai sebelumnya. Override Penjualan dilepas karena kelas bersama sudah memberi hasil yang sama.
- Isian, tabel, dan bilah bawah mengikuti lebar wadahnya. Lebar kolom yang disengaja, CSS sidebar, dialog, daftar, dan CSS cetak tetap memakai pola yang sudah ada.

## Sisa untuk PM

`max-w-invoice` masih dipakai oleh contoh gaya Faktur di `apps/web/app/gaya/b/faktur/page.tsx`. Halaman contoh di luar CK ini tetap memakai lebar acuan lamanya. Tidak ada sisa pemakai batas itu di halaman CK.
