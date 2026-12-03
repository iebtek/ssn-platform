# P13d: form dan detail CK melebar penuh (seperti Penjualan)

> Dibuat PM 3 Des 2026 dari temuan owner saat cek Staging P13 (grilling Q1–Q6 semua A). Untuk **C#2**. Cabang `codex/p13d` dari `origin/codex/p13-gabung` (sudah berisi P13a/b/c). Keputusan: **PRD 209**.

## Acuan
- Ditolak: `docs/modul/produksi-ck/referensi-lebar-penuh/uji-owner-opname-ruang-putih.png` (form Stok Opname, menu samping kecil, ruang putih di kanan).
- Acuan: `referensi-lebar-penuh/acuan-penjualan-lebar-penuh.png` = layar Penjualan asli (`penjualan-ke-outlet/page.tsx` memakai `cn(formHalaman, "max-w-none")`). Tidak ada mockup baru; tampilan = Penjualan.

## Temuan PM (penyebab)
Batas `max-w-invoice` (68,75rem, `packages/ui/src/theme.css`) dipakai lewat:
- `_bersama/kelas-tabel.ts` `formHalaman` → `_bersama/dokumen.tsx`, `bahan-baku/form.tsx`, `supplier/page.tsx`, `data-pembeli/page.tsx` (Penjualan menimpanya dengan `max-w-none`).
- `inventori-stok/tampilan.tsx` `formLayout` → `inventori-stok/page.tsx` (detail), `stok-opname/isian-stok.tsx` (Stok Opname + Stok Terbuang).
- `purchase-order/pembelian.tsx` baris ~698 (PO + Faktur, layar form/detail).
Menu fase 2 (Acuan Produksi/Packing, Rencana, Log, Harga Produk) tanpa batas. Gerak menu samping sudah sama (komponen sidebar bersama); di halaman berbatas isi tidak ikut bergerak sehingga terasa tanpa animasi.

## Lingkup
1. Cabut batas lebar di **sumbernya** (kelas bersama), bukan menambal per halaman: 8 halaman form/detail (Stok Opname, Stok Terbuang, Inventori Stok detail, Purchase Order, Faktur Pembelian, Bahan Baku, Supplier, Pembeli) melebar penuh, **tanpa batas lebar baru**. Penjualan tetap sama (override `max-w-none` boleh dibuang bila jadi tidak perlu).
2. Isian kartu Informasi dan kolom tabel ikut membagi ruang seperti Penjualan. Kolom yang sengaja lebar tetap (mis. `kolomNamaBarang`) mengikuti pola Penjualan; tidak ada kolom yang meregang aneh (angka tetap rata kanan, Aksi tetap di kanan).
3. Saat menu samping dibuka/dikecilkan, isi halaman ikut bergerak mulus seperti fase 2 (tanpa lompatan).
4. Bilah tombol bawah (Batal/Simpan Draf/Simpan Final, Jumlah/Total) ikut lebar halaman seperti Penjualan.
5. **Tidak berubah**: tampilan HP (≤ 767 px), halaman daftar, hasil cetak/PDF (pastikan `max-w-invoice` atau lebar cetak tidak dipakai jalur cetak; bila dipakai, biarkan untuk cetak saja), dialog.

## Wilayah berkas
`_bersama/kelas-tabel.ts`, `_bersama/dokumen.tsx`, `inventori-stok/tampilan.tsx`, `purchase-order/pembelian.tsx`, halaman 8 menu di atas bila perlu penyesuaian kecil, `penjualan-ke-outlet/page.tsx` (hanya membuang override bila tak perlu), `tests/p13d-*`, `docs/modul/produksi-ck/DEV-P13d.md`, `QA-P13d.md`, `qa-screenshot/p13d/`. Komponen sidebar bersama jangan diubah kecuali terbukti perlu (catat alasannya).

## Uji
- **Tes penjaga** `tests/p13d-lebar-penuh.spec.ts`: untuk semua layar form/detail CK (8 menu di atas + Penjualan + Acuan Produksi/Packing, Rencana, Log, Harga Produk sebagai pembanding), pada 1280 dan 1536 px, menu samping terbuka **dan** dikecilkan: tepi kanan kartu konten sejajar tepi kanan area isi (selisih ≤ 1 px, sama dengan Penjualan), tanpa gulir horizontal. Daftar layar dalam satu tabel di tes supaya menu baru mudah ditambahkan.
- Tes setelah klik tombol menu samping: lebar kartu berubah mengikuti (bukan tetap 1.100 px).
- Regresi: spes terkait 8 menu + cetak PO/Faktur/Opname di Chromium 360/1280 dan WebKit 360.
- Tangkapan banding `qa-screenshot/p13d/banding-<menu>-1536-kecil.png`: layar asli di samping Penjualan pada ukuran dan keadaan menu yang sama (minimal Stok Opname, PO, Bahan Baku, Inventori detail), plus 360 px satu contoh untuk bukti HP tidak berubah.

## Kriteria selesai
Semua uji lulus, `DEV-P13d.md` (+ "Sisa untuk PM") dan `QA-P13d.md`. Commit, push `codex/p13d`, lapor singkat, berhenti.
