# P10d: Urutan kolom Barang Dipesan di form PO dan Faktur

> Dibuat PM 30 Nov 2026 dari temuan owner (2 A). Untuk **C#2**, cabang `codex/p10d` dari `origin/main` setelah P10 digabung (`.worktrees/p4`, jalur 2).
> Acuan masalah: `docs/modul/produksi-ck/referensi-owner-fase2-minor/23-po-kolom-harga-jumlah-terbalik.png`.

## Latar
- Tabel barang di form PO dan Faktur (`purchase-order/isian-pembelian.tsx`) sekarang berurutan Bahan, Harga Satuan/Harga Beli, Satuan, Jumlah/Diterima, Subtotal/Total.
- Owner menilai Harga dan Jumlah terbalik. Ada juga celah kosong lebar di antara Satuan dan Jumlah.

## Lingkup
1. Ubah urutan menjadi **Bahan → Jumlah → Satuan → Harga → Subtotal**:
   - PO: Bahan, Jumlah, Satuan, Harga Satuan (Rp), Subtotal (Rp).
   - Faktur: Bahan, Diterima, Satuan, Harga Beli (Rp), Total (Rp). Kolom lain khusus Faktur (mis. sisa PO) tetap di dekat Diterima.
2. Berlaku di laptop dan HP. Di HP, susunan kartu per barang mengikuti urutan yang sama.
3. Lebar kolom disesuaikan supaya celah kosong di tengah hilang. Kolom Bahan tetap yang paling lebar.
4. Detail PO/Faktur yang sudah tersimpan (tampilan baca) dan cetak PO/Faktur juga memakai urutan yang sama bila tabelnya setara. Sebut di DEV mana saja yang diubah.
5. Urutan tab keyboard ikut urutan visual.

## Di luar lingkup
- Logika hitung.
- Kolom daftar PO/Faktur (P10b).

## Tes
- Sesuaikan spec yang memeriksa urutan atau indeks kolom: `p4-*`, `p9t-*`, `p10b`, `alur-stok`.
- Tambah asersi urutan header di Chromium 360 dan 1280.

## Wilayah berkas
- `apps/web/app/central-kitchen/purchase-order/**` dan `faktur-pembelian/**`.
- Tes.
- `docs/modul/produksi-ck/DEV-P10d.md`, `QA-P10d.md`, dan `qa-screenshot/p10d/`.

## Kriteria selesai
- Typecheck, lint, unit, build, dan spec terkait lulus.
- Tangkapan form PO dan Faktur di 360 dan 1280.
- Commit, push, lapor singkat, berhenti.
