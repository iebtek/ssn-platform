# P12e: cabang gabungan P12a + P12b + P12c

> Dibuat PM 2 Des 2026 (owner 2 A). Untuk C#3. Cabang `codex/p12e` dari `origin/main`.

## Lingkup
1. Gabungkan `origin/codex/p12a`, `origin/codex/p12b`, lalu `origin/codex/p12c` (merge biasa, bukan rebase). Urutan migrasi tetap: `20261202000100` (P12a) lalu `20261202000500` (P12c).
2. Bereskan bentrok. Yang sudah diketahui:
   - `stok-opname/isian-stok.tsx` dan `stok-opname/layar.tsx` (diubah ketiganya): pakai tata letak per varian P12c, cetak memakai format bersama P12b (`_bersama/lembar-cetak.css`, `format-rupiah.ts`), perubahan kecil P12a tetap ada.
   - Modal Log Produksi: angka Rupiah dan gram mengikuti format P12b.
   - Bila fungsi SQL yang sama diganti di P12a dan P12c, versi P12c harus memuat perubahan P12a (cek `ck_beranda`, `ck.buku`).
3. Perbaikan kecil: kartu Beranda "Produksi hari ini", baris "sedang dimasak X · sedang dipacking Y" terpotong (`…`) di laptop 1280. Teks harus terbaca utuh di 1280 dan 360 (boleh turun baris), komponen kartu tetap sama.
4. Pastikan tiap layar tetap sesuai mockup yang disetujui di `docs/modul/produksi-ck/referensi-uji-staging-1des/mockup/`.

## Uji
- `supabase db reset` lalu seluruh pgTAP.
- Typecheck, lint, unit, build.
- Playwright terkait saja (laptop berat; seluruh tes jalan di CI): spec P12a, P8b, opname/inventori P12c, cetak P12b, Beranda, dan P11l alur satu hari.
- Tangkapan Beranda 1280/360 setelah perbaikan nomor 3 di `docs/modul/produksi-ck/qa-screenshot/p12e/`.

## Kriteria selesai
- Semua uji di atas lulus, `DEV-P12e.md` mencatat bentrok dan keputusan. Commit, push `codex/p12e`, lapor singkat, berhenti. PM menjalankan CI dan menggabung ke main.
