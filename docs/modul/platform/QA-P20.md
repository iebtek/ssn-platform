# QA P20 — Tanda cek PM dan status CI main

- `py_compile` dan 19 tes Python panel serta papan lulus. Tes tanda PM mencakup berkas hilang, format salah, ambang 10 dan 30 menit, serta umur yang melewati tengah malam.
- Tes kartu mencakup CI terbaru lulus, antre, dan gagal, serta run yang dilewati atau belum mencakup commit gabungan. Tes baru gagal pada cadangan lama yang mengambil status CI lebih tua.
- Cadangan dibuat sebelum pemasangan. Salinan repo identik dengan skrip lokal. Data `papan.json`, `tugas-ok.json`, dan `agents.json` tidak diubah.

## Cuplikan render asli panel

Keluaran `tampil()` dari skrip yang terpasang, pada terminal uji selebar 38 kolom. Jam, berkas PM, dan riwayat CI adalah data uji. Cuplikan membuang kode warna, sementara tes memeriksa warna kuning dan merah dari keluaran asli.

```text
AGENTS                       19:25:00
┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄
C#1 ○ new                   unknown·?
PM cek —
─────────────────────────────────────

AGENTS                       19:25:00
┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄
C#1 ○ new                   unknown·?
PM cek 19:25 ✓
─────────────────────────────────────
┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄
P14c-3 Sinkronisasi Wallet
✓Agt ✓Psh ✓CI ✓Main ◐Stg ○OK ○Prod
▸ deploying to Staging
┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄

PM cek 19:02 ⚠ sudah 23 mnt

PM cek 18:54 ⚠ sudah 31 mnt

```

Panel interaktif Owner dan respons GitHub nyata belum diuji. Playwright dan Supabase tidak dijalankan karena P20 mengubah alat terminal.

Typecheck, lint, tes unit repo, dan build Webpack lulus.
