# QA P176-E · Stok Terbuang Outlet

| Kriteria | Hasil dan bukti |
| --- | --- |
| Draf tidak mengubah saldo | Lulus. pgTAP jalur C3 lulus dan mempertahankan saldo serta kartu stok pada Draf. |
| Ajukan memeriksa saldo tanpa mengurangi stok | Lulus. Fixture minus memakai foto valid, menguji pesan `Periksa barang yang ditandai.`, dan transaksi tetap Draf. |
| Setujui mengurangi stok sekali pada tanggal dokumen | Lulus. Fixture menyimpan revisi sebelum Setujui, mengirim payload identik pada retry, dan pgTAP lulus tanpa kartu ganda. |
| Tolak menyimpan alasan dan riwayat | Lulus. Fixture membuat Draf, memasukkan foto storage, mengajukan, lalu menguji Tolak dan riwayatnya. |
| Revisi Ditolak tidak dapat dihapus | Lulus. Asersi penghapusan Draf hasil penolakan tetap lulus. |
| Saldo berubah setelah Ajukan diperiksa ulang saat Setujui | Lulus. Fixture telat memasukkan foto sebelum Ajukan, saldo dikurangi sesudahnya, lalu Setujui ditolak dengan pesan saldo. |
| Finance hanya baca/cetak sesuai status | Lulus. Asersi akses Finance dan cetak status tetap lulus. |
| Void beralasan, berjejak, dan membalik saldo | Lulus. Asersi Void dan kartu pembalik tetap lulus. |
| Crew tidak dapat Void | Lulus. Asersi RPC langsung sebagai Crew tetap lulus dengan `42501`. |
| Detail galat per bahan tetap menunjuk baris | Lulus. Browser spec P176-E mempertahankan jumlah dan menampilkan pesan umum serta detail saldo pada baris. |
| Satu foto wajib tiap barang dan lifecycle RLS Storage | Lulus. pgTAP sebagai peran `authenticated` menguji path tidak valid (tanpa cast error), unggah/ganti/baca/hapus foto pada Draf, simpan ulang Draf (id baris berubah, `foto_path` tetap terbaca dan terlindungi), Ajukan, Ditolak, Perbaiki, Disetujui, penolakan hapus non-Draf, penolakan lintas outlet/Finance, dan pembersihan foto saat Hapus Draf. Tes negatif `FOTO_TERBUANG_WAJIB` tetap dipertahankan. |
| Pemetaan kode galat RPC dan ganti outlet | Lulus. Kode mentah (`FOTO_TERBUANG_WAJIB`, `DOKUMEN_TERKUNCI`, `VOID_HANYA_FINAL`, `CETAK_TIDAK_TERSEDIA`, dll.) dipetakan ke pesan bahasa Indonesia, ganti outlet mengosongkan baris barang, satuan tetap aman saat opsi dimuat, dan pratinjau foto tidak basi. |
| Kompatibilitas `uji-bersamaan.mjs` dan `origin/main` | Lulus. `scripts/ck/uji-bersamaan.mjs` menambahkan `outlet_terbuang_foto_` pada pembersih policy Storage dan lulus pada klon DB jalur 3. `public.outlet_hapus_bahan` dan `hrd.outlet_dipakai` terverifikasi tidak menimpa migrasi terbaru di `origin/main` (`20261227060000_p176c_opname_outlet.sql`). |
| Layout HP dan laptop (terang dan gelap) | Lulus. P176-E lulus 4/4 pada Chromium 360, 4/4 pada Chromium 1280, dan 4/4 pada WebKit 360 tanpa luapan horizontal. |

## Hasil pengujian

- `pnpm typecheck`, `pnpm lint`, dan `pnpm test` lulus penuh (4 paket typecheck, 0 galat ESLint, 440 tes domain dengan 2 skip bawaan Fase 2, 2 tes db, 10 tes web, 86 tes node root).
- `SSN_JALUR=3 NOTA_AI_MODE=contoh node scripts/lokal/jalur.mjs test-db` lulus penuh. Hasilnya 123 berkas dan 5.034 tes.
- `node scripts/ck/uji-bersamaan.mjs supabase_db_ssn-ck-jalur-3` lulus penuh (Faktur bersamaan dan antrean Wallet tiruan).
- Build lokal C3 lulus dengan 88 rute.
- Playwright `tests/p176e-stok-terbuang-outlet.spec.ts` (`--workers=1`) lulus 12/12 tes. Chromium 360 4/4, Chromium 1280 4/4, dan WebKit 360 4/4.
- Supabase lokal jalur 3 dimatikan sesudah pengujian dan data sementara Playwright dibersihkan. CI tidak dipicu manual.

## Tangkapan layar

- Terang: [daftar-360-terang.png](qa-screenshot/P176-E/daftar-360-terang.png), [detail-360-terang.png](qa-screenshot/P176-E/detail-360-terang.png), [daftar-1280-terang.png](qa-screenshot/P176-E/daftar-1280-terang.png), [detail-1280-terang.png](qa-screenshot/P176-E/detail-1280-terang.png)
- Gelap: [daftar-360-gelap.png](qa-screenshot/P176-E/daftar-360-gelap.png), [detail-360-gelap.png](qa-screenshot/P176-E/detail-360-gelap.png), [daftar-1280-gelap.png](qa-screenshot/P176-E/daftar-1280-gelap.png), [detail-1280-gelap.png](qa-screenshot/P176-E/detail-1280-gelap.png)

## Belum terbukti

Login Google sungguhan, iPhone asli, printer fisik, CI GitHub Actions, Staging, Production, dan integrasi P176-F/G belum diuji.
