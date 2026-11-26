# Brief P0f — Hemat menit GitHub Actions

> Dari PM, 26 Nov 2026. Untuk Codex **C#3**, **chat baru**. Baca `AGENTS.md` dulu.
> Cabang: `codex/p0f` dari `main`. Worktree: `.worktrees/p0f`.
> Tidak ada agent lain yang sedang mengubah `.github/workflows/**`. Jangan mengubah kode aplikasi, migrasi, atau tes itu sendiri.

## Latar
Repo private, jadi jatah gratis GitHub Actions 2.000 menit per bulan. Setelah P2b, satu push memakan sekitar 20 menit CI (tes database, 80 contoh fixture, build, dan Playwright Chromium + WebKit), ditambah workflow lain. Sekitar 370 menit sudah terpakai dalam 1–2 hari kerja. Bila jatah habis, CI berhenti dan penyeimbang utama kerja Codex hilang.

## Lingkup
1. **Ukur dulu**: catat durasi per langkah CI dan workflow lain dari run terakhir (`gh run view`), dan menit per bulan saat ini. Tulis angkanya di DEV.
2. **Jalankan hanya yang terdampak di cabang `codex/*`**, berdasarkan berkas yang berubah dibanding `main`:
   - Tes database, fixture CK, dan uji bersamaan hanya bila `supabase/**`, `packages/domain/**`, `packages/db/**`, atau `scripts/ck/**` berubah.
   - Build dan Playwright hanya bila `apps/web/**`, `packages/ui/**`, `packages/db/**`, `packages/domain/**`, `tests/**`, atau konfigurasi build berubah.
   - Perubahan hanya dokumen (`docs/**`, `*.md`) tidak menjalankan tes berat.
   - Typecheck, lint, dan unit test tetap jalan bila ada kode yang berubah.
3. **Push ke `main` selalu menjalankan semua tes** (jaring pengaman sebelum Staging).
4. **Batalkan run lama** di cabang yang sama saat ada push baru (`concurrency` dengan `cancel-in-progress` untuk cabang selain `main`).
5. **Cache** yang aman dan resmi bila mempercepat: browser Playwright, image Docker Supabase bila memungkinkan. Ukur sebelum dan sesudah.
6. Workflow lain (`cadangan.yml` uji perubahan, `uji-pulih.yml`, `staging.yml`) dicek dengan aturan yang sama. Jangan mengubah jadwal malam dan bulanan, dan jangan mengubah perilaku ke `ssn-staging`.
7. Pemicu `pull_request` dipertahankan hanya bila tidak menggandakan run untuk commit yang sama.

## Kriteria selesai
- [ ] CI hijau di `codex/p0f`. Buktikan dengan contoh: commit hanya dokumen, commit hanya layar, dan commit hanya database, masing-masing menjalankan bagian yang tepat (boleh lewat cabang uji sementara yang lalu dihapus).
- [ ] Perkiraan menit per push sebelum dan sesudah, dan perkiraan menit per bulan dengan ritme kerja sekarang, ditulis di `docs/modul/platform/DEV-ci.md` dan `QA-ci.md`.
- [ ] Push ke `main` tetap menjalankan semua tes.
- [ ] `git diff --stat main...codex/p0f` hanya menyentuh `.github/workflows/**`, skrip CI pendukung, dan dokumen di atas.
- [ ] Laporan singkat ke PM. Tidak perlu pratinjau lokal.

## Di luar lingkup
Mengurangi atau menghapus tes, mengganti penyedia CI, membuat repo publik.
