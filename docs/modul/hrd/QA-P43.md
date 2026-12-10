# QA P43 · Titik GPS CheckPoint

| Kriteria | Hasil dan bukti |
| --- | --- |
| Migrasi dari kosong | `supabase db reset --local` di jalur 1 menerapkan 124 migrasi, terakhir `20261210004800_hrd_titik_gps_asli.sql`. |
| Nilai titik dan radius | pgTAP mencocokkan enam baris kode 00–05 dengan acuan lokasi dan radius 100 m. |
| CheckPoint di dalam radius | RPC mencatat posisi di pin Loceret sebagai **Tepat**, jarak di bawah 1 m dan tanpa alasan lokasi. |
| CheckPoint di luar radius | RPC menolak posisi sekitar 500 m dari pin Loceret ketika alasan lokasi belum diisi. |
| Regresi SQL | 2.506 asersi lulus dalam 67 berkas, termasuk skenario P38/P42. |
| Regresi browser | 30/30 lulus. Spec CheckPoint dan Pengambilan Faktur P38 serta CheckPoint P42 lulus di Chromium 360, Chromium 1280, dan WebKit 360. |
| Pemeriksaan proyek | Typecheck, lint, unit, dan build Webpack lulus. Lint mencatat dua peringatan lama di `hrd-review.js`. |

Pemeriksaan memakai GPS sintetis. Ketepatan pin di lapangan, khususnya area dalam Outlet Kaliombo dan titik CK, serta penerapan migrasi di Staging belum diuji.
