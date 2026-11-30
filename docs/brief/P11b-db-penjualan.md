# P11b: Database Penjualan dan Harga Produk

> Dibuat PM 30 Nov 2026 (owner: prototipe fase 2 OK semua). Untuk **C#3**, cabang `codex/p11b` (`.worktrees/p5`, jalur 3).
> Acuan utama: `docs/modul/produksi-ck/skema-fase2.md` bagian 1 (hak), 3 (tabel Penjualan), 4 (RPC), 7 butir 7–9, dan **9.3 baris Penjualan** (final).

## Dasar cabang
- Buat `codex/p11b` dari `origin/codex/p9l`. Cabang itu memuat database Acuan/Rencana/Log: produk jenis Varian, `ck.catat_pergerakan` versi fase 2, dan Telat Input per mutasi.
- Setelah C#1 mem-push `codex/p11a` (konsolidasi P9f + P9l ke `main` dengan stempel `20261201000100`–`000600`), **rebase ke `origin/codex/p11a`**. Sebelum lapor selesai, pastikan cabangmu berdiri di atas `codex/p11a`, bukan `codex/p9l`.
- Stempel migrasimu mulai `20261201001000`.

## Lingkup
1. Tabel `ck.harga_jual`, `ck.riwayat_harga_jual`, `ck.penjualan`, `ck.penjualan_baris` sesuai bagian 3. Kolom bertanda *(usulan)* boleh disesuaikan; catat di DEV.
2. RPC:
   - `ck_ubah_harga_jual`: Owner saja (PRD 199). Riwayat ditulis lewat trigger, hanya tambah.
   - `ck_simpan_penjualan` (Draf), `ck_final_penjualan`, `ck_void_penjualan`:
     - Harga master dibaca server, bukan dari klien.
     - Inventory dipaksa = harga master. Owner/Manager boleh mengubah, dicatat `harga_diubah` + pelaku.
     - Final menulis mutasi **Terjual** lewat `ck.catat_pergerakan`.
     - Void membalik dengan tanggal asli, dan Telat Input dihitung ulang (bagian 7 butir 9).
     - Stok minus boleh, dengan peringatan dikembalikan ke layar (PRD 182).
     - Snapshot nama + telepon Pembeli saat Final.
   - Hapus dokumen Draf mengikuti pola Hapus Draf PO bila prototipe punya tombolnya.
3. Katalog jual = Varian aktif + bahan `bisa_dijual` (kolom dari P9z). Sub Produk dan stok belum dikemas ditolak (PRD 180).
4. `penjualan.pembeli_id` → `ck.pembeli` `ON DELETE RESTRICT`. RPC hapus Pembeli (P8f/P9i) menolak Pembeli yang pernah dipakai dengan pesan jelas. Nota baru hanya Pembeli aktif.
5. Kolom `kolom_daftar` **Terjual** di kartu stok (bagian 2), bila belum ada di P9l.
6. View baca:
   - `public.ck_harga_produk`: berkelompok per induk, varian di bawahnya, modal + harga jual + margin (PRD 189). Modal hanya untuk peran yang boleh.
   - `public.ck_penjualan`: daftar dengan `barang text[]` dan total barang seperti P10a/P10b, plus rincian per Nota.
   - Ikuti pola `security_barrier` + `GRANT` eksplisit fase 1.
7. Lengkapi pemeriksaan `ck_hapus_produk` (skema 9.2 butir h): produk yang pernah dijual tidak bisa dihapus.

## Di luar lingkup
- Menyambung layar Harga Produk dan Penjualan. Itu P11e.
- Cetak dan WA Nota. Sudah di layar; hanya data snapshot yang disediakan.

## Tes
- pgTAP:
  - Hak per peran (Inventory tidak bisa ubah Harga Jual dan tidak bisa override harga baris).
  - Final → saldo turun dan kartu Terjual. Void → kembali.
  - Stok minus memberi peringatan.
  - Sub Produk ditolak.
  - Pembeli terpakai tidak bisa dihapus.
  - Telat Input untuk Nota bertanggal ≤ opname final.
  - Fixture `packages/domain/fixtures/penjualan.json` lulus.
- `supabase db reset` lulus. Typecheck, lint, unit, build lulus.

## Wilayah berkas
- `supabase/migrations/20261201001*`, `supabase/tests/p11b_*`.
- `docs/modul/produksi-ck/DEV-P11b.md`, `QA-P11b.md`.

## Kriteria selesai
- DEV-P11b berisi tabel kontrak RPC (contoh input/hasil) seperti DEV-P9l, untuk dipakai P11e.
- Commit, push, lapor singkat, berhenti.
