# P10g: Kartu barang di HP untuk isian Stok Opname dan Stok Terbuang

> Dibuat PM 30 Nov 2026 dari keputusan owner (2 A setelah P10d). Untuk **C#2**, cabang `codex/p10g` dari `origin/main` setelah P10d/e/f digabung (`.worktrees/p4`, jalur 2).
> Contoh yang ditiru: tabel barang form PO/Faktur di HP hasil P10d (`purchase-order/isian-pembelian.tsx`, aturan `.p4-form-barang` di `purchase-order/cetak.css`, tangkapan `docs/modul/produksi-ck/qa-screenshot/p10d/purchase-order-360.png`).

## Latar
- P10d mengubah tabel barang PO/Faktur di HP (< 640 px) menjadi satu kartu per barang. Owner memilih mempertahankan kartu itu.
- Isian barang Stok Opname dan Stok Terbuang (`stok-opname/isian-stok.tsx`) masih berupa tabel yang digeser ke samping di HP. Owner ingin keduanya seragam.

## Lingkup
1. Jadikan pola kartu HP dari P10d **satu pintu**:
   - Pindahkan aturan `.p4-form-barang` ke tempat bersama di `_bersama/` dengan nama kelas umum, atau buat prop/komponen bersama.
   - PO/Faktur memakai jalur bersama itu tanpa perubahan tampilan. Bandingkan tangkapan sebelum/sesudah di 360 dan 1280.
2. Isian barang Stok Opname dan Stok Terbuang memakai pola yang sama di HP:
   - Nama barang selebar kartu.
   - Isian angka dan satuan dua kolom.
   - Label kecil di atas tiap isian.
   - Tombol hapus baris di posisi yang sama dengan PO.
   - Urutan Tab keyboard mengikuti urutan visual.
   - Teks konversi ("= … g") tetap di bawah isian jumlah.
3. Tampilan laptop (≥ 640 px) tidak berubah.
4. Mode baca (dokumen Final/Void) ikut memakai kartu di HP.

## Di luar lingkup
- Logika hitung dan simpan.
- Tabel isian lain (Acuan Produksi, Rencana, Log Produksi, pemilih barang Penjualan). Cukup audit, lalu tulis di "Sisa untuk PM" mana yang masih memakai tabel geser di HP (berkas:baris).

## Tes
- Tambah tes di Chromium 360:
  - Satu baris isian Stok Opname dan Stok Terbuang tampil sebagai kartu: lebar kartu ≤ lebar layar, tanpa gulir mendatar di dalam tabel.
  - Urutan label sesuai urutan visual.
- Spec PO/Faktur P10d tetap lulus.
- Jalankan juga `alur-stok`, `p5-*`, `keseragaman-daftar` di 360 dan 1280.

## Wilayah berkas
- `apps/web/app/central-kitchen/_bersama/` (hanya berkas baru atau bagian kartu HP).
- `purchase-order/isian-pembelian.tsx`, `purchase-order/cetak.css`.
- `stok-opname/**`, `stok-terbuang/**`.
- Tes.
- `docs/modul/produksi-ck/DEV-P10g.md`, `QA-P10g.md`, `qa-screenshot/p10g/`.

## Kriteria selesai
- Typecheck, lint, unit, build, dan spec terkait lulus.
- Tangkapan Stok Opname, Stok Terbuang, dan PO di 360, plus Stok Opname di 1280 (tidak berubah).
- Commit, push, lapor singkat, berhenti.
