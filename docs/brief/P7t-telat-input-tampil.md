# P7t · Tampilkan Telat Input sesuai keputusan 145–146 (celah audit fase 1)

> Brief PM, 28 Nov 2026. Sumber: `docs/modul/produksi-ck/AUDIT-FASE1.md` (tiga celah teratas). Untuk **C#1** (tugas pengisi agent idle). Cabang `codex/p7t` dari `main`, worktree `.worktrees/p3`, Supabase `ssn-ck-jalur-1`. Hitungan di database sudah benar. Yang kurang hanya **informasi di layar**.

## Acuan
PRD keputusan 144, 145, dan 146 (baris ±1509–1511) serta tabel bagian 6.4. Istilahnya **Telat Input**, bukan "Dokumen Terlambat" (keputusan 146 berlaku untuk semua jenis dokumen).

## Lingkup
1. **Popup Simpan final Faktur dan Stok Terbuang.** Bila tanggal dokumen sama dengan atau sebelum opname final terakhir salah satu barangnya, tambahkan pesan info di popup konfirmasi:
   > "Tanggal dokumen sama dengan atau sebelum opname <tanggal> untuk <n> barang. Stok sesudah opname tidak berubah. Selisihnya dicatat sebagai Telat Input."

   Data opname terakhir per barang diambil dengan satu permintaan (view/RPC baru bila perlu, lewat migrasi + tes SQL). Pengecualian opname awal impor mengikuti keputusan 144: Faktur di hari stok awal menambah stok, jadi tidak memicu pesan.
2. **Pergerakan Stok di Detail Stok.** Baris penyesuaian berlabel **"Penyesuaian telat input"** dan menampilkan rujukan dokumen pemicu (tautan yang sudah ada), **tanggal dokumen**, dan **tanggal input** (saat final atau Void). Di HP 360 px, keterangan tambahan masuk ke baris caption kecil di bawah label (pola U27), tanpa kolom baru.
3. **Detail Dokumen Stok Opname.** Per barang, tampilkan "Selisih saat hitung −10 g · Telat input −20 g (1 dokumen) · Total −30 g". Jumlah dokumen dihitung dari penyesuaian aktif yang merujuk opname itu. Bila dokumen pemicu di-Void, jumlah dan nilainya ikut berkurang.

## Wilayah berkas
- Boleh: `apps/web/app/central-kitchen/daftar-stok/**`, `stok-opname/**` (kecuali komponen galat bersama), `purchase-order/pembelian.tsx` (popup Faktur), dialog konfirmasi bersama di `_bersama/` bila popup memakainya, `packages/db/**` (baca data), `supabase/migrations/**` (migrasi baru) + `supabase/tests/p7t_*.test.sql`, `tests/p7t-*.spec.ts`, `docs/modul/produksi-ck/DEV-P7t.md` dan `QA-P7t.md`.
- Hindari: `stok-terbuang/foto.tsx` dan tampilan galat stok minus (sedang dikerjakan C#3 di `codex/p7f`). Popup Terbuang cukup lewat titik konfirmasi yang sama dengan Faktur. Bila harus menyentuh berkas C#3, hentikan dan tanya PM.
- Dilarang: `apps/web/app/masuk/**`.

## Kriteria selesai
1. Tes `p7t` (cek terukur dan teks) untuk ketiga butir, termasuk kasus Void pemicu, lulus di `chromium-360` lalu sekali di ketiga proyek. Tes SQL lulus.
2. `pnpm typecheck && pnpm lint && pnpm test && pnpm build` lolos.
3. Tangkapan HP 360 terang untuk ketiga layar di `qa-screenshot/p7t/`.
4. Matikan Supabase jalur 1, push cabang, laporan singkat, berhenti.
