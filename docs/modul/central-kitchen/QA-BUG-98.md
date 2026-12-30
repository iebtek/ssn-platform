# QA-BUG-98 · Label Tanpa nota pada Faktur CK

| Kriteria | Hasil | Bukti |
|---|---|---|
| Hanya satu label Tanpa nota | Lulus | `tests/p14z-cek-harga.spec.ts` lulus di Chromium 360, Chromium 1280, dan WebKit 360 untuk Owner (`Siap dibayar`) maupun Inventory (`Perlu cek harga`) dengan tepat 1 teks `Tanpa nota` di `KepalaDetail`; alasan bayar lain di luar `Tanpa nota` tetap tampil dan tidak ada wadah kosong di kartu Informasi Dokumen |
| Status sejajar judul di laptop dan HP | Lulus | Wadah `Pembayaran faktur` di `KepalaDetail` memakai `inline-flex flex-wrap items-center gap-2`; pengukuran DOM dan tangkapan ulang (`/tmp/ssn-bukti-bug-90-94-98-fix/`) menunjukkan jarak antar lencana `8 px`, selisih vertikal `0 px`, dan tanpa luapan horizontal pada 360 px serta 1280 px |
| Keadaan dengan nota dan status lain tetap benar | Lulus | Faktur dengan nota (`Dibaca AI…`), `Draf`, dan `Void` terverifikasi tidak menampilkan lencana `Tanpa nota` di kepala detail |
| Peran yang berhak tetap benar | Lulus | Owner (`Siap dibayar` dengan aksi `Void`, `Cek harga`, `Cetak`, `Bayar`) dan Inventory (`Perlu cek harga` dengan aksi baca `Cetak`) lulus pada `p14z-cek-harga` di 3 profil |
| Tema terang/gelap bila berlaku | Lulus | Tangkapan ulang 360 px dan 1280 px terang dan gelap pada Chromium dan WebKit terverifikasi di `/tmp/ssn-bukti-bug-90-94-98-fix/` |

Pemeriksaan lokal `pnpm typecheck`, `pnpm lint`, `pnpm test`, build jalur C#6, serta Playwright `p88-status-foto`, `p35-lonceng`, dan `p14z-cek-harga` pada 3 profil (`--workers=1`) lulus (`25 passed, 2 skipped, 0 failed`). Belum diuji di iPhone fisik, Safari iOS asli, login Google asli, Staging, dan Production.
