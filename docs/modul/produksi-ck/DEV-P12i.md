# DEV P12i · Panduan uji tim CK

Revisi memakai tampilan `main` pada `8fbfdd0` untuk latihan 3 Desember. Panduan membagi satu rangkaian kerja antarpengguna agar nomor dan saldo terkait mudah dibandingkan. Owner menentukan tanggal, akun, dan tujuan berbagi uji. Bukti diambil dari Chromium 360 px tema terang pada Supabase lokal jalur 3 dengan nama fiktif [Uji]. Foto dan dokumen latihan dibuat di lokal.

## Sumber hak peran

| Hak yang ditulis | Sumber |
| --- | --- |
| CK bisa dibuka oleh Owner, Manager, Inventory. PPIC adalah tugas perencanaan yang dijalankan dengan akun Inventory pada aplikasi saat ini. | [PRD keputusan 160](PRD.md#9-keputusan-owner), [daftar peran](../../../packages/domain/src/peran.ts), [pemeriksaan akses CK](../../../supabase/migrations/20261126000300_ck_akses.sql), [tes akses menu dan server](../../../tests/akses-peran-ck.spec.ts) |
| Owner dan Manager bisa menghapus data induk yang belum dipakai serta mengaktifkan versi resep. Inventory dapat menyimpan draf versi pada acuan yang sudah ada dan mengisi Rencana/Log. | [Tes alur per peran](../../../tests/p11l-alur-satu-hari.spec.ts), [Acuan Produksi](../../../apps/web/app/central-kitchen/acuan-produksi/page.tsx), [Acuan Packing](../../../apps/web/app/central-kitchen/acuan-packing/page.tsx), [menu Pembeli](../../../apps/web/app/central-kitchen/data-pembeli/page.tsx) |
| Owner mengelola Pengguna, Import data awal, Import resep, dan Harga Jual master. Owner/Manager bisa mengubah harga per baris Nota. Inventory melihat harga dan dapat memfinalkan Nota mengikuti Harga Produk. | [PRD keputusan 199](PRD.md#9-keputusan-owner), [Bahan Baku](../../../apps/web/app/central-kitchen/bahan-baku/page.tsx), [Harga Produk](../../../apps/web/app/central-kitchen/harga-produk/page.tsx), [aturan simpan Penjualan](../../../supabase/migrations/20261201001200_ck_penjualan_rpc.sql), [tes Penjualan](../../../tests/p11e-penjualan.spec.ts) |
| Void stok dan pembelian berlaku untuk peran CK sesuai status dokumen dan validasi saldo. Terbuang otomatis dari produksi dikoreksi dari Log. | [Tes akses CK](../../../tests/akses-peran-ck.spec.ts), [isian Stok Opname/Terbuang](../../../apps/web/app/central-kitchen/stok-opname/isian-stok.tsx), [aturan Terbuang otomatis](../../../supabase/migrations/20261202000100_ck_batch_layak.sql) |

## Temuan untuk PM

- Brief meminta PPIC dicantumkan. Undangan/Pengguna belum menyediakan peran PPIC dan keputusan 160 memberi pekerjaan Rencana/Log kepada Inventory. Panduan mencantumkan PPIC sebagai tugas perencanaan dengan akun Inventory. Verifikasi login Google pada HP asli tetap menjadi bagian uji tim.
- Keputusan 160 menyebut HPP/margin hanya untuk Owner/Manager. Tes P11l di `main` secara eksplisit mengharapkan **Modal** kemasan tampil juga untuk Inventory di Harga Produk. Panduan meminta Inventory memeriksa hak ubah Harga Jual sesuai keputusan 199. PM perlu menyelaraskan arti tampilan Modal tersebut dengan cakupan pembatasan HPP di keputusan 160.
- Tautan Staging memakai alamat tetap Worker `stag` yang tercatat di [STATUS](../../STATUS.md). Menu berbagi WhatsApp, login Google, printer fisik dan pelaksanaan oleh tim di Staging belum diuji dari worktree ini.

## Verifikasi lokal

- Pengambilan bukti Chromium 360 menghasilkan 13 gambar 360 × 900. Semua gambar ditinjau dan ditautkan dari panduan.
- Skenario lokal memakai tindakan aplikasi dan panggilan simpan yang sama untuk menyiapkan dokumen. Sesudah dua Faktur, saldo 50.000 g tepung dan 10 pcs botol kosong. Sesudah masak dan packing, saldo fisik 100 g Belum dikemas dan 8 botol jual. Nota 3 botol bernilai Rp6.000. Setelah Terbuang manual dan Opname, saldo tepung 48.900 g, botol kosong 1 pcs, produk 100 g Belum dikemas dan 5 botol. Inventori menampilkan total 600 g setara.
- Pemeriksaan berfokus pada panduan dan alur angka lokal. Klik demi klik lintas akun Google, pengiriman WhatsApp sungguhan, serta cetak fisik menunggu uji tim.
