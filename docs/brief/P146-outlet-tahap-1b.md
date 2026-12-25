# P146 tahap 1b · Bahan Baku dan Inventori Stok outlet (cabang `codex/p146-1b`)

**Tujuan:** menyediakan master Bahan Baku Outlet serta saldo dan kartu stok terpisah per outlet di skema `outlet`, tanpa menyentuh tabel maupun stok Central Kitchen (`ck.*`). Dasar dari tahap berikutnya (Faktur Pembelian, Stok Opname, Stok Terbuang, Mutasi) dan sambungan resep di bagian Produk.

## Bacaan
Dokumen dan mockup hanya ada di laptop (jangan disalin ke repo, repo publik):
- `/Users/iebtek/Documents/claude-project/ssn-platform/docs/modul/outlet/PRD-O1-inventory.md` bagian 2.1, 2.2, 2.3, US-1, US-4, US-5 (khusus harga awal), dan 4
- Mockup yang sudah di-ACC: `/Users/iebtek/Documents/claude-project/acuan-p146/kode-prototipe/outlet/` (`_layar/bahan-baku/`, `_layar/inventori-stok/`, `_data/stok.ts`, `_bersama/pilih-outlet.tsx`)
Di repo: `apps/web/app/outlet/_bersama/data-outlet.ts`, `apps/web/app/outlet/_bersama/pilih-outlet-navbar.tsx`, `apps/web/app/gaya/workspaces.ts`, `apps/web/app/gaya/menu-ikon.ts`, `apps/web/app/central-kitchen/bahan-baku/`, `apps/web/app/central-kitchen/inventori-stok/`, `apps/web/app/central-kitchen/_bersama/`, `supabase/migrations/20261126000200_ck_tabel.sql`, `supabase/migrations/20261201001300_ck_penjualan_view.sql`, dan `supabase/migrations/20261226020000_p146_outlet.sql`.

## Diminta
1. **Skema `outlet` baru** untuk master Bahan Baku Outlet, satuan konversi, aturan berlaku per outlet, minimum stok per outlet, tautan opsional ke barang jual CK, saldo stok per outlet, dan kartu stok hanya-tambah per outlet.
2. **Menu Bahan Baku** (`/outlet/bahan-baku/`) di grup **Data Utama**, di samping Daftar Outlet.
   - Satu daftar bahan untuk semua outlet, tanpa Jenis dan tanpa Kategori.
   - Isian meliputi SKU, nama, maksimal 3 satuan beserta konversi, sumber (**Supplier luar** atau **Central Kitchen**), status aktif/nonaktif, sakelar **Monitor**, stok minimum (umum dan per outlet), jadwal opname, serta **Berlaku di outlet** (sebagian atau semua).
   - Saat **Monitor** dimatikan, stok minimum dan frekuensi opname disembunyikan dan dinonaktifkan dari status stok serta jadwal opname. Nilai lama tetap tersimpan saat Monitor dinyalakan lagi. Stok minus tetap ditandai.
   - Sumber **Central Kitchen** memilih satu barang dari popup tabel `public.ck_harga_produk` (baca saja). Satu barang CK hanya boleh dipakai satu bahan outlet, dan satuannya wajib ada di tabel Satuan bahan itu. Bahan nonaktif tetap memegang pasangan CK. Bahan yang dihapus atau diganti ke Supplier luar melepas pasangan CK.
   - Outlet hanya bisa dilepas dari sebuah bahan bila stok bahan di outlet itu 0. Daftar outlet panjang dipotong satu baris dan terbuka penuh saat diketuk.
   - Tombol **Hapus** ada di daftar dan halaman detail (khusus Owner dan Manager). Penolakan wajib menyebut penyebabnya (stok di outlet mana pun bukan 0, atau bila tabel resep/PO sudah tersedia di tahap berikutnya, masih dipakai dokumen itu).
3. **Menu Inventori Stok** (`/outlet/inventori-stok/`) di grup **Stok**, memakai komponen tampilan CK bersama bila sesuai.
   - Mengikuti pilihan outlet navbar (Semua Outlet atau satu outlet). Pada Semua Outlet, tampil kolom Outlet. Crew hanya melihat outletnya sendiri dan bahan yang berlaku di outlet itu.
   - Kolom tanpa Jenis dan Kategori. Nama Barang, (Outlet saat Semua Outlet), Satuan, Min, Awal, **Masuk** (Faktur, Terima Mutasi), **Keluar** (Terbuang, Kirim Mutasi), **Selisih Opname** (Selisih Hitung, Telat Input), Akhir, Status (paling kanan sebelum Aksi), dan Aksi.
   - Rumus `Akhir = Awal + Masuk − Keluar + Selisih Opname`. Kelompok bisa dibuka dan ditutup lewat tombol menu **Kolom**.
   - Kartu ringkasan di atas memuat jumlah barang aktif dan batang Normal / Di bawah minimum / Minus.
   - Aksi membuka halaman Detail Stok berisi tabel pergerakan kartu stok (hanya baca, nomor dokumen dapat dibuka bila halaman tujuannya sudah ada) dan kartu **Riwayat Harga Beli** (Tanggal, Harga faktur, Modal sesudah, Dokumen, Status).
