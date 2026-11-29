# P9e — Tes goyah WebKit + cakupan tes domain penuh

> Dibuat PM 29 Nov 2026 (owner 1 A). Satu agent: C#2, cabang `codex/p9e` (`.worktrees/p4`, jalur 2) dari `origin/main` terbaru. Tanpa perubahan tampilan atau aturan bisnis.

## Masalah
1. **Tes goyah WebKit-360** gagal sesekali tanpa ada perubahan terkait, sehingga CI `main` harus diulang:
   - `tests/p3-data-induk.spec.ts` "P3 · daftar, buat, ubah dan hapus" (baris Supplier, ±baris 39). Gagal di CI `main` 29 Nov (setelah gabung P9a), hijau setelah diulang.
   - Riwayat sebelumnya: `p5-stok` "Detail Stok" dan `alur-stok` (sudah ditangani P8h3). Cek apakah polanya sama.
2. **Gerbang cakupan domain** hanya menghitung `src/*.ts`. Folder `src/produksi/` (P9a) dan `src/impor/` (P9c) belum ikut dihitung (`packages/domain/package.json`, skrip `coverage`).

## Lingkup
- Cari penyebab goyah dari log CI yang gagal (`gh run view <id> --log-failed`, mis. run `main` 29 Nov setelah `9cc8a2d`) dan dari pola tes lain yang sudah stabil (P7u, P7w, P7x, P8h3). Perbaiki **cara tes menunggu** (tunggu data atau respons, bukan `waitForTimeout`). Jangan menaikkan batas waktu tanpa alasan, jangan menambah `retries`, dan jangan melewati tes.
- Bila penyebabnya ada di aplikasi (mis. tombol bisa diklik sebelum data siap), laporkan ke PM dulu, jangan langsung ubah layar.
- Bukti stabil: jalankan tes itu ≥ 20× berturut-turut di WebKit-360 lokal (`--repeat-each`), lalu catat hasilnya di QA.
- Cakupan: ubah gerbang menjadi `src/**/*.ts` (kecualikan berkas tes dan berkas kasus `.mjs`), tetap ≥ 90%. Bila turun di bawah 90%, tambah contoh kasus pada fungsi yang belum teruji. Jangan menurunkan ambang.

## Wilayah berkas
`tests/p3-data-induk.spec.ts`, berkas bantu tes di `tests/` yang dipakainya, `packages/domain/package.json` (skrip coverage), `packages/domain/test/**` dan tes baru di `packages/domain/src/**` (berkas `*.test.*` saja), `docs/modul/platform/DEV-P9e.md`, `QA-P9e.md`. Jangan menyentuh `apps/web/app/central-kitchen/**` (Beranda P9d sedang berjalan) atau logika `packages/domain/src/**/*.ts`.

## Kriteria selesai
- Tes Supplier lolos 20× berturut-turut di WebKit-360 lokal, dan penyebab goyahnya dijelaskan di DEV.
- `pnpm --filter @ssn/domain test` lolos dengan gerbang `src/**`, angka cakupan disebut di QA.
- Typecheck dan lint lolos. Commit, push, lapor singkat.
