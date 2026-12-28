# QA-P181-A · Harga saluran dan komponen pemilih

| Kriteria | Hasil | Bukti |
|---|---|---|
| Flag harga tersimpan dan backfill aman | Lulus | Migrasi berhasil diterapkan pada Supabase lokal jalur 1. pgTAP P146 Produk lulus 94/94, termasuk Produk Utama, Paket, Ekstra, salin Ekstra, dan backfill. |
| Harga Kasir dipakai saat sakelar mati | Lulus | Unit `produk-logika.test.mjs`, 9 tes lulus, termasuk harga efektif dan peringatan modal saat off. |
| Sakelar tersedia di tiga form Produk | Lulus | TypeScript dan lint berkas terkait lulus. Build Next.js langsung lulus. |
| Dropdown cari dan popup bersama | Lulus kontrak | Tes `tests/p181-komponen.test.mjs` lulus 2/2. Centang memakai draf lokal, pencarian di-reset, slot saringanKategori/pagination tersedia, dan UUID tidak menjadi kata pencarian. |
| Tampilan 360/1280 dan akses per peran | Sebagian lulus | Skenario yang gagal di CI sudah lulus lokal setelah build memakai environment jalur. Produk Utama lulus chromium-1280 dan Produk Paket lulus webkit-360. |

## Perintah QA

- `node --test apps/web/app/outlet/_bersama/produk-logika.test.mjs` lulus, 9/9.
- `node_modules/.bin/tsc --noEmit -p apps/web/tsconfig.json` lulus.
- ESLint pada semua berkas P181-A lulus tanpa error.
- `node_modules/.bin/turbo run build` tidak dapat dijalankan karena binary pnpm tidak tersedia. `apps/web/node_modules/.bin/next build` lulus.
- Dua skenario CI dijalankan dengan `SSN_JALUR=1 node scripts/lokal/jalur.mjs test tests/p146-produk.spec.ts --project=chromium-1280 --grep 'Produk Utama menguji langkah'` dan proyek `webkit-360 --grep 'Produk Paket memisahkan isi'`, keduanya lulus 1/1.
- `tests/p181-harga-saluran.spec.ts` lulus di chromium-360 1/1 dan webkit-360 1/1.
- `tests/p181-komponen.test.mjs` lulus 2/2.
- Supabase jalur 1 dimatikan sesudah tes terakhir.

Belum diuji di iPhone asli, tema gelap melalui render langsung, dan login Google sungguhan.
