# P12g: cabang gabungan P12d + P12f, "Dibuat oleh" di cetak Faktur

> Dibuat PM 2 Des 2026 (owner 1 A). Untuk C#2. Dimulai **setelah P12e masuk `main`**. Cabang `codex/p12g` dari `origin/main`.

## Lingkup
1. Gabungkan `origin/codex/p12d` lalu `origin/codex/p12f` (merge biasa). Urutan migrasi tetap: `20261202000900` (P12d) setelah migrasi P12a/P12c yang sudah di main.
2. Bereskan bentrok. Yang diperkirakan:
   - Cetak PO dan Faktur: format bersama P12b (`_bersama/lembar-cetak.css`) tetap dipakai; teks "Dibuat oleh" mengambil peran pembuat dari P12d.
   - `apps/web/package.json` skrip `test`: gabungkan daftar berkas tes dari kedua cabang.
   - Penjualan (P12f) tidak boleh kehilangan Nota A4 bawaan maupun Surat Jalan.
3. **"Dibuat oleh" di cetak Faktur** menampilkan peran pembuat (tertunda di P12d karena menunggu template P12b), sama seperti PO. Dokumen lama tanpa data pembuat tampil "—". Tanpa nama orang atau email.

## Uji
- `supabase db reset` lalu seluruh pgTAP.
- Typecheck, lint, unit, build.
- Playwright terkait saja: P12d, P12f, P9j, P4 pembelian, cetak PO/Faktur, P8h1 cetak.

## Kriteria selesai
- Semua uji lulus, `DEV-P12g.md` mencatat bentrok dan keputusan. Commit, push `codex/p12g`, lapor singkat, berhenti. PM menjalankan CI dan menggabung ke main.
