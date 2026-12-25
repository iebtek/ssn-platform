# DEV P146 tahap 1b · Bahan Baku dan Inventori Stok Outlet

Cabang `codex/p146-1b`. Implementasi master Bahan Baku Outlet, saldo stok per outlet, kartu stok hanya-tambah per outlet, dan layar Inventori Stok Outlet di skema `outlet`.

## Perubahan

1. **Skema database dan pgTAP** (`supabase/migrations/20261227010000_p146_1b_outlet_bahan_stok.sql`, `supabase/tests/p146_1b_bahan_stok.test.sql`)
   - Menambah skema `outlet` dengan tabel `outlet.bahan`, `outlet.bahan_satuan`, `outlet.bahan_outlet`, `outlet.stok_saldo`, dan `outlet.kartu_stok` sesuai kontrak lintas pekerjaan untuk `P146-produk`.
   - Mengaktifkan RLS dan menjalankan `revoke all` dari `public, anon, authenticated` pada seluruh tabel dan sequence di skema `outlet`.
   - Memasang trigger `jaga_kartu` pada `outlet.kartu_stok` yang menolak `update`, `delete`, dan `truncate` dengan galat `KARTU_HANYA_TAMBAH`.
   - Menjaga keunikan pasangan barang jual CK dengan `pg_advisory_xact_lock` serta indeks unik parsial `outlet_bahan_tautan_ck_unik` (`dihapus_pada is null`). Bahan nonaktif tetap memegang tautan CK, sedangkan hapus lunak atau penggantian ke Supplier luar melepas tautannya.
   - Menambah RPC `security definer` dengan `set search_path = ''` yaitu `public.outlet_pilihan_ck()`, `public.outlet_daftar_bahan()`, `public.outlet_simpan_bahan(jsonb)`, `public.outlet_hapus_bahan(jsonb)`, `public.outlet_rekap_stok(jsonb)`, dan `public.outlet_detail_stok(jsonb)`.
   - Memvalidasi peran di server dan mengunci akses Crew aktif ke outletnya sendiri. Outlet `00` dan `HO` selalu ditolak dan disembunyikan.
   - Mempertahankan `min_stok` umum, `min_stok` per outlet, dan `frekuensi_opname` lama saat sakelar `Monitor` dimatikan. Status stok memakai label `Di bawah Min` seperti CK, dan stok negatif tetap berstatus `Minus`.
   - Menyimpan `harga_modal_awal` per bahan per outlet sebagai `harga_modal` awal selama belum ada baris Faktur di `outlet.kartu_stok`.
   - Skema `ck.*` hanya dibaca lewat `public.ck_harga_produk`. Tabel dan data `hrd.outlet`, jam kerja, titik lokasi, serta `hrd.wallet_outlet` tetap utuh.

2. **Menu dan pembantu bersama** (`apps/web/app/gaya/workspaces.ts`, `apps/web/app/gaya/workspaces.test.mjs`, `apps/web/app/outlet/_bersama/data-bahan.ts`, `apps/web/app/outlet/_bersama/sel-outlet.tsx`)
   - Menambah `Bahan Baku` pada grup `Data Utama` (Owner, Manager, Purchasing, Finance) dan grup `Stok` berisi `Inventori Stok` (Owner, Manager, Purchasing, Finance, Crew).
   - `apps/web/app/gaya/menu-ikon.ts` sudah memetakan `Bahan Baku` ke `Beef` dan `Inventori Stok` ke `Boxes` sehingga tidak perlu diubah.
   - `apps/web/app/_kerangka/workspace-shell.tsx`, `data-outlet.ts`, dan `pilih-outlet-navbar.tsx` tetap apa adanya.
   - `SelOutlet` menampilkan daftar outlet satu baris ringkas dan membuka daftar penuh lewat popover saat diketuk.