4. **Menu bersama yang belum dibuat** (Supplier, Stok Opname, Stok Terbuang, Purchase Order, Faktur Pembelian, Kirim Mutasi, Terima Mutasi, dan grup Produk) tetap disembunyikan selama cabangnya belum digabung.

## Koordinasi paralel (dengan `P146-produk`)
- **Rentang nomor migrasi milik 1b:** `20261227010000` sampai `20261227019999` (setelah `20261226020200`). Gunakan `create schema if not exists outlet;`.
- **Berkas bersama yang dipegang 1b:**
  - `apps/web/app/gaya/workspaces.ts` (tambah `Bahan Baku` di `Data Utama` dan grup `Stok` berisi `Inventori Stok`, atur peran di `areaPeran`)
  - `apps/web/app/gaya/workspaces.test.mjs`
  - `apps/web/app/gaya/menu-ikon.ts`
  - `tests/p137-menu-samping.spec.ts`
- `apps/web/app/_kerangka/workspace-shell.tsx` sudah menampilkan pilihan outlet navbar pada semua menu outlet selain Daftar Outlet, Supplier, dan Monitoring Inventory, jadi **tidak perlu diubah**.
- `apps/web/app/outlet/_bersama/data-outlet.ts` dan `pilih-outlet-navbar.tsx` **hanya dibaca**; fungsi RPC baru ditaruh di `apps/web/app/outlet/_bersama/data-bahan.ts` atau di folder fitur masing-masing.
- **Urutan gabung:** `P146-1b` digabung ke `main` lebih dulu agar skema inti bahan dan saldo sudah tersedia saat `P146-produk` di-rebase untuk sambungan resep dan menu grup Produk.

### Kontrak tabel lintas pekerjaan (dipakai `P146-produk`)
Kunci berikut perlu dipertahankan tetap sejak migrasi pertama agar cabang Produk bisa merujuk tanpa bongkar ulang:
- `outlet.bahan(id uuid primary key, sku text, nama text, status text, monitor boolean, min_stok numeric, frekuensi_opname jsonb, tautan_ck_jenis ck.jenis_item, tautan_ck_item_id uuid, dihapus_pada timestamptz)`
- `outlet.bahan_satuan(id uuid primary key, bahan_id uuid, urutan smallint, satuan text, konversi_ke_dasar numeric, sku text, status text)`
- `outlet.bahan_outlet(bahan_id uuid, outlet_id text, berlaku boolean, min_stok numeric, harga_modal_awal numeric, primary key (bahan_id, outlet_id))`
- `outlet.stok_saldo(outlet_id text, bahan_id uuid, saldo numeric, harga_modal numeric, status_stok text, terakhir_opname date, primary key (outlet_id, bahan_id))`
- `outlet.kartu_stok` (hanya-tambah dengan trigger penolak `update`, `delete`, `truncate`, kolom minimal `urutan_simpan`, `outlet_id`, `bahan_id`, `tanggal`, `jenis_mutasi`, `kolom_daftar`, `perubahan`, `stok_setelah`, `jenis_dokumen`, `dokumen_id`, `catatan`, `dibuat_oleh`, `dibuat_pada`).

## Hak akses (diperiksa di menu, tautan langsung, tombol, dan fungsi server)
| Aksi | Boleh | Ditolak |
|---|---|---|
| Lihat Inventori Stok dan Detail Stok (semua outlet) | Purchasing, Manager, Owner, Finance (lihat saja) | HRD, Logistik, Inventory CK, Freelance |
| Lihat Inventori Stok dan Detail Stok (terkunci ke outletnya) | Crew aktif (Staff, Kasir, Wakil SPV, SPV) | Crew resign, Freelance, akses ke outlet lain |
| Lihat Bahan Baku dan popup pilih barang CK | Purchasing, Manager, Owner, Finance (lihat saja) | Crew, HRD, Logistik, Inventory CK, Freelance |
| Tambah dan ubah Bahan Baku (termasuk tautan CK dan berlaku per outlet) | Purchasing, Manager, Owner | Crew, Finance, HRD, Logistik, Inventory CK, Freelance |
| Hapus Bahan Baku | Manager, Owner | Purchasing, Crew, Finance, HRD, Logistik, Inventory CK, Freelance |

