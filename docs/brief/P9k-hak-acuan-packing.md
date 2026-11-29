# P9k — Hak Acuan Packing untuk Inventory (PRD 203)

> Dibuat PM 29 Nov 2026 (owner 1 B). Untuk **C#1**, cabang `codex/p9k` dari `origin/main` (`.worktrees/p3`, jalur 1). Kecil.

## Lingkup
1. Prototipe `apps/web/app/central-kitchen/acuan-packing/**`:
   - Inventory boleh **membuat dan mengubah** Acuan Packing serta mengatur satuan kemasan. Saat ini `page.tsx:46` membatasi ke Owner/Manager.
   - **Hapus** tetap hanya Owner/Manager. Bagi Inventory tombol Hapus tidak tampil, termasuk di mode Ubah (PRD 195).
   - Cetak tetap untuk semua peran.
2. Tes Playwright per peran: Inventory bisa Buat dan Ubah tapi tidak melihat Hapus, Owner/Manager tetap lengkap. Tes lama yang mengharapkan Inventory hanya-lihat disesuaikan.
3. Cek silang cabang **P9f** (ditahan): `ck_simpan_acuan_packing` + `ck_atur_satuan_kemasan` menerima Inventory, `ck_hapus_acuan_packing` menolak Inventory. Bila belum cocok, perbaiki di `codex/p9f` (commit terpisah, cabang tetap ditahan) dan sebut di laporan.

## Wilayah berkas
`apps/web/app/central-kitchen/acuan-packing/**`, `tests/p9k-*` + tes acuan-packing yang ada, `DEV-P9k.md`, `QA-P9k.md`. Di cabang P9f: hanya berkas migrasi/tes P9f.

## Kriteria selesai
Typecheck, lint, build, dan Playwright acuan-packing (360/1280) lolos. Commit, push `codex/p9k`, lapor singkat, berhenti.
