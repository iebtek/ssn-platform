# QA P76 · Revisi hasil uji Jadwal

| Butir | Hasil sementara | Bukti |
| --- | --- | --- |
| 1 | Terpasang | Build lokal dan regresi P49 lulus. Klik tautan kosong sampai tab Omzet Majoo masih perlu diuji. |
| 2 | Lolos | Playwright Chromium 360 mengulang klik 50 yang tertahan sebelum perbaikan. Setelah perbaikan, Tambah orang dan snapshot masing-masing menampilkan 32 baris dari 25 pada Chromium 360 dan 1280. |
| 3 | Lolos tes domain | Enam tes Jadwal lulus. Kasus baru memeriksa `Outlet asal 00-Central Kitchen` dan kode saat nama tidak tersedia. |
| 4 | Lolos | Chromium 1280 mengukur selisih dasar tombol dan isian maksimal 1 px. Chromium 360 memeriksa posisi tombol di bawah isian dan di dalam layar. |
| 5 | Server lolos, kalender tertunda | 74 tes SQL P49 lulus di Supabase lokal C#4, termasuk penolakan tanggal lampau. Pilihan tanggal di kalender belum diuji. |
| 6–13 | Belum diuji | Menunggu kelanjutan implementasi. |

Regresi Playwright P49 Chromium 360 lulus 11 tes. Playwright P76 Chromium 360 dan 1280 lulus enam tes. Build lokal P76 dan pemeriksaan tipe lulus.

Tangkapan layar P76, uji HP asli, alur pilih berkas Majoo, dan pratinjau cabang belum diperiksa.
