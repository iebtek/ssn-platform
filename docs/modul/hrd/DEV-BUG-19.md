# DEV BUG-19 · Impor omzet Majoo

Pembaca Detail Penjualan sekarang mencari label Total Penjualan dan Total Transaksi di setiap kolom pada baris sebelum judul tabel. Nilai diambil dari sel tepat di kanan masing-masing label. Ini mencakup susunan A–B dan K–L.

Perubahan kode ada di `packages/domain/src/hrd/impor-omzet-jadwal.ts`. Tes di `packages/domain/test/jadwal-cases.mjs` memakai transaksi fiktif untuk membuktikan bahwa angka ringkasan di K–L cocok dengan transaksi dan menghasilkan omzet harian yang diharapkan. Pemeriksaan tanggal, Outlet, transaksi berulang, dan batas impor tetap memakai aturan P50.

Acuan yang dikonfirmasi PM adalah keputusan Owner No. 69 dan brief P50. Paket perbaikan, tes, dan catatan BUG-19 digabung dalam satu commit sesuai keputusan PM.
