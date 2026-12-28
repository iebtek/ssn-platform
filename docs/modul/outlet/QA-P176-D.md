# QA P176-D · Faktur Outlet

| Kriteria | Hasil | Bukti |
|---|---|---|
| Hak akses Finance dan Crew | Lulus | `supabase/tests/p176d_faktur_outlet.test.sql`, 15 pemeriksaan |
| Draf tidak mengubah stok | Lulus | Tes SQL pemeriksaan 4–5 |
| Final menambah stok sekali dan status Diterima | Lulus | Tes SQL pemeriksaan 7–10 |
| Void membalik stok dan Crew ditolak | Lulus | Tes SQL pemeriksaan 11–13 |
| Draf lama di outlet Tutup dapat Final | Lulus | Tes SQL pemeriksaan 14–15 |
| Pembaca nota CK | Lulus | `node --test supabase/functions/nota-baca/baca-claude.test.mjs`, 11 lulus |
| Layar daftar dan kartu barang HP | Belum dijalankan | Tes Playwright P176-D dibuat, menunggu jalur build/runner |

`pnpm lint`, typecheck web, build web, tes menu, dan tes pembaca nota lulus. iPhone asli, login Google sungguhan, unggah foto nyata, layanan AI asli, dan browser selain Chromium belum diuji.

## QA revisi tinjauan kedua · 28 Des 2026

| Kriteria | Hasil | Bukti |
|---|---|---|
| UUID opsional, detail edit, dan angka Indonesia | Lulus statis | `tsc -p apps/web/tsconfig.json --noEmit`, form memakai null dan `normalisasiAngka` |
| Alasan Cek Harga | Lulus statis | `0b542177`, field alasan dan payload RPC |
| Modal stok awal + pembelian berharga | Belum dieksekusi | pgTAP ditambah di `58575d62`, runner Supabase belum tersedia di PATH |
| PO parsial/penuh dan kartu PO | Belum dieksekusi | RPC, kartu, dan pgTAP sudah ditambah |
| Hak Crew dan Finance | Lulus statis | `c680fb10`, filter aksi daftar/detail |
| Lint dan TypeScript area berubah | Lulus | ESLint lokal tanpa error, `tsc` lokal lulus |
| Browser 360/1280, unggah, sesi lokal, dan layanan OCR | Belum dieksekusi | Memerlukan jalur lokal dan browser. OCR asli tidak dipanggil |

## Hasil verifikasi akhir · 28 Des 2026

| Kriteria | Hasil | Bukti |
|---|---|---|
| Migrasi & pgTAP (`SSN_JALUR=1`) | Lulus | `reset-jalur` dan `test-db`: **122 berkas, 4924 tes PASS** (termasuk `p176d_faktur_outlet.test.sql`) |
| TypeScript & ESLint area berubah | Lulus | `node_modules/.bin/tsc -p apps/web/tsconfig.json --noEmit` dan `eslint` 0 galat |
| Tes unit terkait | Lulus | `format-isian-angka`, `workspaces`, `nota-baca/baca-claude`: **57/57 PASS** |
| Build statis web | Lulus | `apps/web/node_modules/.bin/next build` terhadap API `SSN_JALUR=1`: **87/87 halaman** |
| Playwright 360 px & 1280 px | Lulus | `tests/p176d-faktur-outlet.spec.ts`: **6/6 PASS** (sesi lokal aktif tanpa redirect ke `/masuk/`, kartu PO tampil, angka `1,5` dan `1.000` menjadi `Total Rp1.500` dan terkirim `"1.5"`/`"1000"` + UUID `null`, alur PO memuat baris, detail `Diterima` menampilkan `Cetak` & `Cek harga`, `Cek harga` mengirim `1250` + alasan) |
| Tangkapan layar 360 & 1280 terang | Ada | `docs/modul/outlet/qa-screenshot/p176-d/{daftar,form,detail}-{360,1280}.png` |

Belum terbukti: uji balapan dua koneksi bersamaan sungguhan pada baris PO/Faktur yang sama (pgTAP hanya menguji idempotensi UUID dan penolakan revisi usang dalam satu transaksi), alur simpan PO parsial/penuh langsung ke Postgres lewat browser (Playwright memakai Auth lokal asli dengan fixture `page.route` untuk RPC), E2E browser peran `crew` (`tests/local-auth.mjs` belum memuat `crew`), `webkit-360`, `keseragaman-daftar.spec.ts`, perbandingan berdampingan dengan Supplier, unggah foto Storage asli, Edge Function `nota-baca` end-to-end dengan `NOTA_AI_MODE=contoh`, layanan AI asli, login Google asli, dan iPhone fisik.

