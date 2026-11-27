# Brief P3a — Fondasi layar Central Kitchen (gelombang 0)

> Dari PM, 27 Nov 2026. Untuk Codex **C#1**, **chat baru**. Baca `AGENTS.md` (terutama "Kerja paralel 3 agent") dulu.
> Cabang: `codex/p3a` dari `main`. Worktree: `.worktrees/p3a`.
> Paralel dengan C#2 (P3i, `packages/domain/src/impor/**` + migrasi impor) dan C#3 (P6c, `.github/workflows/**` + skrip Auth).

## Latar
Gelombang 1 nanti menjalankan tiga layar bersamaan: C#1 P3 Data induk (Bahan Baku, Supplier, dialog Impor), C#2 P4 Pembelian (Purchase Order, Faktur), C#3 P5 Stok (Daftar Stok, Stok Opname, Stok Terbuang). Supaya ketiganya tidak membuat komponen yang sama tiga kali dan tidak saling tabrak, bagian bersama dibangun sekali di sini. Database CK fase 1 sudah ada (P2b, kontrak di `docs/modul/produksi-ck/DEV-P2b.md`). Gaya B dan menu sudah ada (P0c–P1b).

## Lingkup
1. **Rute per menu CK.** Tiap menu CK fase 1 punya folder sendiri di `apps/web/app/central-kitchen/<slug>/` (daftar-stok, stok-opname, stok-terbuang, purchase-order, faktur-pembelian, supplier, bahan-baku), awalnya berisi halaman kosong "Segera hadir" yang dijaga peran (Owner, Manager, Inventory). Ubah `menuPath` agar tidak lagi menunjuk `/gaya/b/stok/` dan `/gaya/b/faktur/`. Halaman `/gaya` tetap ada sebagai contoh gaya. Pastikan tidak ada jalur ganda dengan `[workspace]/[menu]`. Menu Produksi dan Penjualan ke Outlet tetap "Segera hadir".
2. **Komponen bersama** di `apps/web/app/central-kitchen/_bersama/`, dipakai ketiga layar:
   - kerangka halaman daftar dokumen: judul, tombol buat, filter tanggal dan status, tabel dengan status berwarna sesuai design system, kosong/memuat/galat;
   - kerangka form dokumen: kepala (tanggal, nomor, status), baris barang, bilah ringkasan, Simpan Draf / Simpan Final, Void dengan alasan wajib, peringatan;
   - pemilih bahan (cari nama/SKU, tampil satuan) dan pemilih supplier;
   - isian jumlah + satuan dengan konversi dari `packages/domain`, format rupiah, jumlah, dan tanggal Indonesia;
   - penerjemah kode galat P2b (tabel "Galat" di `DEV-P2b.md`) ke pesan Bahasa Indonesia yang jelas, termasuk detail `STOK_MINUS`;
   - penyembunyi harga mengikuti `boleh_lihat_harga()`.
   Ambil pola dari prototipe gaya B (`apps/web/app/gaya/b/faktur`, `stok`) dan acuan Majoo di `docs/modul/produksi-ck/referensi-majoo/`. Komponen dasar dipakai dari `packages/ui`. Salinan komponen di `apps/web/app/gaya/b/_ui/` yang sudah ada padanannya di `packages/ui` jangan dipakai untuk layar baru.
3. **Akses data** di `packages/db`: fungsi baca/tulis bertipe untuk view dan RPC CK yang dibutuhkan P3–P5, plus satu cara seragam menangani galat dan peringatan dari RPC.
4. **Data contoh fiktif** untuk lokal dan tes (bahan bersatuan bertingkat, supplier, saldo, PO, faktur, opname) yang bisa dimuat ulang dengan satu perintah. Tidak memakai data asli.
5. **Tiga jalur lokal yang bisa jalan bersamaan.** Mulai gelombang 1, tiga agent menjalankan Supabase lokal, pratinjau, dan Playwright di laptop yang sama (16 GB, Docker 7,7 GB). Buat satu cara (mis. variabel `SSN_JALUR=1|2|3`) yang memberi tiap jalur project_id, blok port Supabase, dan port pratinjau sendiri, dengan layanan Supabase yang tidak perlu dimatikan supaya hemat memori. Perilaku CI dan perintah lama tanpa variabel tetap sama. Buktikan tiga jalur bisa menyala bersamaan dan menjalankan tes tanpa saling ganggu, lalu ukur memori yang terpakai.
6. **Bantuan tes**: masuk sebagai peran fiktif (Owner, Manager, Inventory, HRD, Logistik) untuk Playwright, memakai pola `tests/local-auth.mjs`.
7. **Tulis `DEV-P3a.md`** sebagai panduan gelombang 1: daftar komponen bersama dan cara memakainya, rute tiap menu, cara menyalakan jalur 1/2/3, cara memuat data contoh, dan wilayah berkas tiap layar.

## Wilayah berkas
Boleh: `apps/web/app/central-kitchen/**`, `apps/web/app/gaya/workspaces.ts`, `apps/web/app/[workspace]/**`, `packages/ui/**`, `packages/db/**`, `package.json`, `pnpm-lock.yaml`, `supabase/config.jsonc` (hanya untuk jalur lokal), `supabase/seed*` atau skrip data contoh, `playwright.config.ts`, `tests/local-auth.mjs`, `tests/run-e2e.mjs`, `tests/p3a-*.spec.ts`, tes lama yang terdampak perubahan rute (mis. `tests/gaya.spec.ts`, `tests/faktur.spec.ts`, `tests/area.spec.ts`; pemeriksaan lama tetap dipertahankan dengan membuka `/gaya/b/...` langsung, tambahan PM 27 Nov), skrip pendukung lokal, `docs/modul/produksi-ck/DEV-P3a.md`, `QA-P3a.md`, `qa-screenshot/p3a/`.
Dilarang: `supabase/migrations/**`, `supabase/tests/**`, `packages/domain/**`, `.github/**`, `scripts/auth-*/**`, `scripts/cadangan/**`.

## Kriteria selesai
- [ ] `pnpm install --frozen-lockfile && pnpm typecheck && pnpm lint && pnpm test && pnpm build` lolos. CI hijau di `codex/p3a`.
- [ ] Semua menu CK fase 1 membuka halaman sendiri, dijaga peran (HRD/Logistik melihat "bukan untuk peranmu"), tes lama tetap hijau.
- [ ] Halaman contoh di `/gaya` atau tes Playwright memperlihatkan tiap komponen bersama di 360 dan 1280 px, terang dan gelap; axe lolos. Tangkapan di `qa-screenshot/p3a/`.
- [ ] Bukti tiga jalur lokal menyala bersamaan dan tesnya lolos, beserta angka memori, di `QA-P3a.md`.
- [ ] `DEV-P3a.md` cukup jelas untuk C#1, C#2, C#3 di gelombang 1 tanpa bertanya ulang.
- [ ] Diff hanya di wilayah berkas di atas. Laporan singkat.

## Di luar lingkup
Isi layar Bahan Baku, Supplier, PO, Faktur, dan Stok (gelombang 1); perubahan database; email stok menipis (ditunda sampai setelah live, owner 27 Nov).
