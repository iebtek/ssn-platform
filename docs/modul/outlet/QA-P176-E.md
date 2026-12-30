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
| Satu foto wajib tiap barang | Lulus. pgTAP full suite dan browser spec menguji foto per baris. Tes negatif tanpa foto `FOTO_TERBUANG_WAJIB` tetap dipertahankan. |
| Layout HP dan laptop | Lulus. P176-E lulus 2/2 pada Chromium 360, 2/2 pada Chromium 1280, dan 2/2 pada WebKit 360. |

## Hasil pengujian

- `SSN_JALUR=3 NOTA_AI_MODE=contoh node scripts/lokal/jalur.mjs test-db` lulus. Hasilnya 123 berkas dan 4.993 tes.
- Build lokal C3 lulus dengan 88 rute. `git diff --check` dan ESLint pada spec P176-E lulus.
- Playwright P176-E lulus 6 tes. Chromium 360 2/2, Chromium 1280 2/2, dan WebKit 360 2/2.
- Supabase hanya memakai jalur lokal C3 dengan data sintetis. CI tidak dijalankan sesuai instruksi Owner.

## Belum terbukti

Login Google sungguhan, iPhone asli, printer fisik, CI, Staging, Production, dan integrasi P176-F/G belum diuji. Browser dijalankan lewat shim sementara karena executable `pnpm` tidak tersedia di lingkungan, dengan binary Playwright dan `serve` yang sudah ada di repo.