3. **Menu Bahan Baku** (`apps/web/app/outlet/bahan-baku/page.tsx`, `form.tsx`, `pilih-barang-ck.tsx`, `jadwal.tsx`)
   - Satu daftar untuk semua outlet tanpa Jenis dan tanpa Kategori, mengikuti `TabelCK`.
   - Formulir mencakup nama (batas 30 karakter memakai pembantu CK), SKU, status aktif atau nonaktif, maksimal 3 satuan beserta konversi, sakelar `Monitor`, stok minimum umum dan per outlet, frekuensi opname lewat `DialogJadwalOpname`, daftar berlaku per outlet, harga modal awal per outlet, dan pilihan sumber `Supplier luar` atau `Central Kitchen`.
   - Popup `PilihBarangCk` membaca `public.ck_harga_produk`, menonaktifkan barang yang sudah dipakai bahan lain (termasuk bahan nonaktif) maupun barang yang satuannya belum ada di tabel Satuan bahan.
   - Satuan yang sedang tertaut ke barang CK terkunci agar tidak diubah namanya atau dihapus di UI maupun server.
   - Tombol `Hapus` tersedia di daftar dan halaman detail khusus Owner dan Manager. Finance berjalan dalam mode lihat saja.
   - Seluruh isian angka memakai pembungkus `Angka` dari Central Kitchen yang meneruskan ke `InputAngka`.

4. **Menu Inventori Stok** (`apps/web/app/outlet/inventori-stok/page.tsx`, `kolom.tsx`)
   - Mengikuti pilihan outlet di navbar dan menyaring nilai lama `localStorage` terhadap daftar outlet aktif dari `outlet_pilihan`. Crew terkunci ke outletnya sendiri.
   - Menampilkan kolom tanpa Jenis dan Kategori, yaitu Nama Barang, Outlet (saat Semua Outlet), Satuan, Min, Awal, kelompok Masuk (Faktur, Terima Mutasi), Keluar (Terbuang, Kirim Mutasi), Selisih Opname (Selisih Hitung, Telat Input), Akhir, Status (`Di bawah Min`), dan Aksi.
   - Kelompok kolom dapat dibuka dan ditutup lewat tombol menu `Kolom` maupun klik judul grup.
   - Kartu ringkasan atas menampilkan jumlah barang dan batang status Normal, Di bawah Min, dan Minus memakai `KartuRingkasHariIni`.
   - Halaman Detail Stok memuat saldo terhadap minimum, harga modal rata-rata per satuan, tabel Pergerakan Stok hanya baca, dan kartu Riwayat Harga Beli (kondisi kosong selama Faktur Pembelian belum hadir).

5. **Tes browser** (`tests/p146-1b-bahan-stok.spec.ts`, `tests/p137-menu-samping.spec.ts`)
   - Memperbarui ekspektasi menu samping semua peran pada `tests/p137-menu-samping.spec.ts`.
   - Menambah tes alur dan hak akses Purchasing, Manager (tolak hapus stok bukan 0 dan hapus stok 0 dari detail), Owner, Finance (lihat saja gelap), dan Crew (terkunci outlet 02, ditolak lintas outlet dan Bahan Baku) pada lebar 360 dan 1280.

## Pola yang diikuti

- `apps/web/app/outlet/bahan-baku/` meniru pola `apps/web/app/central-kitchen/bahan-baku/`, `apps/web/app/outlet/daftar-outlet/page.tsx`, dan mockup ACC `acuan-p146/kode-prototipe/outlet/_layar/bahan-baku/`.
- `apps/web/app/outlet/inventori-stok/` memakai ulang `Kembali`, `StokSekarang`, `Tabel`, `angka`, `tanggalTabel`, dan layout dari `apps/web/app/central-kitchen/inventori-stok/tampilan.tsx`, serta `KartuRingkasHariIni` dari `apps/web/app/central-kitchen/_bersama/kartu-ringkas-hari-ini.tsx`.
- `rpcBahan` meniru pola `rpcOutlet` pada `apps/web/app/outlet/_bersama/data-outlet.ts`.

## Batas dan catatan untuk PM

- Pengecekan rujukan ke tabel `outlet.resep_baris` dan `outlet.purchase_order_baris` pada `public.outlet_hapus_bahan` sengaja ditunda ke sambungan setelah cabang `P146-produk` dan Purchase Order digabung.
- Kartu Riwayat Harga Beli pada Detail Stok selalu mengembalikan array kosong (`[]`) pada tahap 1b sampai modul Faktur Pembelian Outlet tersedia.
- Tautan nomor dokumen pada Pergerakan Stok belum membuka halaman tujuan karena menu Faktur Pembelian, Stok Opname, Stok Terbuang, Kirim Mutasi, dan Terima Mutasi belum dibuat.
- `data-outlet.ts` dan `pilih-outlet-navbar.tsx` tidak diubah.
