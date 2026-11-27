# Brief P3 — Data induk: Bahan Baku, Supplier, dialog Impor (gelombang 1)

> Dari PM, 27 Nov 2026. Untuk Codex **C#1**, chat baru. Baca `AGENTS.md` (terutama "Kerja paralel 3 agent" dan "Hemat jatah Codex") dulu.
> Cabang: `codex/p3` dari `main`. Worktree: `.worktrees/p3`. Jalur lokal: `SSN_JALUR=1`.
> Paralel dengan C#2 (P4 Pembelian, jalur 2) dan C#3 (P5 Stok, jalur 3).

## Bahan wajib dibaca
- PRD `docs/modul/produksi-ck/PRD.md`: US-2.6 (Supplier), US-1.6 (impor), bagian 2.7 (aturan tampilan), bagian 7 "Fase 1" kelompok *Pembuatan file dan data awal* dan *Data Stok*, keputusan 80, 89, 91, 93, 94, 95, 97, 99, 113, 142, 143, 148, 149.
- Fondasi dan kontrak: `DEV-P3a.md` (komponen, jalur, data contoh), `DEV-P3i.md` (kontrak dialog impor), `DEV-P2b.md` (RPC dan galat).
- Acuan susunan Majoo: `docs/modul/produksi-ck/referensi-majoo/01-bahan-baku-*.png`. Gaya tetap design system kita (template B, `packages/ui`).

## Lingkup
1. **Bahan Baku** (`/central-kitchen/bahan-baku/`): daftar dengan cari, filter kategori dan status, paging; form buat/ubah dengan identitas satu baris di layar lebar (Nama, SKU, Kategori + "Kategori baru", Status), satuan bertingkat (satuan dasar terkunci setelah disimpan, konversi, SKU satuan, harga beli bila berhak), Monitor, Min (bersatuan dasar), frekuensi opname. SKU bahan dan semua SKU satuan unik dengan pesan yang menyebut pemakainya. Hapus hanya Owner/Manager dan ditolak bila masih dipakai.
2. **Supplier** (`/central-kitchen/supplier/`): daftar dan form (Nama, Telepon wajib, Kota, Status satu baris di layar lebar; Alamat dan Keterangan selebar kartu). Nama kembar ditolak. Supplier hasil impor yang diedit wajib dilengkapi telepon (`TELEPON_WAJIB` tampil di isian telepon). Hapus seperti Bahan Baku.
3. **Dialog Impor** (khusus Owner, dari halaman Bahan Baku): pilih `CK Stock (4).xlsx` dan `supplier-awal.csv`, baca di browser, panggil `siapkanImpor`, tampilkan laporan (jumlah per jenis, baris dilewati beserta alasan, catatan yang perlu dilengkapi Inventory) sebelum konfirmasi, lalu `ck_impor_awal` dan tampilkan ringkasan dibuat/diperbarui/dilewati. Pasang satu pembaca xlsx/csv untuk browser yang terawat dan bebas celah keamanan yang diketahui; tulis alasan dan versinya di DEV.
4. **Pekerjaan bersama** (hanya C#1 di gelombang 1): perbarui tipe `packages/db` untuk RPC impor; tambah pesan Indonesia untuk kode galat baru P3i (`TELEPON_WAJIB`, `NAMA_BAHAN_KEMBAR`, `NAMA_PRODUK_KEMBAR`, `BAHAN_SUDAH_BERTRANSAKSI`, `PRODUK_SUDAH_BERTRANSAKSI`, `INDUK_TIDAK_VALID`, `FORMAT_IMPOR`, `NAMA_WAJIB`); sembunyikan grup menu "Contoh gaya" dari menu (halamannya tetap bisa dibuka lewat alamat). Bila C#2 atau C#3 butuh perubahan bersama, PM yang meneruskan ke kamu.
5. Harga tidak tampil dan tidak ada di respons jaringan untuk peran tanpa hak lihat harga (keputusan 80, dicek di Playwright lewat respons, bukan hanya layar).

## Wilayah berkas
Boleh: `apps/web/app/central-kitchen/bahan-baku/**`, `apps/web/app/central-kitchen/supplier/**`, `apps/web/app/central-kitchen/_bersama/**`, `apps/web/app/gaya/workspaces.ts`, berkas navigasi bersama di `apps/web/app/gaya/` (mis. `menu-search.tsx`, `navigation.tsx`) dan `apps/web/app/masuk/akses.tsx` seperlunya untuk menyembunyikan menu contoh (tambahan PM 27 Nov), `packages/db/**`, `package.json`, `pnpm-lock.yaml`, `apps/web/package.json`, `tests/p3-*.spec.ts`, `docs/modul/produksi-ck/DEV-P3.md`, `QA-P3.md`, `qa-screenshot/p3/`.
Dilarang: folder layar C#2 dan C#3, `supabase/**` (perlu fungsi database baru: berhenti dan tanya PM), `packages/domain/**` kecuali memakai, `.github/**`, `scripts/auth-*/**`, `scripts/cadangan/**`.

## Kriteria selesai
- [ ] `pnpm install --frozen-lockfile && pnpm typecheck && pnpm lint && pnpm test && pnpm build` lolos. CI hijau di `codex/p3`.
- [ ] Playwright Chromium 360/1280 dan WebKit 360, terang dan gelap, axe lolos: alur buat/ubah/hapus Bahan Baku dan Supplier, SKU kembar, nama kembar, hapus ditolak saat dipakai, peran Inventory vs Owner/Manager, harga tersembunyi, dialog impor dengan fixture fiktif.
- [ ] Uji impor dengan berkas asli di jalur lokal: jumlah dibuat sesuai PRD (122 bahan, 52 produk, 28 supplier) dan impor ulang menghasilkan semua "dilewati". Berkas asli tidak masuk repo; tulis angkanya saja di QA.
- [ ] `QA-P3.md` memetakan tiap butir PRD bagian 7 yang relevan ke lolos/gagal + bukti. Butir khusus Apps Script (Sheet, Perbarui Sheet, kode akses) ditandai "tidak berlaku di platform baru".
- [ ] Tangkapan di `qa-screenshot/p3/`. Diff hanya di wilayah berkas. Laporan singkat dengan link pratinjau `https://codex-p3-stag.sngroup.workers.dev`, lalu tunggu owner mencoba (owner boleh mencoba impor berkas asli di pratinjau; datanya masuk `ssn-staging`).

## Di luar lingkup
Layar Pembelian dan Stok, stok awal (lewat Stok Opname di P5), email stok menipis (keputusan 153), resep dan produksi (fase 2).
