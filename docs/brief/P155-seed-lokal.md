# P155 · Data contoh lokal `seed-p3a.sql` berhasil dimuat lagi (cabang `codex/p155`)

**Tujuan:** reset database uji lokal gagal di `supabase/seed-p3a.sql` (pemeriksaan peran pembelian, `ck_simpan_po`), dilaporkan empat agent pada 25 Des 2026. Tugas teknis murni: hanya data uji lokal; tanpa `apps/`, migrasi, perubahan hak akses, atau data Staging/Production.

## Diminta
Cari sebabnya, lalu perbaiki di sisi seed (mis. menjalankan sebagai akun contoh berperan yang sah). **Jangan** melonggarkan pemeriksaan peran di fungsi database. Bila sebabnya ternyata cacat di fungsi database atau migrasi, berhenti dan laporkan ke PM.

## Bukti
`pnpm jalur` reset dari nol berhasil memuat seed (jalur kosong milik tugas ini, jangan mereset jalur agent lain), pgTAP tetap lulus. Sebut bila seed ini juga dipakai CI atau Staging. DEV-P155 dan QA-P155 di `docs/modul/platform/`. Push sekali.
