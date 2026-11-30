# P11o: Tes alur satu hari CK per peran (Manager, Inventory) + Safari HP

> Dibuat PM 30 Nov 2026 (owner ACC 3 A). Untuk **C#1**, cabang `codex/p11o` dari `origin/main` (`.worktrees/p3`, jalur 1).
> Dasar: P11l (alur satu hari, peran Owner, Chromium). Uji tim CK (langkah 17) memakai peran Manager dan Inventory.

## Lingkup
1. Perluas `tests/p11l-*` (atau spec baru `tests/p11o-*`) agar alur satu hari dijalankan sebagai **Manager** dan **Inventory** sesuai hak di PRD/RLS:
   - langkah yang boleh: dijalankan lewat layar dan angkanya dicek seperti P11l;
   - langkah yang tidak boleh (mis. aktifkan resep, lihat harga/modal yang dirahasiakan, Void tertentu): tombol tidak tampil **dan** RPC menolak (cek respons 42501/AKSES_DITOLAK), tanpa bocor angka di layar.
   Rujuk matriks hak akses yang sudah ada di repo (PRD + tes akses P3/P6); jangan mengarang aturan baru. Bila PRD dan RLS berbeda, catat di "Sisa untuk PM" tanpa mengubah.
2. Jalankan juga di **WebKit 360** (Owner + satu peran lain cukup bila waktu CI membengkak).
3. Data uji ber-kode unik sendiri, aman paralel. Jangan ubah `tests/p8g1-*`, `tests/p9m-*` (baru dirapikan P11j).

## Wilayah berkas
- `tests/p11l-*`/`tests/p11o-*`, fixture tes, `docs/modul/produksi-ck/DEV-P11o.md` + `QA-P11o.md`. Perbaikan aplikasi/RLS hanya bila bug hak akses jelas dan kecil; selain itu catat.

## Kriteria selesai
- Spec lulus `--repeat-each 3` paralel di Chromium 360 + WebKit 360; typecheck/lint/unit lulus. Commit, push, lapor singkat (temuan hak akses), berhenti.
