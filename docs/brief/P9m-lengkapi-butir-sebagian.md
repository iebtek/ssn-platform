# P9m — Lengkapi butir "Sebagian" audit yang hanya soal layar

> Dibuat PM 29 Nov 2026 (owner 2 A). Untuk **C#2**, cabang `codex/p9m` **dari `origin/codex/p9i`** (P9i sedang menuju `main`; `.worktrees/p4`, jalur 2). Dasar: `docs/modul/produksi-ck/AUDIT-FASE2-PROTOTIPE.md` versi P9i (butir berstatus **Sebagian**).

## Lingkup
1. Pilah semua butir **Sebagian** menjadi tiga kelompok. Tulis hasilnya di DEV-P9m sebelum mengerjakan:
   - **A. Bisa dikerjakan sekarang**: hanya layar prototipe, memakai komponen dan pola yang sudah ada, tanpa tafsir aturan baru.
   - **B. Butuh database**.
   - **C. Butuh tata letak baru atau keputusan owner**. Tulis pertanyaannya singkat.
2. Kerjakan **hanya kelompok A**, dengan data contoh. Satu commit per layar supaya mudah ditinjau.
3. Perbarui status butir di AUDIT-FASE2-PROTOTIPE.md (kelompok A menjadi "Ada di prototipe" dengan bukti).

## Batasan
- Tanpa tata letak baru (`AGENTS.md` "Contoh dulu sebelum menata"). Ragu = kelompok C.
- Wilayah: `apps/web/app/central-kitchen/{acuan-produksi,acuan-packing,rencana-produksi,log-produksi,penjualan-ke-outlet,harga-produk}/**`, tes Playwright terkait + `tests/p9m-*`, DEV/QA-P9m, dan AUDIT-FASE2-PROTOTIPE.md.
- **Jangan menyentuh** `_bersama/**`, `page.tsx`/`beranda/**`, dan menu fase 1 (C#3 sedang mempercepatnya), juga `packages/domain/src/**` dan migrasi.

## Kriteria selesai
Typecheck, lint, build, dan Playwright fase 2 (360/1280) lolos. Commit, push `codex/p9m`, lapor singkat: jumlah A/B/C dan daftar pertanyaan kelompok C. Lalu berhenti.
