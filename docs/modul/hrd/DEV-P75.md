# DEV P75 · Denda telat saat banding lupa absen

- P47 memakai jam masuk yang tercatat untuk menghitung `menitTelatGaji` setelah banding lupa absen disetujui. Pada jadwal 09.45 dengan toleransi 5 menit, masuk 10.06 dan pulang kosong menghasilkan 12 jam hadir, 21 menit dasar denda, dan telat berat. Jam masuk kosong atau banding Telat yang disetujui menghasilkan dasar denda nol.
- P53 mengambil `menitTelatGaji` langsung dari `hitungJamAbsen`. Keputusan 137 tentang hadir tanpa jam pulang dan keputusan 138 tentang lembur CK dari jam lengkap tetap tercakup tes P53.
- Tiga tes baru memeriksa jam pulang kosong, jam masuk kosong, dan dua banding yang disetujui pada hari yang sama. Harapan tes lama tetap sama.

## Pemeriksaan pemakai

Riwayat Absen Outlet memakai `menitTelat` untuk label dan ringkasan telat di [halaman P47](../../../apps/web/app/outlet/riwayat-absen/page.tsx). P53 memakai `menitTelatGaji` untuk memilih jenjang denda, termasuk di pembanding K20. `telatBerat` hanya dibaca tes. Karena kedua nilai dasar denda tidak dibaca layar, P75 tidak memerlukan tangkapan layar.

SQL [Riwayat Absen](../../../supabase/migrations/20261213004700_hrd_riwayat_absen.sql) menghitung selisih waktu untuk menentukan `bisa_banding_telat`. Pencarian fungsi SQL tidak menemukan pemakai atau perhitungan `menitTelatGaji` maupun `telatBerat`.

Bukti ada di [QA P75](QA-P75.md).
