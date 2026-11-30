# P10i: Kartu barang HP untuk tabel Produksi/Penjualan + sisa tabel cetak

> Dibuat PM 30 Nov 2026. Untuk **C#2**, cabang `codex/p10i` dari `origin/main` (`.worktrees/p4`, jalur 2).
> Sumber: "Sisa untuk PM" di `DEV-P10g.md` (cabang `codex/p10g`) dan `DEV-P10h.md` (cabang `codex/p10h`). Pola yang sudah owner setujui: kartu barang HP P10d/P10g.

## Dasar cabang
- Buat dari `origin/main`, lalu **rebase ke `origin/codex/p10g`** karena komponen `_bersama/kartu-barang-hp.tsx` ada di sana. Setelah P10g dan P10h digabung ke `main`, rebase ke `origin/main` sebelum lapor selesai.
- Bila `codex/p10h` belum di `main` saat kamu menyentuh berkas cetak, rebase juga ke `origin/codex/p10h` (dia memuat aturan jarak angka untuk tabel cetak).

## Lingkup
1. **Kartu barang HP** (di bawah 640 px), pakai `KartuBarangHP` + `LabelBarangHP` dari `_bersama/kartu-barang-hp.tsx` persis seperti Stok Opname/Terbuang P10g. Jangan membuat CSS kartu baru per layar.
   - Acuan Produksi: tabel Bahan masak dan Kemasan jual (`acuan-produksi/detail.tsx`), pemilih di `acuan-produksi/form.tsx`.
   - Acuan Packing: tabel komposisi (`acuan-packing/page.tsx`).
   - Rencana Produksi: Produk yang Dimasak dan Total Kebutuhan Bahan (`rencana-produksi/form-rencana.tsx`).
   - Log Produksi: Kebutuhan Bahan dan Packing (`log-produksi/form-log.tsx`).
   - Penjualan: pemilih barang (Satuan jangan disembunyikan di HP lagi) dan rincian barang Nota (`penjualan-ke-outlet/page.tsx`).
   - Laptop (≥ 640 px) tidak berubah.
2. **Tabel cetak sisa P10h**: `rencana-produksi/cetak-rencana.tsx` dan `log-produksi/cetak-log.tsx` pakai `TableHead`/`TableCell` dengan prop `angka` (jarak `jarakTabel`), ganti kelas perataan angka dari `log-produksi/form.module.css`. Cetak PO (`purchase-order/cetak.tsx`): QTY rata kanan seperti kolom angka lain (aturan AGENTS "Kolom angka rata kanan…"); bila QTY dan Satuan satu kolom, pisahkan jadi dua kolom seperti Faktur cetak.
3. Hapus kelas CSS lama yang tidak terpakai lagi.

## Di luar lingkup
- Menyambung layar ke database (P11c/P11d/P11e).
- Perhitungan, isi kolom, dan urutan baca laptop tidak berubah.

## Tes
- Perluas tes kartu HP P10g (tanpa gulir samping di 360 px, urutan Tab sama dengan urutan visual) ke layar di butir 1.
- Spec P10h untuk cetak diperluas ke Rencana, Log, dan PO.
- Typecheck, lint, unit, build, regresi Chromium 360/1280 lulus.
- Tangkapan 360 dan 1280 per layar di `QA-P10i.md`.

## Wilayah berkas
- Berkas layar di butir 1 dan 2, `_bersama/kartu-barang-hp.*` (hanya bila perlu tambahan kecil), `tests/`, `docs/modul/produksi-ck/DEV-P10i.md`, `QA-P10i.md`.

## Kriteria selesai
- Semua tabel di daftar audit P10g tidak lagi menggulir ke samping di HP.
- Commit, push, lapor singkat, berhenti.
