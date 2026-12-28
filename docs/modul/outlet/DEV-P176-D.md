# DEV P176-D · Faktur Pembelian Outlet

## Keputusan Owner 28 Des 2026

- Isian barang di HP memakai kartu per barang. Daftar dan detail baca saja memakai tabel geser.
- Status Final bernama **Diterima** dan cetak hanya tersedia selama status itu berlaku.
- Pembaca foto nota yang sama dipakai untuk CK dan Outlet. Regresi CK memakai hasil baca sintetis. Integrasi menggunakan layanan dan konfigurasi yang sudah tersedia.
- Stok fisik menerima kuantitas tanpa harga saat Final. Kuantitas tersebut tidak ikut membobot harga modal sebelum Cek Harga menetapkan nilainya.
- Draf lama boleh difinalkan setelah outlet Tutup. Dokumen baru di outlet Tutup ditolak.

## Perubahan

- Migrasi Faktur Outlet membuat tabel privat, RPC daftar/detail/simpan/hapus/Void/Cek Harga, sisa PO per ID baris, sinkron status PO, penahan Void PO, stok atomik, dan pembobotan modal yang mengabaikan baris tanpa harga sampai harga ditetapkan.
- Layar baru memakai `TabelCK`, `BilahAksi`, `InputAngka`, `KartuCatatan`, tabel geser pada daftar/detail laptop, dan kartu barang pada formulir HP. Contoh tata letak yang ditiru adalah Purchase Order Outlet dan Stok Opname Outlet.
- Menu Outlet dan Crew mendapat Faktur Pembelian. Finance hanya baca dan cetak. Crew tidak mendapat Void atau Cek Harga.
- Pembaca nota yang sudah dipakai CK memakai jalur Outlet dengan bucket dan RPC privat terpisah. Mode tes memakai hasil sintetis `NOTA_AI_MODE=contoh`.

## Tes

- `supabase/tests/p176d_faktur_outlet.test.sql` lulus 15 pemeriksaan.
- `node --test supabase/functions/nota-baca/baca-claude.test.mjs` lulus 11 tes regresi CK.
- `node apps/web/app/gaya/workspaces.test.mjs` lulus 41 tes akses menu.
- `pnpm --filter @ssn/web typecheck`, `pnpm lint`, dan `pnpm --filter @ssn/web build` lulus.
- Tes Playwright P176-D dibuat, tetapi gagal karena sesi QA diarahkan ke `/masuk/` pada jalur lokal. Tangkapan layar belum dibuat.

## Sisa untuk PM

- Perlu menjalankan ulang Playwright setelah memperbaiki sesi QA lokal agar daftar dan formulir HP terbukti melalui browser.
- Belum ada integrasi kartu PO belum difakturkan di `apps/web/app/outlet/purchase-order/**` dan belum ada uji penerimaan parsial/penuh dari PO melalui layar browser.
