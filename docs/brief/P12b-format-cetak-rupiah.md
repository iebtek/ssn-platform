# P12b: Satu format cetak untuk semua dokumen + format Rupiah + pesan Atur Produk

> Dibuat PM 1 Des 2026 dari uji Staging owner (temuan 1, 4, 7). Untuk **C#2**, cabang `codex/p12b` dari `origin/main` (`.worktrees/p4`).
> Acuan visual (WAJIB, 100%): `docs/modul/produksi-ck/referensi-uji-staging-1des/mockup/Main.dc.html` (Nota), `Cetak-PO.dc.html`, `Aturan-Cetak.dc.html` (warna + susunan).

## 1. Format cetak baku (temuan 7)
- Satu komponen/stylesheet cetak bersama di `_bersama/` (kop, info 3 kolom, tabel, total, tanda tangan, kaki "Dicetak … · Halaman x dari y") dipakai **semua** cetak/PDF: Nota Penjualan (dari daftar **dan** detail — sekarang beda), PO, Faktur, Rencana, Log, Acuan Produksi, Acuan Packing, Stok Opname, serta PDF berbagi WhatsApp (`pdf-cetak.ts`).
- **Warna tetap**, tidak memakai variabel tema (penyebab kepala tabel gelap + teks gelap saat mode gelap): kertas #FFFFFF, teks #111111, kepala kolom #F2F2F2, garis baris #D4D4D4, label #555555, garis kop/total 2 px #111111. `print-color-adjust: exact`.
- Hapus CSS cetak per menu yang tidak terpakai lagi. Tes: tiap dokumen dicetak dalam tema gelap → kepala kolom #F2F2F2 dan teks #111111 (cek warna terukur), Nota dari daftar = dari detail.

## 2. Format Rupiah (temuan 4)
- Harga, subtotal, total, nilai stok, harga jual/beli: **tanpa desimal** (dibulatkan biasa). Modal per gram/ml/satuan dasar (HPP, harga per g): **maksimal 2 desimal**, tanpa nol di belakang (Rp8,17 / Rp8,1 / Rp8). Satu fungsi format bersama; tidak mengubah angka tersimpan di database.

## 3. Pesan Atur Produk (temuan 1)
- Dialog Atur Produk di Rencana: bila kosong/tanpa hasil, tampilkan "Hanya produk dengan resep Aktif yang bisa direncanakan." + tautan ke Acuan Produksi. Tangkapan: `docs/modul/produksi-ck/referensi-uji-staging-1des/01-atur-produk-kosong.png`.

## Wilayah berkas
- `apps/web/app/central-kitchen/_bersama/` (kop-cetak, pdf-cetak, format angka), file `cetak*` tiap menu, dialog Atur Produk Rencana, tes terkait, DEV/QA-P12b. Jangan ubah alur Log/packing (C#1, P12a) dan Stok Opname (C#3, P12c) selain bagian cetaknya; bila bentrok, tulis di "Sisa untuk PM".

## Kriteria selesai
- Typecheck/lint/unit/build lulus; spec cetak + angka lulus (Chromium 360/1280 + WebKit 360). Commit, push, lapor singkat, berhenti.
