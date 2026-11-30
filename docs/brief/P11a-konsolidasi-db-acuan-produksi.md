# P11a: Konsolidasi database Acuan, Rencana, dan Log ke `main`

> Dibuat PM 30 Nov 2026 (owner: prototipe fase 2 OK semua, langsung rancang database). Untuk **C#1**, cabang `codex/p11a` dari `origin/main` (`.worktrees/p3`, jalur 1), setelah P10h selesai.
> Acuan utama: `docs/modul/produksi-ck/skema-fase2.md` **bagian 9** (final). Kontrak RPC: `DEV-P9f.md` dan `DEV-P9l.md` di cabang `origin/codex/p9l`.

## Latar
- Database Acuan (P9f) dan Rencana/Log (P9l) sudah kamu bangun di cabang `codex/p9l`, lalu ditahan sambil menunggu prototipe final.
- Prototipe sekarang final. Sejak cabang itu dibuat, `main` sudah bertambah migrasi sampai `20261129000600` dan beberapa perubahan prototipe (P9i, P9v, P9x, P9y, P9z, P10a).

## Lingkup
1. Bawa isi `origin/codex/p9l` (migrasi, tes pgTAP, fixture, DEV/QA P9f dan P9l) ke cabang baru dari `origin/main`.
2. Terapkan **semua** penyesuaian di `skema-fase2.md` bagian 9.2 butir a–g:
   - a. Stempel ulang `20261201000100`–`000600`.
   - b. Buang kolom ganda `bisa_dijual`.
   - c. `lebih` di `waste_produksi` dan `lebih_dari_standar` di rincian Log.
   - d. Rujukan Log di `ck_stok_terbuang`, dan kolom `barang` memuat produk/varian.
   - e. Alasan, pelaku, dan waktu Void per baris di rincian `ck_rencana`.
   - f. Tes koreksi masak.
   - g. `mulai` tetap kosong.
3. Pastikan migrasi berjalan di atas data fase 1 yang ada:
   - `supabase db reset` lokal lulus.
   - Uji juga di atas salinan data Staging lokal bila tersedia. Data produk impor P3i dipetakan sesuai tabel "Pemetaan produk lama" DEV-P9f.
4. View fase 1 dan P10a/P10b yang sudah dipakai layar tetap kompatibel: kolom tidak hilang, layar fase 1 tetap jalan tanpa perubahan kode.
5. Fixture domain `packages/domain/fixtures/produksi-*.json` tetap lulus di pgTAP. Tambah contoh Bumbu Kencur (modal per porsi Rp817,0495) bila datanya tersedia di fixture P9c; bila tidak, tulis di DEV.

## Di luar lingkup
- Menyambung layar ke RPC. Itu P11c/P11d. Layar fase 2 tetap prototipe.
- Database Penjualan. Itu P11b (C#3), dengan stempel `20261201001000` ke atas.
- Audit T4.

## Tes
- `supabase db reset` + semua tes pgTAP (`supabase test db`) lulus.
- Typecheck, lint, unit, build lulus.
- Spec Playwright fase 1 yang menyentuh stok, opname, terbuang, bahan baku, dan Inventori lulus di Chromium 360/1280. Tujuannya membuktikan view lama tetap kompatibel.

## Wilayah berkas
- `supabase/migrations/20261201000*`, `supabase/tests/`.
- `packages/db` (tipe hasil generate) bila perlu.
- `docs/modul/produksi-ck/DEV-P11a.md`, `QA-P11a.md`. DEV P9f/P9l ikut dibawa.

## Kriteria selesai
- DEV-P11a mencatat tiap butir 9.2 dan tempatnya (berkas:baris).
- Commit, push, lapor singkat, berhenti.
