# BUG-39 · Tunda pemeriksaan dan denda atribut

Locked 14 Des 2026 · [P88 — Alur 3](../P88-revisi-uji-alur3.md).

**Cara melihat:** Buka rincian foto dan pengaturan gaji. Perhitungan masih memasukkan tanggal pelanggaran atribut.

**Hasil diminta:** Sembunyikan fitur lintas modul dan nolkan dampak pada perhitungan terbuka. Pertahankan denda lain, histori tertutup dan transfer beku. Kebijakan mendatang di backlog.

**Acuan:** `apps/web/app/head-office/periksa-foto/dialog-foto.tsx:44`, `packages/domain/src/hrd/rekap-gaji.ts:108`, `packages/domain/src/hrd/rumus-gaji.ts:127–129`.

## Tangkapan

Lampiran Owner #409 tetap di luar repo publik; belum ada izin distribusi gambar.