## Koreksi kegagalan CI `c05f0ebf` · 28 Des 2026

Kegagalan CI yang terjadi pada `c05f0ebf`:

- `scripts/ck/uji-bersamaan.mjs` merah (`outlet_izin_foto_faktur does not exist`) karena dump skema storage ikut menyalin policy `outlet_nota_` sebelum migrasi dijalankan.
- `tests/p14z-bilah-penjaga.spec.ts` gagal pada `/outlet/faktur-pembelian/` karena rute itu jatuh ke handler Crew HRD, bukan Faktur Pembelian.
- `tests/p146-1b-bahan-stok.spec.ts:540` gagal karena daftar tautan Menu Outlet untuk Crew bertambah `Faktur Pembelian`.

| Kriteria | Hasil | Bukti |
|---|---|---|
| `scripts/ck/uji-bersamaan.mjs` (`SSN_JALUR=1`) | Lulus | `d0bc39d7`, saldo CK bersamaan `70 -> 75` dan wallet tiruan lulus |
| `p14z-bilah-penjaga.spec.ts` (`/outlet/faktur-pembelian/`) | Lulus | `7908f919`, **2/2 PASS** (`chromium-360` dan `chromium-1280`) |
| `p146-1b-bahan-stok.spec.ts` | Lulus | `7908f919`, **24/24 PASS** (20 non-Crew dan 4 Crew dengan `SSN_QA_STORAGE`) |
| `p176d-faktur-outlet.spec.ts` | Lulus | `99d71f76`, **8/8 PASS** (satuan/harga PO, hitung ulang CK, galat unggah tanpa outlet, dialog Hapus/Void dari daftar, screenshot hanya bila `P176D_BUKTI=1`) |
| pgTAP `p176d_faktur_outlet.test.sql` | Lulus | **34/34 PASS** setelah `reset-jalur` |
| ESLint area berubah & build web (TypeScript) | Lulus | ESLint 0 galat, `next build` **87/87 halaman** |

Catatan: `pnpm` tidak tersedia di PATH sehingga verifikasi memakai biner lokal (`eslint`, `next build`, `serve`, `playwright`, `supabase`). Pengujian CI tiga proyek (`webkit-360`), simpan PO langsung ke Postgres lewat browser, `keseragaman-daftar.spec.ts`, unggah Storage/OCR E2E, layanan AI asli, login Google asli, dan iPhone fisik belum dijalankan.

## Koreksi CI `52248805808` · 28 Des 2026

- Penyebab gagal pada ketiga job (`check`, `Chromium (1280)`, `WebKit (2/3)`) hanya `tests/p176b-po-outlet.spec.ts:110` akibat `KartuPOBelumDifaktur` masih terpasang ganda di `apps/web/app/outlet/purchase-order/daftar.tsx` (menggeser kotak cari/tabel PO 92,56 px di 1280 px dan 176,56 px di 360 px dibanding Supplier). Pola CK hanya menampilkan kartu ini di halaman Faktur Pembelian.
- Perbaikan: menghapus duplikat `KartuPOBelumDifaktur` dari `apps/web/app/outlet/purchase-order/daftar.tsx`; kartu tetap tampil di `apps/web/app/outlet/faktur-pembelian/daftar.tsx`.
- Bukti lokal (`SSN_JALUR=1`): ESLint berkas berubah lulus, `next build` + TypeScript **87/87 halaman**, Playwright `p176b-po-outlet.spec.ts` dan `p176d-faktur-outlet.spec.ts` **42/42 PASS** (`chromium-360`, `chromium-1280`, `webkit-360`).
- Daftar `p146`–`p14c-1` tidak gagal pada log CI `52248805808` (`check`: 1463 lulus/1 gagal, `Chromium (1280)`: 1423 lulus/1 gagal, `WebKit (2/3)`: 397 lulus/1 gagal, `WebKit (1/3)` dan `WebKit (3/3)` sukses).
