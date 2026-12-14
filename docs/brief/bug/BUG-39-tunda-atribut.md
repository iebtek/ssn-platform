# BUG-39 · Tunda pemeriksaan dan denda atribut

Locked 14 Des 2026 · [P88 — Alur 3](../P88-revisi-uji-alur3.md).

**Cara melihat:** Buka rincian foto dan pengaturan gaji. Perhitungan masih memasukkan tanggal pelanggaran atribut.

**Hasil diminta:** Sembunyikan fitur lintas modul dan nolkan dampak pada perhitungan terbuka. Pertahankan denda lain, histori tertutup dan transfer beku. Kebijakan mendatang di backlog.

**Acuan:** `apps/web/app/head-office/periksa-foto/dialog-foto.tsx:44`, `packages/domain/src/hrd/rekap-gaji.ts:108`, `packages/domain/src/hrd/rumus-gaji.ts:127–129`.

## Keputusan Owner 14 Desember

- 1 A (awal). Jeda atribut sendiri tidak memicu revisi atau lonceng. Perubahan sah tetap mengikuti P58.
- 2 A (awal). TF 1 beku tetap utuh, termasuk rincian yang tersedia. TF 2 yang belum dibayar dihitung tanpa denda atribut. Selisih TF 1 tidak ditambahkan otomatis ke TF 2.
- 1 A (lanjutan). Jika TF 2 sudah dibayar, revisi yang sah mempertahankan potongan dan bagian TF 2 sesuai slip resmi historis. Pengembalian hanya lewat Penyesuaian resmi. Versi lama dan periode tertutup tetap tersimpan.

## Tangkapan

Lampiran Owner #409 tetap di luar repo publik; belum ada izin distribusi gambar.
