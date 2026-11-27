# P6k · Kecepatan HP 4G + rapikan sebelum live (langkah 16)

> Brief PM, 28 Nov 2026, owner "1 A, 2 A". Untuk **C#2**. Cabang `codex/p6k` dari `main` (`d8dc178`), worktree `.worktrees/p4`, Supabase `ssn-ck-jalur-2`. Paralel dengan C#1 (15b pangkas tes) dan C#3 (P6g pemantauan galat).

## Tujuan
Target kecepatan di `CLAUDE.md` (HP asli, 4G): **buka ≤ 2 dtk, pindah layar ≤ 0,5 dtk, simpan ≤ 1 dtk**. Ukur semua menu CK fase 1, perbaiki yang meleset, dan bereskan sisa yang wajib hilang sebelum live.

## Lingkup
1. **Alat ukur yang bisa diulang**: `scripts/ck/ukur-kecepatan.mjs`. Hasil `pnpm build` disajikan statis, data dari Supabase jalur 2 berisi data contoh realistis (±120 bahan, ±30 supplier, ±50 dokumen per menu). Pakai emulasi Chromium: jaringan setara 4G (unduh ±9 Mbps, unggah ±1,5 Mbps, RTT ±150 ms ditambah ke tiap permintaan Supabase, mendekati jarak ke Singapura) dan CPU diperlambat 4×. Ukur:
   - **Buka**: muat pertama tanpa cache sampai tabel berisi, untuk Beranda CK, Daftar Stok, PO.
   - **Pindah layar**: klik menu di sidebar sampai isi tampil, untuk semua menu CK (kerangka abu boleh muncul, yang diukur sampai data tampil).
   - **Simpan**: Simpan Final PO, Faktur, Opname, Terbuang sampai pesan "tersimpan" muncul.
   - Juga ukuran JavaScript pertama per halaman (gzip) dan jumlah permintaan ke Supabase per layar.
   Tiap angka diambil median dari 3 kali ukur.
2. **Perbaiki yang meleset**. Contoh arah perbaikan: permintaan Supabase berurutan dijadikan paralel, data master dimuat sekali dan dipakai ulang antarlayar, kolom yang tidak tampil tidak diambil, pemuatan pustaka besar ditunda (mis. pembaca xlsx hanya saat dialog Impor dibuka). Tampilan dan perilaku tidak berubah. Bila perbaikan butuh perubahan database (indeks, view), buat migrasi baru dengan tes SQL.
3. **Sembunyikan grup menu "Contoh gaya"** (`apps/web/app/gaya/workspaces.ts`, `menu-search.tsx`) dari sidebar dan pencarian di semua lingkungan. Halaman `/gaya` tidak perlu dihapus, cukup tidak tertaut.
4. **Gladi impor data awal di lokal**: jalankan dialog Impor sebagai Owner di jalur 2 memakai berkas sumber yang dipakai `scripts/ck/cek-impor.py`. Cocokkan jumlah dengan acuan (122 bahan, 52 produk, 28 supplier), catat lama impor, dan buka Bahan Baku, Supplier, Daftar Stok sesudahnya. Data asli tidak di-commit dan tidak dikirim ke Staging.

## Wilayah berkas
Boleh: `apps/web/app/central-kitchen/**`, `apps/web/app/gaya/workspaces.ts`, `apps/web/app/gaya/menu-search.tsx`, `packages/db/**` (hanya fungsi baca/simpan CK), `supabase/migrations/**` (migrasi baru saja) + `supabase/tests/p6k_*.test.sql`, `scripts/ck/ukur-kecepatan.mjs`, `docs/modul/produksi-ck/DEV-P6k.md`, `QA-P6k.md`, `qa-screenshot/p6k/`.
Dilarang: `tests/**` yang sudah ada dan `playwright.config.ts` (sedang dipangkas C#1 di 15b), `package.json`/`pnpm-lock.yaml` (paket baru: tanya PM dulu), berkas layout akar dan penanganan galat global (wilayah C#3).
Tes baru bila perlu: `tests/p6k-*.spec.ts`, utamakan cek terukur (lihat `docs/brief/P345-pangkas-tes-layar.md` bagian "Aturan baru").

## Kriteria selesai
1. `QA-P6k.md` berisi tabel **sebelum/sesudah** per layar (buka, pindah, simpan, ukuran JS, jumlah permintaan), dengan tanda ✅/❌ terhadap target. Yang tetap meleset diberi alasan dan usulan.
2. Grup "Contoh gaya" tidak tampil di sidebar maupun pencarian (cek dengan tes).
3. Gladi impor tercatat: jumlah cocok, lama impor, temuan.
4. `pnpm typecheck && pnpm lint && pnpm test && pnpm build` lolos, tes SQL lolos, tes layar menu yang berubah lolos di HP Chrome (`chromium-360`).
5. Matikan Supabase jalur 2, push cabang, laporan singkat, berhenti.

## Di luar lingkup
Uji di HP asli (owner, langkah 17), pemantauan galat (C#3), membuka jalur Prod.
