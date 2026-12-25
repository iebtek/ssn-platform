# P157 · CI: semua image Supabase tahan batas unduhan, dan tes rapuh (cabang `codex/p157`)

**Tujuan:** sesudah P154 CI `main` masih merah karena `toomanyrequests` dari image lain (run 51759115585 percobaan 1), dan dua tes bergantung waktu muat. Teknis murni (mandat teknis): tanpa `apps/`, `supabase/`, biaya, akun, atau rahasia baru.

## Butir (satu commit per butir)
1. **Image.** Cari semua image yang ditarik `supabase start`/`pnpm jalur` di CI (postgres, gotrue, postgrest, kong, storage-api, postgres-meta, realtime, dll.). Buat unduhannya tahan pembatasan dengan cara gratis paling sederhana (cache GitHub Actions dan/atau coba ulang berjeda, atau registry cadangan yang didukung Supabase CLI). Perhatikan batas cache 10 GB dan lama job (55 menit). Baca `docs/modul/platform/DEV-P154.md`. Jumlah tes tidak boleh berkurang.
2. **Tes rapuh.** `tests/p11l-alur-satu-hari.spec.ts` ~304 (tombol `Buat dokumen` bisa cocok dua elemen saat daftar kosong); periksa pola sama di spec `p3a`, `p9j`, `p14t`, `p14c-1`. Jangan melonggarkan pemeriksaan.

## Bukti
Tes skrip, YAML valid, spec yang diubah lulus di 360 dan 1280. Sesudah push, CI cabang dijalankan PM dua kali untuk membuktikan cache dipakai. DEV-P157 dan QA-P157 di `docs/modul/platform/`. Push sekali.
