# P10f: Jarak antara kolom angka dan kolom teks di tabel

> Dibuat PM 30 Nov 2026 dari temuan owner. Untuk **C#1**, cabang `codex/p10f` dari `origin/main` setelah P10 digabung (`.worktrees/p3`, jalur 1).
> Acuan masalah: `docs/modul/produksi-ck/referensi-owner-fase2-minor/24-stok-setelah-dokumen-mepet.png`.

## Latar
- Di Detail Stok, kolom "Stok Setelah" (rata kanan) menempel ke kolom "Dokumen" (rata kiri).
- Pola sama terjadi di Riwayat Harga Beli (Modal sesudah → Status), dan kemungkinan di tabel lain yang punya kolom angka diikuti kolom teks.

## Lingkup
1. **Perbaiki di komponen tabel bersama**, bukan per halaman. Kolom angka yang diikuti kolom teks mendapat jarak lebih, minimal setara `pr-6` di kolom angka atau `pl-6` di kolom berikutnya. Berlaku untuk header dan sel.
   - Komponen bersama: `Tabel` di `inventori-stok/tampilan.tsx`, `TabelCK`/`tabel-dasar` (`TableCell angka`), dan tabel daftar PO/Faktur.
   - Cari semua pemakai `kolomAngka`/`angka` dengan `git grep`.
2. Jangan ubah lebar kolom lain, perataan, atau tata letak kartu dan pagination.
3. **Aturan tetap**: satu baris di `AGENTS.md`:
   > "**Kolom angka rata kanan diberi jarak dari kolom teks berikutnya (owner 30 Nov)**; diatur komponen tabel bersama, bukan per halaman."
4. **Tes**: tambah pemeriksaan di `tests/p10f-jarak-kolom-angka.spec.ts` untuk Detail Stok (Pergerakan Stok dan Riwayat Harga Beli) serta satu daftar (mis. PO). Jarak antara teks angka terakhir dan teks kolom berikutnya minimal 24 px di 1280.

## Di luar lingkup
- Bilah cari (P10e, C#3).
- Form PO (P10d, C#2).

## Wilayah berkas
- `apps/web/app/central-kitchen/inventori-stok/tampilan.tsx`, `_bersama/tabel-dasar.tsx`, `_bersama/tabel.tsx` (hanya kelas sel/kepala, jangan ubah prop), `purchase-order/daftar.tsx` (hanya kelas sel angka).
- `AGENTS.md` (satu baris).
- Tes.
- `docs/modul/produksi-ck/DEV-P10f.md`, `QA-P10f.md`, dan `qa-screenshot/p10f/`.

## Koordinasi
- C#3 mengubah `bilah-filter.tsx` dan input cari di beberapa halaman.
- C#2 mengubah `isian-pembelian.tsx`.
- Hindari berkas itu.

## Kriteria selesai
- Detail Stok, Riwayat Harga Beli, dan daftar lain dengan kolom angka tidak lagi mepet.
- Typecheck, lint, unit, build, dan spec terkait lulus.
- Commit, push, lapor singkat, berhenti.
