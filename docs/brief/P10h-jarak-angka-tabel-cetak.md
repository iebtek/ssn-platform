# P10h: Jarak kolom angka di tabel cetak Acuan dan Penjualan

> Dibuat PM 30 Nov 2026 dari "Sisa untuk PM" DEV-P10f, owner 1 A. Untuk **C#1**, cabang `codex/p10h` dari `origin/main` (`.worktrees/p3`, jalur 1).
> Contoh yang ditiru: cetak PO (`purchase-order/cetak.tsx`) sudah memakai `jarakTabel` dan `TableHead`/`TableCell` dengan prop `angka` dari `_bersama/tabel-dasar.tsx`.

## Latar
- P10f memberi jarak minimal 24 px antara kolom angka rata kanan dan kolom teks berikutnya. Aturan itu ada di komponen tabel bersama.
- Tiga tabel cetak masih menulis `text-right` sendiri, sehingga jarak itu belum berlaku:
  - `acuan-produksi/cetak.tsx:31`: Takaran → Catatan.
  - `acuan-packing/cetak.tsx:25`: Jumlah → Satuan.
  - `penjualan-ke-outlet/cetak.tsx:23`: Jumlah → Satuan.

## Lingkup
1. Ketiga tabel cetak memakai penanda angka yang sama dengan tabel bersama: prop `angka`/`data-angka` plus `jarakTabel`, atau cara setara yang membaca aturan P10f. Hapus `text-right` buatan sendiri.
2. Tampilan layar (kartu resep di detail Acuan, pratinjau Nota) dan hasil cetak/PDF tetap rapi:
   - Lebar kertas tidak melebar.
   - Tidak ada kolom yang terpotong.
3. Cari pemakai lain `kartu-resep-tabel`, `nota-outlet`, atau tabel cetak dengan `text-right` sendiri (`git grep`). Alihkan yang ada di wilayahmu. Sisanya tulis di "Sisa untuk PM".

## Di luar lingkup
- Isi dan urutan kolom cetak.
- Kop cetak.

## Tes
- Tambah asersi jarak ≥ 24 px untuk ketiga tabel cetak di Chromium 1280, dengan pola yang sama seperti `tests/p10f-jarak-kolom-angka.spec.ts`.
- Jalankan spec cetak dan PDF yang sudah ada untuk Acuan dan Penjualan.

## Wilayah berkas
- `acuan-produksi/cetak.tsx`, `acuan-packing/cetak.tsx`, `penjualan-ke-outlet/cetak.tsx`, dan CSS cetak masing-masing.
- Tes.
- `docs/modul/produksi-ck/DEV-P10h.md`, `QA-P10h.md`, `qa-screenshot/p10h/`.

## Kriteria selesai
- Typecheck, lint, unit, build, dan spec terkait lulus.
- Tangkapan pratinjau cetak ketiganya di 1280, plus satu di 360.
- Commit, push, lapor singkat, berhenti.
