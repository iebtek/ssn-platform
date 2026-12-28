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
