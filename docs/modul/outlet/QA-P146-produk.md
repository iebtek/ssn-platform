# QA P146 bagian Produk · Produk Utama, Ekstra, Paket, dan Master Resep

Diisi berdasarkan hasil verifikasi yang benar-benar dijalankan pada cabang `codex/p146-produk`.

## Kriteria brief

| Kriteria | Status | Bukti |
|---|---|---|
| Logika murni harga 6 saluran, kode otomatis, Pilih Outlet, jadwal WIB, dan rentang HPP/margin | Lulus | `node --test apps/web/app/outlet/_bersama/produk-logika.test.mjs apps/web/app/gaya/workspaces.test.mjs` — 44/44 lulus (5 tes Produk + 39 tes workspace) |
| Typecheck seluruh paket (`web`, `domain`, `db`, `ui`) | Lulus | `tsc --noEmit` pada keempat tsconfig keluar kode 0 tanpa galat |
| ESLint berkas Produk baru | Lulus | `eslint` pada `data-produk.ts`, `produk-logika.ts`, `_produk/`, `produk-utama/`, `produk-ekstra/`, `produk-paket/`, `master-resep/` — 0 galat, 0 peringatan |
| Build web statis (`next build`) pasca-merge 1b | Lulus | Next.js 16.4.6 export statis **83/83** halaman pada jalur 4 (exit 0) |
| Suite pgTAP penuh (termasuk `p146_produk.test.sql`, `p146_1b_bahan_stok.test.sql`, `p146_outlet.test.sql`) | Lulus | `SSN_JALUR=4 node scripts/lokal/jalur.mjs reset-jalur && test-db` — **116 berkas, 4.581 tes lulus** (13s) |
| Tes unit logika Produk (termasuk modal resep/master/paket) & workspaces | Lulus | `produk-logika.test.mjs` 6/6 lulus; `workspaces.test.mjs` 39/39 lulus |
| Typecheck `apps/web` & ESLint berkas yang diubah | Lulus | `tsc --noEmit -p apps/web/tsconfig.json` 0 galat; `eslint` 11 berkas Produk 0 galat, 0 peringatan |
| Browser E2E Produk & penjaga bilah (360 dan 1280) | Lulus | `p146-produk.spec.ts` + `p14z-bilah-penjaga.spec.ts` (4 rute Produk) — **20/20 lulus** (Chromium 360 & 1280); tangkapan layar terang & gelap tersimpan di `docs/modul/outlet/qa-screenshot/p146-produk/` |
| Regresi menu samping & 1b | Lulus | `p137-menu-samping.spec.ts` + `p146-1b-bahan-stok.spec.ts` (Chromium 1280) — **20 lulus, 2 skip** (khusus HP pada proyek 1280) |
| `keseragaman-daftar.spec.ts` | Lulus saat Koreksi 1 | Chromium 360 dan 1280 pada jalur 4 dengan Storage lokal aktif |

## Catatan perbaikan selama QA

- `supabase/tests/p146_produk.test.sql`: memperbaiki kolom `hrd.jam_kerja_outlet`, mengganti outlet Tutup uji dari `07` ke `05` (sesuai check constraint `hrd.wallet_outlet`), mengganti domain email uji ke `gmail.com` (sesuai `privat.buat_profil`), memakai errcode `'P0001'` pada `throws_ok`, serta menambah skenario lepas outlet dari ekstra wajib, ubah/batal jadwal, dan `jadwal_gagal`.
- `supabase/migrations/20261227020000_p146_produk.sql`: menambah validasi keberadaan `produk_utama_id` (tidak dihapus lunak) pada `produk_paket_isi`, serta menghapus kata `Paket ` ganda pada pesan error US-9 (`Paket Paket 02` → `Paket 02`).
- `apps/web/app/outlet/_produk/{dijual-outlet,terbit-ui}.tsx` dan `produk-{utama,paket}/form.tsx`: membungkus `Sakelar` dengan `<fieldset disabled>` agar sakelar terkunci/lihat saja nonaktif secara bawaan HTML.

## Yang belum terbukti secara lokal

- Suite Playwright tiga proyek penuh serta `scripts/ck/uji-bersamaan.mjs` penuh dijalankan di CI.
- Pengujian iPhone asli, login Google sungguhan, dan unggah foto ke bucket privat `outlet-produk` di Staging/Supabase Storage sungguhan.

## Koreksi 1

| Kriteria | Bukti |
|---|---|
| Master Resep menolak bahan yang belum berlaku untuk pemakai tampil dan terjadwal | pgTAP memeriksa daftar Produk Utama dan pilihan Ekstra pada penolakan langsung dan saat jadwal tiba. Versi berlaku tetap dipakai. |
| Evaluasi jadwal dan penulis bahan memakai kunci penulis Produk | pgTAP memeriksa kunci transaksi yang dipegang masing-masing fungsi dan memastikan pembacaan ulang jadwal gagal tidak menambah riwayat. Uji dua sesi lokal memastikan evaluasi menunggu di kunci penulis dan berjalan sesudah kunci dilepas. |
| Draf baru tetap terbuka setelah jadwal gagal | Playwright menyimpan lalu membuka ulang draf dengan jadwal gagal yang masih tercatat. pgTAP memastikan pembatalan jadwal gagal mempertahankan draf baru. |
| Outlet Tutup dan terhapus tersaring | Playwright memeriksa isi kiriman form. pgTAP memeriksa simpan, penerbitan jadwal dengan outlet yang masih layak, dan penolakan saat tidak ada outlet tersisa. |
| Cakupan paket tetap terlindungi saat produk tersembunyi disimpan | pgTAP menolak pelepasan outlet paket lewat mode `simpan` dan `mati`, serta menerima simpan saat cakupan paket tetap terpenuhi. |

Reset jalur 4 dan pgTAP penuh lulus dengan 4.598 tes dalam 116 berkas. Typecheck, lint, unit, dan build lulus. Lint melaporkan tiga peringatan lama di berkas dokumen referensi.

Playwright menjalankan Produk, penjaga bilah, Bahan Baku dan Stok Outlet, serta keseragaman daftar. Chromium 360 dan 1280 masing-masing lulus 63 tes. WebKit 360 lulus tujuh tes Produk. Skenario simpan draf juga lulus saat diulang di Chromium 360.

