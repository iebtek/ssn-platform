# QA-P181-A · Harga saluran dan komponen pemilih

| Kriteria | Hasil | Bukti |
|---|---|---|
| Flag harga tersimpan dan backfill aman | Lulus | Migrasi berhasil diterapkan pada Supabase lokal jalur 1. pgTAP P146 Produk lulus 94/94, termasuk Produk Utama, Paket, Ekstra, salin Ekstra, dan backfill. |
| Harga Kasir dipakai saat sakelar mati | Lulus | Unit `produk-logika.test.mjs` lulus 9/9 dan `tests/p181-komponen.test.mjs` (`beda.ts`) lulus 2/2. E2E `tests/p181-harga-saluran.spec.ts` memverifikasi produk baru default Off, peringatan di bawah modal hilang saat Off, dan nilai saluran kembali saat On. |
| Sakelar tersedia di tiga form Produk | Lulus | TypeScript semua paket dan `eslint .` (0 error) lulus. Build `apps/web` dengan environment jalur 1 lulus. Mode baca saja merender sakelar terkunci serta teks rupiah statis (`Ikuti Kasir` / `formatRupiahProduk`). |
| Dropdown cari dan popup bersama | Lulus | Tes browser `tests/p181-komponen.spec.ts` lulus 6/6 (chromium-360, chromium-1280, webkit-360). Draf sinkron saat `buka` false→true, Batal tidak menyimpan, slot kategori dan pagination muat dalam viewport 360 px, serta `Pilihan` membedakan label duplikat, menolak UUID, dan menjaga input `name`. |
| Tampilan 360/1280 dan akses per peran | Lulus | `tests/p181-harga-saluran.spec.ts` (Owner + Purchasing baca saja) lulus 6/6 dan `tests/p146-produk.spec.ts` lulus 39/39 di chromium-360, chromium-1280, dan webkit-360. |

## Perintah QA

- Typecheck `tsc --noEmit` pada `apps/web`, `packages/domain`, `packages/ui`, dan `packages/db` lulus (0 error).
- `eslint .` lulus (0 error, 3 warning lama di luar wilayah P181-A).
- Unit test `produk-logika.test.mjs`, `tests/p181-komponen.test.mjs`, `dialog-seragam.test.mjs`, `isian-angka-satu-pintu.test.mjs`, `format-isian-angka.test.mjs`, dan `surat-jalan.test.mjs` lulus 21/21.
- Build `SSN_JALUR=1 node scripts/lokal/jalur.mjs build` (via `next build`) lulus.
- pgTAP `supabase/tests/p146_produk.test.sql` pada Supabase jalur 1 lulus 94/94.
- E2E jalur 1 (3 proyek: chromium-360, chromium-1280, webkit-360): `tests/p181-harga-saluran.spec.ts` lulus 6/6, `tests/p181-komponen.spec.ts` lulus 6/6, dan `tests/p146-produk.spec.ts` lulus 39/39.
- Tangkapan layar terang 360 px dan 1280 px tersimpan di `docs/modul/outlet/qa-screenshot/p181-a/` (`harga-saluran-on`, `harga-saluran-off`, `harga-saluran-baca`, `popup-pilih-barang`, `pilihan-cari`).
- Supabase jalur 1 dimatikan (`jalur.mjs stop`) dan `test-results/` dihapus sesudah tes terakhir.

Belum diuji di iPhone asli, login Google sungguhan, dan paket `pnpm` langsung karena binary `pnpm` tidak terpasang di lingkungan shell.
