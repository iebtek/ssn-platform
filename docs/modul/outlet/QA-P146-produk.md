# QA P146 bagian Produk · Produk Utama, Ekstra, Paket, dan Master Resep

Diisi berdasarkan hasil verifikasi yang benar-benar dijalankan pada cabang `codex/p146-produk`.

## Kriteria brief

| Kriteria | Status | Bukti |
|---|---|---|
| Logika murni harga 6 saluran, kode otomatis, Pilih Outlet, jadwal WIB, dan rentang HPP/margin | Lulus | `node --test apps/web/app/outlet/_bersama/produk-logika.test.mjs apps/web/app/gaya/workspaces.test.mjs` — 44/44 lulus (5 tes Produk + 39 tes workspace) |
| Typecheck seluruh paket (`web`, `domain`, `db`, `ui`) | Lulus | `tsc --noEmit` pada keempat tsconfig keluar kode 0 tanpa galat |
| ESLint berkas Produk baru | Lulus | `eslint` pada `data-produk.ts`, `produk-logika.ts`, `_produk/`, `produk-utama/`, `produk-ekstra/`, `produk-paket/`, `master-resep/` — 0 galat, 0 peringatan |
| Build web statis (`next build`) | Lulus | Next.js 16.4.6 export statis **81/81** halaman termasuk `/outlet/produk-utama`, `/outlet/produk-ekstra`, `/outlet/produk-paket`, dan `/outlet/master-resep` (exit 0) |
| Migrasi & pgTAP standalone (`supabase/tests/p146_produk.test.sql`) | Lulus | Dijalankan dalam transaksi `BEGIN ... ROLLBACK` pada `supabase_db_ssn-ck-jalur-4` (stub `bahan_terhubung() = false`) — **54/54** lulus |
| Regresi pgTAP tahap 1a (`supabase/tests/p146_outlet.test.sql`) | Lulus | Dijalankan dalam transaksi `BEGIN ... ROLLBACK` bersama `20261227020000_p146_produk.sql` pada `supabase_db_ssn-ck-jalur-4` — **86/86** lulus |
| Guard resep kosong saat `outlet.bahan` terhubung | Lulus | Dijalankan dalam transaksi `BEGIN ... ROLLBACK` memakai tabel `1b` yang ada di `jalur-4` — **2/2** lulus (`bahan_terhubung() = true` dan Produk Utama tanpa resep dasar ditolak tampil) |
| Tes repo Node lain (`scripts/lokal/*`, `tests/p13c`, `p13e`, `p36`, `p8b`) | Lulus | `node --test` — 24/24 lulus |
| Browser E2E 360 dan 1280 (terang dan gelap) + tangkapan layar | Belum bisa dijalankan | Diblokir aturan paralel brief: `workspaces.ts` dilarang disentuh sampai `P146-1b` digabung, sehingga `apps/web/app/masuk/akses.tsx` menampilkan 404 saat keempat rute Produk dibuka langsung |
| Sambungan `outlet.bahan`, `outlet.bahan_outlet`, `outlet.stok_saldo`, margin kotor nyata, dan cek balik hapus bahan | Menunggu `P146-1b` | Sesuai bagian *Pemeriksaan ketergantungan terhadap P146-1b* di brief; dikerjakan pada commit sambungan pasca-rebase |

## Catatan perbaikan selama QA

- `supabase/tests/p146_produk.test.sql`: memperbaiki kolom `hrd.jam_kerja_outlet`, mengganti outlet Tutup uji dari `07` ke `05` (sesuai check constraint `hrd.wallet_outlet`), mengganti domain email uji ke `gmail.com` (sesuai `privat.buat_profil`), memakai errcode `'P0001'` pada `throws_ok`, serta menambah skenario lepas outlet dari ekstra wajib, ubah/batal jadwal, dan `jadwal_gagal`.
- `supabase/migrations/20261227020000_p146_produk.sql`: menambah validasi keberadaan `produk_utama_id` (tidak dihapus lunak) pada `produk_paket_isi`, serta menghapus kata `Paket ` ganda pada pesan error US-9 (`Paket Paket 02` → `Paket 02`).
- `apps/web/app/outlet/_produk/{dijual-outlet,terbit-ui}.tsx` dan `produk-{utama,paket}/form.tsx`: membungkus `Sakelar` dengan `<fieldset disabled>` agar sakelar terkunci/lihat saja nonaktif secara bawaan HTML.

## Yang belum terbukti secara lokal

- Tes browser Playwright 360/1280 (terang dan gelap), axe-core, tangkapan layar `docs/modul/outlet/qa-screenshot/p146-produk/`, serta perbandingan tata letak dengan Supplier — menunggu commit sambungan mendaftarkan grup **Produk** di `workspaces.ts`.
- Dua tes Node HRD (`scripts/hrd/impor-karyawan.test.mjs` dan `scripts/hrd/uji-mundur-gaji.test.mjs`) gagal `EPERM` pada `mkdtemp` di dalam sandbox read-only (tidak terkait perubahan Produk).
- Suite pgTAP penuh seluruh 115+ berkas dan suite Playwright 3 proyek (Chromium 360, Chromium 1280, WebKit 360) belum dijalankan lokal; dijalankan di CI.
- `supabase_db_ssn-ck-jalur-4` tidak di-reset maupun dihentikan karena terdeteksi aktif dipakai skema `1b` (`outlet.bahan`, `stok_saldo`, dll.); seluruh uji SQL Produk dijalankan di dalam transaksi `BEGIN ... ROLLBACK` sehingga tidak mengubah data maupun skema jalur 4.
- Pengujian iPhone asli, login Google sungguhan, dan unggah foto ke bucket privat `outlet-produk` di Staging/Supabase Storage sungguhan.

