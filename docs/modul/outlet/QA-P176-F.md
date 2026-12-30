# QA P176-F · Kirim Mutasi Outlet

| Kriteria | Hasil dan bukti |
| --- | --- |
| Hak peran dan outlet | Lulus pemeriksaan kode, tes menu, dan tes kontrak akses sintetis. Crew tidak mendapat menu atau tautan Kirim Mutasi, halaman menolak rute langsung sebelum RPC, dan gerbang server menolak Crew untuk opsi, daftar, detail, simpan, aksi, dan cetak. Owner, Manager, dan Purchasing tetap melewati jalur sebelumnya. Finance tetap baca/cetak dan ditolak untuk simpan/Void. Outlet sistem, tujuan sama, outlet Tutup, dan sesi tanpa hak tetap ditolak di server. Uji runtime database belum bisa dijalankan pada giliran ini. |
| Draf | Lulus pemeriksaan kode. RPC Draf hanya menulis dokumen/baris/riwayat, tidak memanggil `terapkan_gerakan_stok` dan tidak membuat tugas. Revisi usang ditolak. |
| Final dan saldo | Lulus pemeriksaan kode. Final mengunci baris asal, memakai konversi server, memanggil buku stok P176-C pada tanggal dokumen, dan menolak minus melalui fungsi bersama. Snapshot harga modal membedakan `null` dari angka. Uji saldo dan minus belum terbukti di database lokal. |
| Tugas pengantaran | Lulus pemeriksaan kode. Final membuat satu `hrd.ambil_barang` dengan `kirim_mutasi_id`, tujuan outlet, versi alur 2, rute otomatis atau penanda Perlu atur ulang. Sumber ini masuk `hrd.dokumen_ambil` dan payload P139. Alur Logistik penuh belum diuji browser. |
| Void dan idempotensi | Lulus pemeriksaan kode dan tes kontrak. Aksi memakai kunci akun + permintaan, Void memakai tanggal asal, membalik kartu stok, mencatat alasan, dan membatalkan tugas terbuka. Penahanan Terima Mutasi disiapkan bila tabel G sudah ada. Balapan dua transaksi belum terbukti. |
| Tampilan | Lulus pemeriksaan TypeScript dan ESLint. Daftar memakai `TabelCK`, status sebelum Aksi, tabel barang bergeser pada HP, SKU di bawah nama, `InputAngka`, BilahAksi, dialog bersama, dan kartu Catatan. Ukuran 360/1280 terang/gelap belum diuji dengan Playwright pada giliran ini. |

## Bukti yang dijalankan

- `node_modules/.bin/tsc -p apps/web/tsconfig.json --noEmit` lulus.
- `node_modules/.bin/eslint .` lulus tanpa error, dengan tiga peringatan lama di berkas referensi. Pemeriksaan khusus berkas baru juga lulus.
- `git diff --check` lulus.
- `node --test apps/web/app/gaya/workspaces.test.mjs` lulus 45 tes, termasuk 3 tes kontrak akses tanpa database.
- `node_modules/.bin/vitest run` di `packages/domain` lulus 440 tes, 2 dilewati, 34 berkas.
- Tes web unit lulus 10 tes.
- Tes SQL kontrak ditambahkan di `supabase/tests/p176f_kirim_mutasi.test.sql` dengan 14 pemeriksaan tabel, kolom, izin tabel privat, dan izin RPC.

## Belum terbukti atau tidak bisa dijalankan

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm test:e2e:cepat` tidak bisa dijalankan dengan nama perintah aslinya karena `pnpm` tidak tersedia di PATH sesi ini. Pengganti yang tersedia untuk typecheck, lint, tes domain, tes web, dan tes menu sudah dijalankan. `next build` langsung sempat mulai tetapi tidak menghasilkan keluaran dan dihentikan setelah menunggu.
- Supabase lokal tidak dijalankan karena aturan AGENTS menetapkan jalur Supabase lokal C#1 sampai P3a bergabung. Tes pgTAP P176-F belum memiliki hasil runtime.
- Belum ada tangkapan layar QA 360 px, 1280 px, terang, dan gelap.
- Belum terbukti dua transaksi bersamaan, pengajuan ulang setelah koneksi putus, alur P176-G, outlet Tutup yang menerima kiriman, perangkat HP asli, login Google sungguhan, Staging, dan pencetak fisik.
