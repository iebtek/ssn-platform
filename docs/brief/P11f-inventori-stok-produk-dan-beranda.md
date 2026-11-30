# P11f: Inventori Stok induk–varian, Detail Stok produk, dan Beranda dari database

> Dibuat PM 30 Nov 2026. Untuk **C#3**, cabang `codex/p11f` dari `origin/main` (`.worktrees/p5`, jalur 3).
> Acuan: `skema-fase2.md` bagian 9.3 (baris Inventori Stok dan Beranda) dan bagian 7 butir 10, keputusan owner K1 (bagian 8), prototipe P9u (kelompok induk–varian) dan Beranda yang sudah owner setujui, "Sisa untuk PM" di `DEV-P11e.md`. **Tampilan tidak diubah.**

## Lingkup
1. **Database** (migrasi mulai `20261201002000`, pgTAP wajib):
   - `ck_daftar_stok` diperluas: produk induk (belum dikemas) dan varian dengan saldo masing-masing, kolom Hasil Produksi / Pakai Produksi / Terjual, rujukan induk untuk pengelompokan. Bahan baku fase 1 tetap sama.
   - Detail Stok produk: Pergerakan Stok + harga modal. Riwayat Harga Beli tetap hanya untuk bahan. Pergerakan Terjual membawa rujukan Nota (id + nomor) untuk tautan.
   - `ck_beranda()` mengganti bagian `[Contoh]` Beranda: produksi hari ini, belum dikemas, kurang untuk rencana, penjualan, waste. Ikuti bentuk data yang sudah dipakai `beranda/data.ts`.
   - Modal dan nilai rupiah hanya untuk peran yang boleh (skema bagian 1); akun di luar CK ditolak.
2. **Inventori Stok**: kelompok induk–varian P9u memakai data database, menggantikan `contoh-kelompok.ts`. Klik induk/varian membuka Detail Stok masing-masing. Kolom Terjual dan tautan ke Nota dari baris pergerakan Terjual.
3. **Beranda**: `beranda/data.ts` memakai `ck_beranda()`; hapus data contoh Beranda yang tidak terpakai lagi (`beranda/contoh.ts`, impor contoh Rencana/Penjualan).
4. Lencana "Prototipe" **tetap** (dihapus serentak setelah gelombang 3).

## Di luar lingkup
- Layar Acuan, Rencana, Log, Penjualan, Harga Produk (P11c/P11d/P11e).
- Riwayat Harga Jual (menunggu audit T4).

## Tes
- pgTAP: saldo induk dan varian setelah Log + Packing + Penjualan Final/Void, kolom Hasil/Pakai/Terjual, akses per peran, `ck_beranda()` berisi angka yang benar untuk satu hari fixture.
- Playwright Chromium 360/1280 dengan database lokal: kelompok induk–varian tampil, cari varian menampilkan induk, Detail Stok produk dengan pergerakan dan tautan Nota, Beranda tanpa `[Contoh]`, akun di luar CK ditolak.
- Regresi Inventori Stok (`p5-*`, `p9r-*`, `p9u-*`, `alur-stok`, `keseragaman-daftar`) tetap lulus; tes yang bergantung data contoh dipindah ke fixture database.
- Typecheck, lint, unit, build lulus.

## Wilayah berkas
- `supabase/migrations/20261201002000_*` ke atas, `supabase/tests/`, `packages/db`, `apps/web/app/central-kitchen/inventori-stok/`, `beranda/`, `tests/`, `docs/modul/produksi-ck/DEV-P11f.md`, `QA-P11f.md`.

## Kriteria selesai
- Inventori Stok dan Beranda memakai data database tanpa perubahan tampilan.
- Commit, push, lapor singkat, berhenti.
