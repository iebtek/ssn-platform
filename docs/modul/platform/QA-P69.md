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

Belum diuji pada P69 adalah Playwright lokal dan HP asli. Brief ini mengubah nama berkas migrasi dan tes unit. Status CI cabang, CI main dan migrasi Staging menunggu pemeriksaan PM.
