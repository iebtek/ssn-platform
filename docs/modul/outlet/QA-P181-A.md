# QA-P181-A · Harga saluran dan komponen pemilih

| Kriteria | Hasil | Bukti |
|---|---|---|
| Flag harga tersimpan dan backfill aman | Lulus | Migrasi berhasil diterapkan pada Supabase lokal jalur 1, pgTAP 122 berkas dan 4.942 tes lulus. |
| Harga Kasir dipakai saat sakelar mati | Lulus | Unit `produk-logika.test.mjs`, 9 tes lulus, termasuk harga efektif dan peringatan modal saat off. |
| Sakelar tersedia di tiga form Produk | Lulus | TypeScript dan lint berkas terkait lulus. Build Next.js langsung lulus. |
| Dropdown cari dan popup bersama | Lulus statis | TypeScript dan lint komponen lulus. Perilaku browser belum terbukti. |
| Tampilan 360/1280 dan akses per peran | Belum terbukti | E2E 13 skenario terhenti sebelum membuka layar karena runner `local-auth` memerlukan status Supabase dan binary pnpm tidak tersedia di lingkungan. |

## Perintah QA

- `node --test apps/web/app/outlet/_bersama/produk-logika.test.mjs` lulus, 9/9.
- `node_modules/.bin/tsc --noEmit -p apps/web/tsconfig.json` lulus.
- ESLint pada semua berkas P181-A lulus tanpa error.
- `node_modules/.bin/turbo run build` tidak dapat dijalankan karena binary pnpm tidak tersedia. `apps/web/node_modules/.bin/next build` lulus.
- `SSN_JALUR=1 node scripts/lokal/jalur.mjs test tests/p146-produk.spec.ts` tidak berjalan karena wrapper membutuhkan pnpm. Supabase jalur 1 sudah dimatikan sesudah tes terakhir.

Belum diuji di iPhone asli, browser WebKit, tema gelap melalui render langsung, dan login Google sungguhan.
