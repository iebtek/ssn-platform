# QA P95 · Tes Periode gaji P92

| Butir | Hasil | Bukti |
| --- | --- | --- |
| 1. Reproduksi semua selisih | Lulus | Semua migrasi main terpasang di database lokal baru. Dari 144 tabel yang diperiksa, hanya `hrd.checkpoint_hanya_tiba` berbeda: 1 baris aktual dan 0 di daftar lama. P92 berhenti di pengaman dengan kode 1. |
| 2. Daftar bawaan P91 | Lulus | Selisih ditutup dengan satu entri. Sesuai keputusan PM, fungsi `pastikanBersih` tetap sama. Pemeriksaan terpisah mengonfirmasi jumlah 2 ditolak untuk tabel dengan bawaan 1. |
| 3. Gagal-lulus dan baris asing | Lulus | P92 keluar dengan kode 0 sesudah perubahan. Tes menyisipkan satu Crew sintetis di transaksi yang dibatalkan dan memastikan pengaman menolaknya. Tes gagal dini terpisah mengonfirmasi cron aktif dipulihkan, data contoh dibersihkan, dan koneksi uji ditutup. |
| 4. Baca dan revisi | Lulus | Skrip mencapai pesan hasil akhir Baca. Skenario perubahan bonus, tanda usang, dan tunggu kunci selama penutupan menguji revisi sampai selesai. |

`pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus. Lint mencatat 3 peringatan pada berkas yang tidak diubah. Vitest mencatat 435 lulus dan 2 dilewati, serta tes Node di DB dan web masing-masing 2 dan 10 lulus. Pengukuran cakupan domain juga lulus.

## Belum terbukti dan temuan

- Pengaman menerima jumlah nol pada tabel dengan bawaan positif. Cek terpisah membuktikannya dengan simulasi 1 menjadi 0. Perilaku ini dipertahankan sesuai keputusan PM.
- Uji database lokal memakai nama proyek khusus P95 melalui pemuat sementara di luar repo. Hasil pada kontainer GitHub Actions menunggu CI cabang.
- Playwright tidak dijalankan karena P95 mengubah skrip tes database dan tidak mengubah layar.
