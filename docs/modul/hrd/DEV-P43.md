# DEV P43 · Titik GPS CheckPoint

Migrasi `20261210004800_hrd_titik_gps_asli.sql` memperbarui enam baris `hrd.titik_logistik` dengan kode 00–05, memakai [acuan titik lokasi](titik-lokasi.md) dan radius 100 m. Nomornya menyusul migrasi P42 `20261210004700`, versi terakhir di `origin/main` saat P43 dibuat. Pembaruan memakai kunci outlet dan hanya menyentuh lintang, bujur, serta radius. CheckPoint lama menyimpan jarak dan radiusnya sendiri sehingga catatan lama tidak dihitung ulang.

Tes SQL P38/P42 memasang titik fiktif dalam transaksi yang dibatalkan di akhir tes. Tes browser P38 membaca titik CK dari RPC daftar sebelum menyimulasikan GPS di dalam radius, lalu memakai titik di luar radius untuk kedatangan offline. Tes browser P42 sudah memakai respons RPC tiruan yang menyertakan titik dan radius sendiri.
