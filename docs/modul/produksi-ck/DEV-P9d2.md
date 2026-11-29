# DEV P9d2 — Beranda CK

- Kartu Stok perlu dibeli tetap memakai komponen daftar dan kaki kartu Beranda. Daftar tautannya di halaman Beranda kini berisi Buka Purchase Order saja.
- `beranda/contoh.ts` menampung pelengkap khusus peragaan. Ringkasan memakai hasil Rencana dan Log yang sudah ada, lalu melengkapinya hingga enam produk dan enam bahan yang kurang. Contoh diberi awalan [Contoh] dan tidak dibuat sebagai transaksi. Lepas pelengkap dari `beranda/data.ts` saat daftar membaca data produksi fase 2.
- Penjualan contoh harian 90 hari juga berada di berkas itu dan dijumlahkan dengan Nota contoh Final di sesi. Pembelian tetap berasal dari RPC Beranda. Grafik memakai kurva `monotone` dengan dasar nol. Tab 3 bulan tetap mengelompokkan hari per pekan.
- Posisi, tinggi, dan pemuatan grafik mengikuti kode Beranda yang sudah ada. Perubahan di `page.tsx` hanya daftar tautan, sedangkan perhitungan data dan kurva berada di `beranda/data.ts` dan `beranda/grafik.tsx` untuk memudahkan penggabungan dengan P9j.
