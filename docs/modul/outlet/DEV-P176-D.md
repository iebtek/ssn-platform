# DEV P176-D · Faktur Pembelian Outlet

## Keputusan Owner 28 Des 2026

- Isian barang di HP memakai kartu per barang. Daftar dan detail baca saja memakai tabel geser.
- Status Final bernama **Diterima** dan cetak hanya tersedia selama status itu berlaku.
- Pembaca foto nota yang sama dipakai untuk CK dan Outlet. Regresi CK memakai hasil baca sintetis. Integrasi menggunakan layanan dan konfigurasi yang sudah tersedia.
- Stok fisik menerima kuantitas tanpa harga saat Final. Kuantitas tersebut tidak ikut membobot harga modal sebelum Cek Harga menetapkan nilainya.
- Draf lama boleh difinalkan setelah outlet Tutup. Dokumen baru di outlet Tutup ditolak.
