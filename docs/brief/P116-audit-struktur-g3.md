# P116 · Audit struktur G3

**Tujuan:** mengaudit struktur dan bukti cakupan G3 pada SSN Platform untuk CheckPoint, Purchase Order/Faktur, Log Produksi, Harga/Penjualan, Wallet, serta batas paket dan dependensi. Audit menghasilkan peta hubungan kontrak bisnis, kode aplikasi, fungsi/RPC, migrasi, tes, dan pemanggil CI sehingga area yang sudah terbukti dapat dibedakan dari area yang baru berupa hipotesis audit. Audit ini baca-saja dan tidak mengubah perilaku aplikasi.

## Yang dibuat

1. Matriks per area G3 yang memetakan kontrak atau aturan yang terlihat di sumber, jalur data dari layar/pemanggil ke fungsi/RPC dan database, tes SQL/Domain/Node/Playwright, serta pemanggil CI aktual.
2. Peta CheckPoint: antrean lokal, pengiriman/pengambilan bukti, lokasi dan waktu, status diterima/ditolak, laporan, akses peran, dan relasi rute.
3. Peta Purchase Order/Faktur: status dokumen, ketersediaan PO untuk difaktur, penerimaan, faktur luar PO, cek harga, pembayaran, void/draf, dan aturan aksi per peran.
4. Peta Log Produksi yang melanjutkan bukti P115 untuk dua patokan opname: rencana, resep, bahan, hasil, Telat Input, Void, saldo, dan hubungan ke Penjualan.
5. Peta Harga/Penjualan: harga modal, harga produk, penjualan ke outlet, nota/surat jalan, mutasi stok, dan riwayat harga yang benar-benar dipanggil kode atau tes.
6. Peta Wallet: pembayaran, retry, penandaan manual, pembatalan, penghapusan, status sambungan, pengaturan, riwayat, dan kemungkinan konflik transaksi.
7. Matriks batas paket dan dependensi yang memisahkan `@ssn/domain`, `@ssn/db`, `@ssn/web`, Supabase functions, migrasi, tes, Turbo, dan langkah CI. Setiap sel menyebut bukti pemanggil aktual atau status belum terbukti.
8. Daftar skenario gagal/penolakan per area: akses ditolak, data tidak lengkap, status tidak cocok, retry/respons terputus, konflik bersamaan, dokumen tidak tersedia untuk difaktur, lokasi/waktu CheckPoint tidak sah, serta saldo/stok tidak konsisten.
9. Laporan audit yang memisahkan fakta terverifikasi, hipotesis, celah bukti, dan kandidat regresi lanjutan. Celah tes tidak disebut sebagai fitur hilang tanpa bukti perilaku yang salah.

## Tidak termasuk

- Perubahan kode aplikasi, kode tes, migrasi, skema, konfigurasi, lockfile, dependensi, UI, aturan bisnis, hak akses, akun, kunci, data asli, Staging, atau Production.
- Aksi yang menulis data ke aplikasi, database bersama, Staging, atau Production.
- Refaktor G3, perbaikan bug, penambahan regresi, perubahan arsitektur, atau perubahan batas paket.
- Menganggap ukuran berkas, duplikasi, jumlah modul, atau selisih cakupan sebagai bug tanpa dampak perilaku terverifikasi.
- Menyimpulkan fitur hilang hanya karena belum ditemukan tes. Labeli sebagai hipotesis/celah bukti sampai kontrak dan jalur aktual membuktikannya.
- Uji manual Owner pada aplikasi. Owner hanya membaca laporan audit P116.

## Keputusan Owner yang dipakai

