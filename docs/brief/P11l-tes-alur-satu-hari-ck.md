# P11l: Tes alur satu hari CK lintas menu (angka saling cocok)

> Dibuat PM 30 Nov 2026. Untuk **C#1**, cabang `codex/p11l` dari `origin/main` (`.worktrees/p3`, jalur 1).
> Dasar: P11d–P11g kini membaca database. Sebelum uji tim CK (langkah 17), pastikan angka antar menu saling cocok.

## Lingkup
Satu spec Playwright baru `tests/p11l-alur-satu-hari.spec.ts` (Chromium 360 + 1280, satu tema) dengan data uji ber-kode unik sendiri (aman dijalankan paralel), alur:
1. PO → Faktur Diterima bahan → saldo Bahan Baku naik sesuai.
2. Rencana Produksi → Log masak → packing dua kemasan → Selesai, termasuk 1 Gagal QC.
3. Inventori Stok: saldo produk = hasil packing − gagal QC; Stok Terbuang memuat Gagal QC.
4. Penjualan ke Outlet: nota final → saldo produk turun; kolom Terjual dan tautan Nota di Detail Stok.
5. Beranda: produksi hari ini, penjualan, dan nilai stok berubah sesuai langkah di atas (bandingkan selisih sebelum/sesudah, bukan angka mutlak, karena database dipakai bersama).
6. Harga Produk/HPP: modal produk dari harga Faktur sesuai rumus yang ada.

Bila menemukan angka yang tidak cocok: tulis temuan (layar, angka harapan vs tampil) di DEV dan perbaiki bila jelas bug kecil; bila menyangkut aturan bisnis, catat di "Sisa untuk PM" tanpa mengubah.

## Wilayah berkas
- `tests/p11l-*`, fixture tes baru, `docs/modul/produksi-ck/DEV-P11l.md` + `QA-P11l.md`. Perbaikan aplikasi hanya bila bug jelas dan kecil. Jangan ubah `tests/p8g1-*` (sedang diperbaiki C#2 di P11j).

## Kriteria selesai
- Spec lulus `--repeat-each 3` paralel; typecheck/lint/unit lulus. Commit, push, lapor singkat, berhenti.
