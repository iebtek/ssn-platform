# QA P176-F · Kirim Mutasi Outlet

| Kriteria | Hasil dan bukti |
| --- | --- |
| Hak peran dan outlet | Lulus pemeriksaan kode, tes menu, kontrak akses sintetis, dan runtime database. Crew tidak mendapat menu atau tautan Kirim Mutasi, halaman menolak rute langsung sebelum RPC, dan gerbang server menolak Crew untuk opsi, daftar, detail, simpan, aksi, dan cetak. Owner, Manager, dan Purchasing tetap melewati jalur sebelumnya. Finance tetap baca/cetak dan ditolak untuk simpan/Void. Outlet sistem, tujuan sama, outlet Tutup, dan sesi tanpa hak tetap ditolak di server. |
| Draf | Lulus pemeriksaan kode. RPC Draf hanya menulis dokumen/baris/riwayat, tidak memanggil `terapkan_gerakan_stok` dan tidak membuat tugas. Revisi usang ditolak. |
| Final dan saldo | Lulus pemeriksaan kode. Final mengunci baris asal, memakai konversi server, memanggil buku stok P176-C pada tanggal dokumen, dan menolak minus melalui fungsi bersama. Snapshot harga modal membedakan `null` dari angka. Uji saldo dan minus belum terbukti di database lokal. |
| Tugas pengantaran | Lulus pemeriksaan kode. Final membuat satu `hrd.ambil_barang` dengan `kirim_mutasi_id`, tujuan outlet, versi alur 2, rute otomatis atau penanda Perlu atur ulang. Sumber ini masuk `hrd.dokumen_ambil` dan payload P139. Alur Logistik penuh belum diuji browser. |
| Void dan idempotensi | Lulus pemeriksaan kode dan tes kontrak. Aksi memakai kunci akun + permintaan, Void memakai tanggal asal, membalik kartu stok, mencatat alasan, dan membatalkan tugas terbuka. Penahanan Terima Mutasi disiapkan bila tabel G sudah ada. Balapan dua transaksi belum terbukti. |
| Tampilan | Lulus pemeriksaan TypeScript, ESLint, dan spec akses Playwright pada Chromium 360, Chromium 1280, serta WebKit 360. Daftar memakai `TabelCK`, status sebelum Aksi, tabel barang bergeser pada HP, SKU di bawah nama, `InputAngka`, BilahAksi, dialog bersama, dan kartu Catatan. Screenshot QA tidak dibuat karena spec koreksi ini hanya memeriksa akses Crew. |

## Bukti yang dijalankan

- `node_modules/.bin/tsc -p apps/web/tsconfig.json --noEmit` lulus.
- `node_modules/.bin/eslint .` lulus tanpa error, dengan tiga peringatan lama di berkas referensi. Pemeriksaan khusus berkas baru juga lulus.
- `git diff --check` lulus.
- `node --test apps/web/app/gaya/workspaces.test.mjs` lulus 45 tes, termasuk 3 tes kontrak akses tanpa database.
- `node_modules/.bin/vitest run` di `packages/domain` lulus 440 tes, 2 dilewati, 34 berkas.
- Tes web unit lulus 10 tes.
- Tes SQL kontrak ditambahkan di `supabase/tests/p176f_kirim_mutasi.test.sql` dengan 14 pemeriksaan tabel, kolom, izin tabel privat, dan izin RPC.
- `SSN_JALUR=4 NOTA_AI_MODE=contoh node scripts/lokal/jalur.mjs test-db` lulus 123 berkas dan 4.969 pemeriksaan setelah reset jalur 4.
- Spec `tests/p176f-kirim-mutasi.spec.ts` lulus 3/3 pada `chromium-360`, `chromium-1280`, dan `webkit-360`.
- `pnpm typecheck`, `pnpm lint`, dan `pnpm test` lulus memakai pnpm 12.23.0 dari instalasi lokal sementara. Lint mencatat tiga peringatan lama di berkas referensi.

## Audit rujukan kolom migrasi

- `ck.purchase_order_baris` memakai `po_id`, `bahan_id`, `qty`, `satuan`, dan `urutan`, lalu SKU dari `ck.bahan.sku`.
- `outlet.purchase_order_baris` memakai `po_id`, `bahan_id`, `nama`, `qty`, `satuan`, dan `urutan`, lalu SKU dari `outlet.bahan.sku`.
- `outlet.kirim_mutasi_baris` memakai snapshot `kirim_id`, `nama`, `sku`, `qty`, `satuan`, dan `urutan`.
- `hrd.ambil_barang` memakai `id`, `status`, `po_id`, `po_outlet_id`, `kirim_mutasi_id`, `faktur_id`, `titipan_id`, dan `nota_id`. Semua sumber Ambil Barang memakai alias tabel saat mengunci dokumen.

## Belum terbukti atau tidak bisa dijalankan

- `pnpm test:e2e:cepat` tidak dijalankan. Spec dijalankan lewat `node scripts/lokal/jalur.mjs test` dengan tiga project yang diminta. `pnpm build` sempat mulai tetapi Next.js tidak menghasilkan keluaran setelah 1 menit 44 detik dan dihentikan.
- Supabase lokal jalur 4 dijalankan dan dimatikan setelah tes terakhir. Backup awal jalur 4 belum memuat P176-A sampai P176-F, sehingga jalur di-reset dari seluruh migrasi worktree sebelum `test-db`.
- Belum ada tangkapan layar QA 360 px, 1280 px, terang, dan gelap.
- Belum terbukti dua transaksi bersamaan, pengajuan ulang setelah koneksi putus, alur P176-G, outlet Tutup yang menerima kiriman, perangkat HP asli, login Google sungguhan, Staging, dan pencetak fisik.