- Owner mengizinkan draf brief dan pelaksanaan audit baca-saja G3 P116.
- Cakupan hanya CheckPoint, Purchase Order/Faktur, Log Produksi, Harga/Penjualan, Wallet, dan batas paket/dependensi.
- Audit memakai sumber kode aktual `origin/main` pada SHA `92dc4a2b46bf121825ba7036876a385a86f3949b`.
- Tidak boleh ada perubahan aplikasi, UI, data, akses, Production, atau settings.
- Setiap klaim wajib memiliki rujukan `file:baris`, simbol, pemanggil tes, atau sumber workflow.
- Cara uji Owner adalah membaca laporan, bukan menguji aplikasi.

## Dependensi

- P113 G2 sudah selesai pada riwayat sebelum SHA audit. Inventaris P113 menjadi acuan untuk membedakan pemanggil Domain/Vitest, Node, SQL, Playwright, dan CI.
- P115 sudah tergabung pada SHA audit. DEV/QA P115 menjadi bukti dasar untuk dua patokan opname, satu Log, Telat Input, Void, saldo, rollback, dan CI/Staging; audit tetap memeriksa ulang sumber aktual.
- Panduan lingkup yang dipakai: `docs/orchestrator/malam.md`, `docs/orchestrator/brief.md`, dan `docs/orchestrator/review.md` pada lingkungan Orchestrator.
- Batas paket awal: `package.json`, `apps/web/package.json`, `packages/domain/package.json`, `packages/db/package.json`, `turbo.json`, dan `.github/workflows/ci.yml`.
- Kandidat tes/perbaikan hanya dicatat sebagai usulan. Pelaksanaan perubahan memerlukan brief dan Lock terpisah.

## Cara uji Owner (baca laporan, bukan uji aplikasi)

Owner membaca laporan P116 dan memeriksa bahwa:

1. Setiap klaim memiliki sumber `file:baris`, simbol, atau pemanggil tes.
2. Matriks membedakan fakta terverifikasi, hipotesis, celah bukti, dan kandidat lanjutan.
3. Skenario gagal/penolakan memiliki kondisi, hasil harapan, dan sumber kontrak.
4. Tidak ada pernyataan bahwa celah tes adalah bug/fitur hilang tanpa bukti dampak.
5. Laporan mencatat SHA, perintah baca-saja, batas lingkungan, kegagalan pemeriksaan bila ada, dan tidak adanya perubahan aplikasi, tes, migrasi, data, UI, akses, dependensi, settings, Staging, atau Production.

Tidak ada login, kode verifikasi, kunci, akun baru, atau pengujian HP yang diperlukan.

## Bukti dan file awal

Sumber kode dan tes awal yang sudah diverifikasi ada di `origin/main` SHA audit:

- CheckPoint: `apps/web/app/head-office/checkpoint/rpc.ts:3-15`, `antrean.ts:1-54`, `page.tsx`, `apps/web/app/head-office/laporan-checkpoint/page.tsx`; SQL `supabase/tests/p38_checkpoint.test.sql`, `p38_laporan_checkpoint.test.sql`, `p38_pengambilan_faktur.test.sql`; Playwright `tests/p38-checkpoint.spec.ts`.
- Purchase Order/Faktur: `apps/web/app/central-kitchen/purchase-order/data.ts:13-280`, `faktur-pembelian/data-nota.ts:5-63`, halaman terkait; SQL `supabase/tests/p13e_po_belum_difaktur.test.sql`, `p98_po_tetap_tersedia.test.sql`; Playwright `tests/faktur.spec.ts`, `tests/p13e-po-belum-difaktur.spec.ts`.
- Log Produksi: `apps/web/app/central-kitchen/log-produksi/data.ts:5-136`, halaman terkait, `packages/domain/src/produksi/log.test.mjs`, `supabase/tests/p9l_produksi.test.sql`, dan `tests/p11d-produksi-db.spec.ts`.
- Harga/Penjualan: `apps/web/app/central-kitchen/penjualan-ke-outlet/data.ts:6-105`, `harga-produk/page.tsx`, `packages/domain/src/penjualan.test.mjs`, `supabase/tests/p4_harga_modal.test.sql`, `p11b_penjualan.test.sql`, `p14b_nota_cek_harga.test.sql`, serta `tests/p11e-penjualan.spec.ts`, `tests/p8h4-harga-produk.spec.ts`.
- Wallet: `apps/web/app/_finance/dialog-tindakan-wallet.tsx:13-54`, `status-wallet.tsx`, `pengaturan-wallet.tsx`, `supabase/functions/wallet-kirim/kirim.ts`, `pembayaran.ts`, SQL `p14c2_wallet.test.sql`, `p14c3_wallet_kirim.test.sql`, `p37_wallet.test.sql`, `p44_wallet_pemulihan.test.sql`, serta `tests/p102-wallet-menu.spec.ts`, `p103-coba-lagi.spec.ts`, `fixture-wallet-edge.ts`.
- Pemanggil dan batas CI: `package.json:4-16`, manifest workspace, `turbo.json`, dan `.github/workflows/ci.yml:84-216`.

