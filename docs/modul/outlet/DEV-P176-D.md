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

## Revisi tinjauan kedua · 28 Des 2026

- Perbaikan penghalang 1–4 masuk pada commit `9f03ff4e`, `0b542177`, dan `07705e4e`. Payload mengirim null untuk UUID opsional, form edit memakai PO/supplier/satuan dari detail, angka dinormalisasi dua arah, alasan Cek Harga wajib, dan modal menghitung Stok Awal/Selisih Hitung yang masih bernilai.
- Kartu PO belum difakturkan, tautan buat/lanjut, pemilih barang dengan cari nama/SKU, pilih satuan, hapus baris, anti klik ganda, galat unggah, dan OCR nota supplier luar masuk pada `42838631` serta `9f03ff4e`.
- Aksi Crew tanpa Void/Cek Harga dan Finance tanpa Cek Harga masuk `c680fb10`. RPC PO belum difakturkan tersedia dari migrasi P176-D.
- pgTAP ditambah untuk Cek Harga tanpa alasan, modal stok awal campuran, serta PO parsial dan lengkap pada `58575d62`.

## Perbaikan lanjutan dan verifikasi lokal · 28 Des 2026

- `41cdef32` — Memberi izin `EXECUTE` `public.outlet_po_belum_difaktur(jsonb)` ke `authenticated`, menangani `id`/`qty`/`harga_satuan` kosong di `outlet_simpan_faktur`, serta menyamakan urutan `hitung_modal_faktur` dengan `outlet.urutan_posisi_stok`.
- `805debb6` — Memperbaiki pembagian bilangan bulat pada tes modal campuran dan menambah cakupan pgTAP untuk izin `outlet_po_belum_difaktur`, UUID/angka kosong Draf CK, idempotensi `permintaan`, tolak `revisi` usang, tolak PO Draf, tolak terima melebihi sisa PO, serta unit tanpa harga keluar dari modal sampai Cek Harga.
- `25da0ccc` — Mengirim angka format Indonesia mentah ke `invoiceSubtotal` dan menambah paginasi `daftarFaktur` agar daftar tidak berhenti di 100 baris.
- `4d757b07` — Menyambungkan callback `Cetak` dan `Cek harga` di `BilahAksi`, menambah penjaga `sibuk`, memvalidasi angka Cek Harga lewat `parseNonNegativeNumber`, serta mengganti `<table>`/`<textarea>` mentah ke `Table*` dan `Textarea` bersama.
- `6048cac0` — Memuat baris PO saat dropdown PO diubah, menjaga UUID `permintaan` tetap sama untuk percobaan ulang muatan identik, mengirim `null` untuk angka kosong, menampilkan `opsi.galat`, membatasi jumlah foto dengan pesan jelas, dan memakai `Table*` bersama di formulir desktop.
- `87d961e8` — Memasang `KartuPOBelumDifaktur` di daftar Faktur Pembelian, memakai `daftarFaktur`, menampilkan galat muat kartu PO, dan memformat tanggal kartu PO dengan `formatTanggal`.
- `24df428a` — Memperbaiki pemanggilan `db().rpc` yang terlepas dari konteks `this` di `faktur-pembelian/data.ts` dan `purchase-order/data.ts` (sebelumnya gagal saat runtime dengan `Cannot read properties of undefined (reading 'rest')`).
- `Sisa untuk PM`: `pnpm` tidak ada di `PATH` mesin ini sehingga verifikasi memakai biner lokal (`tsc`, `eslint`, `node --test`, `next build`, `serve`, `playwright`); `tests/local-auth.mjs` belum mengizinkan peran `crew` untuk E2E browser; skrip `scripts/lokal/jalur.mjs` masih memanggil `pnpm` pada `preview`/`serve-test`/`build`/`test`.
