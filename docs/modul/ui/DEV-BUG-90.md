# DEV-BUG-90 · Label pilihan Periksa foto

## Hasil

`Periksa foto` kini memakai `ProductFilter` bersama dengan `tampilkanStatusTunggal`. Saat nol pilihan tombol hanya menampilkan `Status`, saat satu pilihan menampilkan label statusnya, dan saat beberapa pilihan menampilkan jumlah pilihan. Pembersihan dan pembukaan ulang tetap memakai state filter yang sama.

Pemakai yang diperiksa adalah `ProductFilter` dan `apps/web/app/head-office/periksa-foto/page.tsx`. Pengecualian `Status` pada Inventori Stok dan pemilih nama Outlet pada Lapor Kerusakan tidak diubah. Logika penyaringan baris, status stok, dan nama Outlet tetap sama.

Tes `tests/p88-status-foto.spec.ts` menambah pemeriksaan nol, satu, banyak, bersihkan, dan buka ulang. Pola tampilan mengikuti acuan `docs/panduan/design-system/filter-pagination.html` dan pemakaian `tampilkanStatusTunggal` di Inventori Stok.