## Skenario gagal/penolakan yang wajib dipetakan

- CheckPoint dengan lokasi, waktu, rute, bukti, atau peran yang tidak memenuhi kontrak; antrean gagal mengirim; respons terputus; atau pengiriman diulang.
- PO tidak tersedia untuk difaktur, dokumen final/void, penerimaan tidak cocok, faktur luar PO tidak lengkap, atau aksi peran ditolak.
- Pembacaan nota/cek harga gagal, berhenti, diulang, atau memiliki selisih harga; bedakan kegagalan layanan dari bug.
- Log memakai patokan opname berbeda, tanggal terlambat, resep/bahan/hasil tidak valid, atau di-void; cocokkan Telat Input, saldo, dan kartu pembalik dengan P115.
- Penjualan memilih item/jumlah tidak sah, mutasi stok gagal, nota tidak terbaca, atau penjualan lintas tanggal belum memiliki bukti kontrak.
- Wallet gagal tersambung, pembayaran terputus, retry, penandaan manual, penghapusan, atau pembatalan; periksa status dan riwayat dari kode, fungsi, dan tes.
- Impor/dependensi paket melewati batas workspace, pemanggil CI tidak memasukkan tes yang dikira masuk, atau Turbo memilih input berbeda.

## Fakta, hipotesis, dan batas

Laporan wajib memisahkan fakta yang terbukti dari hipotesis. Dugaan seperti cakupan CheckPoint yang tersebar, retry/idempotensi yang tidak seragam, perbedaan harga dan mutasi, kombinasi tanggal Log Produksi lain di luar P115, atau batas paket tidak langsung tidak boleh dinaikkan menjadi temuan sampai sumber aktual membuktikannya. Audit baca-saja tidak menyalakan layanan baru, tidak memakai data asli, dan tidak mengubah konfigurasi.

## Kriteria selesai

- Keenam area G3 dan batas paket/dependensi memiliki matriks sumber, simbol/file:baris, pemanggil tes, dan status bukti.
- Setiap skenario gagal/penolakan yang dilaporkan memiliki kondisi, hasil harapan, dan sumber aktual.
- Fakta, hipotesis, celah audit, dan kandidat regresi terpisah jelas.
- Tidak ada ukuran, duplikasi, atau celah tes yang dilabeli bug tanpa dampak perilaku terverifikasi.
- Laporan mencatat SHA `92dc4a2b46bf121825ba7036876a385a86f3949b`, waktu pemeriksaan, perintah baca-saja, batas lingkungan, dan kegagalan/sumber tidak tersedia.
- Tidak ada kode aplikasi, tes, migrasi, UI, aturan bisnis, data, akses, dependensi, settings, Staging, atau Production yang diubah.
- Kandidat implementasi/regresi memiliki lokasi usulan, kontrak, fixture fiktif, isolasi, cleanup, skenario gagal, hasil harapan, dan alasan belum dijalankan.
- Perubahan kode atau tugas regresi berikutnya menjadi brief dan Lock terpisah.
