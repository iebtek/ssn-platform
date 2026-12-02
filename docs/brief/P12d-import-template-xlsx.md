# P12d: "Import" + template .xlsx dan sheet Petunjuk di tiap jendela import

> Dibuat PM 1 Des 2026 (owner 4 A). Untuk agent pertama yang selesai (setelah P12b), cabang `codex/p12d` dari `origin/main`.

## Lingkup
1. Semua tulisan **"Impor" → "Import"** (tombol, judul, pesan, galat) di Bahan Baku ("Import data awal") dan Acuan Produksi ("Import resep"); nama berkas kode boleh tetap.
2. Di tiap jendela import: tombol **"Unduh template (.xlsx)"** — berkas dibuat di browser (pustaka xlsx yang sudah dipakai), berisi sheet data dengan **kolom persis yang dibaca pembaca impor** (`baca-impor.ts`, `packages/domain/src/impor/`), **1 baris contoh fiktif**, dan sheet **Petunjuk** (arti tiap kolom, wajib/opsional, satuan, contoh isian, aturan nama ≤ 30 karakter, apa yang dilewati).
   - Data induk: bahan, produk, supplier (supplier kini boleh .xlsx — sheet Supplier di workbook yang sama — selain CSV lama).
   - Resep: struktur tab HPP Database yang dibaca `bacaResepImpor`.
3. **"Dibuat oleh" di cetak PO dan Faktur** menampilkan **peran** pembuat dokumen (mis. "Inventory", "Manager"), seperti mockup `docs/modul/produksi-ck/referensi-uji-staging-1des/mockup/Cetak-PO.dc.html`, bukan teks tetap "Central Kitchen". Ambil dari pencatat yang tersimpan di dokumen. Bila dokumen belum menyimpan pembuat, tambah kolom lewat migrasi mulai `20261202000900`, diisi oleh RPC simpan; dokumen lama tampil "—". Tanpa nama orang atau email di cetakan.
4. Tes: template yang diunduh, diisi baris contoh, lalu di-import kembali → lolos pemeriksaan tanpa galat (unit + 1 spec).

## Batas
- Tanpa data owner di template atau repo. Tanpa perubahan aturan impor selain menerima supplier .xlsx.
- Cetak memakai format bersama P12b. Bila P12b belum ada di main, ubah hanya sumber teks "Dibuat oleh"; PM merapikan saat menggabung.

## Kriteria selesai
- Typecheck/lint/unit/build lulus; spec import dan cetak PO terkait lulus. Commit, push, lapor singkat, berhenti.
