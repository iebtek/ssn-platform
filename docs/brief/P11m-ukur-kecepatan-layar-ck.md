# P11m: Ukur dan perbaiki kecepatan layar CK yang kini membaca database

> Dibuat PM 30 Nov 2026 (owner ACC 1 A). Untuk **C#2**, cabang `codex/p11m` dari `origin/main` (`.worktrees/p4`, jalur 2).
> Dasar: target kecepatan CLAUDE.md (HP asli, 4G): buka ≤ 2 dtk, pindah layar ≤ 0,5 dtk, simpan ≤ 1 dtk. P11d–P11g mengganti data contoh dengan database.

## Lingkup
1. Siapkan data volume hari-H di database lokal (perkiraan 3 bulan operasi: ±130 bahan, ±60 produk + varian, ±30 supplier, ratusan PO/Faktur, Rencana/Log harian, Penjualan harian, Stok Opname mingguan) lewat skrip seed khusus ukur (bukan seed bawaan, tanpa data owner).
2. Ukur di build produksi lokal dengan throttling 4G + CPU 4× (Playwright/CDP), peran Owner dan Inventory, lebar 360:
   - buka pertama: Beranda CK, Rencana, Log, Penjualan, Harga Produk, Inventori Stok, Detail Stok, Acuan Produksi;
   - pindah antar menu tersebut;
   - simpan Rencana, Log masak/packing, Nota.
   Catat juga waktu RPC (`explain analyze`) untuk panggilan terberat (`ck_beranda`, `ck_daftar_stok`, `ck_log_produksi`, `ck_rencana`, daftar Penjualan).
3. Perbaiki yang melewati target: indeks, query RPC, mengurangi panggilan berulang/berantai, paginasi di server. Jangan mengubah tampilan atau aturan bisnis.
4. Migrasi (bila perlu) mulai stempel `20261201002500` (cek tidak bentrok dengan cabang lain).

## Hasil
- `docs/modul/produksi-ck/DEV-P11m.md`: tabel sebelum/sesudah per layar dan aksi, penyebab lambat, perbaikan.
- Skrip ukur bisa diulang (`scripts/ck/ukur-kecepatan.*`), tidak masuk CI (hemat menit).

## Wilayah berkas
- `scripts/ck/`, `supabase/migrations/`, `supabase/tests/`, query di `apps/web/**/data.ts`/`sesi.ts` bila perlu (tanpa ubah tampilan), `docs/modul/produksi-ck/DEV-P11m.md`.

## Kriteria selesai
- pgTAP, typecheck, lint, unit, build lulus; spec layar yang query-nya diubah lulus. Commit, push, lapor singkat, berhenti.
