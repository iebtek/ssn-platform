# QA P69 · Hasil uji lokal

| Kriteria | Hasil dan bukti |
| --- | --- |
| Isi migrasi P46 tetap sama | Lulus. Git mendeteksi dua rename R100. |
| Migrasi berurutan dari database bersih | Lulus. Supabase lokal C#3 menerapkan 139 migrasi. Urutan akhir 20261211005200 → 20261211005900 → 20261211005901 → 20261211005902 → 20261211010000 → 20261211010001. |
| Regresi SQL | Lulus. 2.680 cek dari 73 berkas pgTAP, termasuk p46_absensi.test.sql. |
| Skema public sebelum dan sesudah | Lulus. Keluaran pembentukan tipe dari kedua database lokal identik byte demi byte. |
| Cakupan baris domain minimal 91% | Lulus. 89,24% → 91,42%. Vitest mencatat 352 lulus dan 2 dilewati. Pengukur cakupan mencatat 338 lulus dan 2 dilewati. Tes impor domain juga lulus. |
| Pemeriksaan repo | Lulus. pnpm typecheck, pnpm lint, pnpm test dan pnpm build. Lima tes pemilih CI juga lulus. |

Database uji dibuat terpisah pada port C#3. Kedua proyek database uji sudah dimatikan.

## Revisi tes WebKit

| Pemeriksaan | Hasil |
| --- | --- |
| P9t, P9x, dan P36 di laptop | Lulus 42 tes. Masing-masing 14 pada WebKit 360 px, Chromium 360 px, dan Chromium 1280 px. Supabase jalur 3 dimatikan sesudah tes. |
| Pemeriksaan repo | Typecheck, lint, tes unit, dan build jalur lokal lulus. Cakupan domain 91,42%. |
| Cakupan CI cabang | Pemilih tetap mengembalikan suite penuh. Daftar Playwright WebKit memuat ketiga kasus yang sebelumnya gagal. |

Belum terbukti adalah hasil WebKit Linux sesudah revisi, CI main, migrasi Staging, dan HP asli. Laporan CI lama untuk P36 hanya membuktikan kedua respons habis waktu. Hubungan dengan kegagalan dekode PNG masih perlu dikonfirmasi dari hasil Linux berikutnya.
