# QA-BUG-84 · Garis fokus subkelompok

| Kriteria | Hasil | Bukti |
|---|---|---|
| Ring fokus utuh | Lulus | Tab mencapai tautan inline dan menampilkan garis solid 2 px dengan offset −4 px. |
| Tinggi subkelompok tertutup 0 px | Lulus | Terukur 0 px pada lebar 1280 dan 360 di Chromium. |
| Isi tertahan saat buka-tutup | Lulus | Pembungkus memakai `overflow: hidden` saat terbuka dan pada 140 ms di kedua arah. |
| Tes tengah transisi | Lulus | Tinggi pada 140 ms berada di antara 0 px dan tinggi terbuka penuh. |

## Pemeriksaan lokal

- Chromium 1280 dengan Next dev dan Supabase jalur 3: 4 lulus, meliputi 2 BUG-84 dan 2 P170 khusus subkelompok. Jalur 3 dimatikan setelah tes.
- 41 tes unit ruang kerja lulus, begitu pula ESLint berkas yang diubah dan `git diff --check`.
- Build produksi, suite penuh, dan tangkapan layar belum diverifikasi ulang pada perbaikan CI ini.