## Aturan database
- Migrasi baru bernomor di rentang `20261227010000`–`20261227019999`.
- **Skema `ck.*` sama sekali tidak disentuh** (baca saja lewat `public.ck_harga_produk` untuk popup tautan CK). Data `hrd.outlet`, jam kerja, titik lokasi, dan `hrd.wallet_outlet` tidak diubah.
- Semua tabel di skema `outlet` mengaktifkan RLS dan `revoke all` dari `public, anon, authenticated`. Akses baca dan tulis hanya lewat fungsi `security definer` dengan `set search_path = ''` yang memvalidasi peran serta batas outlet Crew.
- Penulisan perubahan bahan dan pasangan CK memakai `pg_advisory_xact_lock` atau constraint `unique` parsial (`dihapus_pada is null`) agar satu barang CK tidak mungkin tertaut ke dua bahan outlet secara bersamaan.
- Hapus bahan bersifat hapus lunak (`dihapus_pada`) dan memeriksa apakah stok di semua outlet bernilai 0. Jika tabel `outlet.resep_baris` atau `outlet.purchase_order_baris` kelak sudah ada, cek rujukan aktif di dalamnya (bisa disiapkan lewat pengecekan `to_regclass` atau di PR sambungan setelah `P146-produk` masuk).
- Label status stok: **`Di bawah Min`**, sama seperti CK (keputusan Owner 26 Des).
- Jangan menampilkan atau mengirim data outlet `00` dan `HO` pada pilihan berlaku outlet maupun daftar Inventori Stok.
- Harga modal dihitung per outlet. Saat 1b berdiri sendiri tanpa Faktur Pembelian, kartu Riwayat Harga Beli boleh kosong (menampilkan kondisi kosong yang jelas) dan isian **harga modal awal** per bahan per outlet masuk di tahap ini sesuai mockup (keputusan Owner 26 Des) dan menjadi nilai `harga_modal` awal.
- Pada Semua Outlet, satu baris per pasangan barang dan outlet. Mengubah nama atau menghapus satuan yang tertaut ke barang CK ditolak server.

## Skenario wajib (pgTAP dan browser)
- **Lulus:**
  - Purchasing menambah bahan baru dengan 2 satuan konversi dan memilih berlaku hanya di outlet `02` dan `03`; bahan tampil di Inventori Stok `02` dan `03`, hilang dari `01`.
  - Purchasing menautkan bahan ke satu barang CK yang satuannya cocok; bahan kedua tidak dapat memilih barang CK yang sama.
  - Mematikan Monitor menyembunyikan stok minimum dan jadwal opname, lalu menyalakannya lagi mengembalikan angka lama.
  - Manager menghapus bahan yang seluruh stok outletnya 0; pasangan CK terlepas dan bisa dipilih bahan lain.
  - Crew outlet `02` membuka Inventori Stok dan hanya menerima data outlet `02`, serta hanya bahan yang berlaku di `02`.
  - Finance membuka Bahan Baku dan Inventori Stok dalam mode lihat saja tanpa tombol tambah, ubah, atau hapus.
- **Gagal yang harus ditolak:**
  - Crew, HRD, Logistik, Inventory CK, atau Freelance memanggil fungsi baca/tulis Bahan Baku.
  - Crew outlet `02` meminta Inventori Stok atau Detail Stok milik outlet `01` lewat parameter RPC maupun tautan langsung.
  - Finance memanggil fungsi tambah/ubah Bahan Baku; Purchasing memanggil fungsi hapus Bahan Baku.
  - Menautkan barang CK yang sudah dipakai bahan lain (termasuk bahan nonaktif) atau yang satuannya belum ada di tabel Satuan bahan.
  - Melepas outlet dari bahan atau menghapus bahan saat saldo stok di outlet tersebut bukan 0.
  - `update`, `delete`, atau `truncate` langsung pada `outlet.kartu_stok`.
- **Regresi:**
  - `supabase/tests/p146_outlet.test.sql` serta seluruh tes pgTAP dan Playwright CK, absen, CheckPoint, dan jadwal tetap lulus.
  - Angka saldo dan baris kartu stok di skema `ck.*` tidak berubah.

## Tidak termasuk
Supplier Outlet, Purchase Order, Faktur Pembelian, Stok Opname, Stok Terbuang, Kirim dan Terima Mutasi, Monitoring Inventory, seluruh grup Produk, POS, pembayaran, migrasi stok Majoo, dan data asli (semua tes memakai data buatan).

## Cara uji Owner
Di Staging: pindah pilihan outlet di navbar antara Semua Outlet dan satu outlet lalu buka Inventori Stok. Tambah satu bahan coba untuk outlet `02` saja, tautkan ke barang CK, matikan lalu nyalakan Monitor, periksa di akun Crew `02` dan Crew `01`, lalu hapus bahan coba tersebut. Uji di laptop dan HP, mode terang dan gelap.

## Bukti
pgTAP untuk tabel, hak akses, trigger kartu stok, dan penolakan lintas outlet. Tes browser 360 dan 1280 (terang dan gelap, data buatan). Typecheck, lint, dan build hijau. Tangkapan layar serta catatan `DEV-P146-1b` dan `QA-P146-1b` di `docs/modul/outlet/` (seperti tahap 1a, hanya data buatan). Satu commit per butir, push sekali.

