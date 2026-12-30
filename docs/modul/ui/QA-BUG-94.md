# QA-BUG-94 · Penanda notifikasi belum dibaca

| Kriteria | Hasil | Bukti |
|---|---|---|
| Penanda mudah dibedakan pada baris belum dibaca | Lulus | `tests/p35-lonceng.spec.ts` lulus di Chromium 360, Chromium 1280, dan WebKit 360; baris belum dibaca menampilkan titik utama, latar lembut, judul tebal, dan teks `· Belum dibaca`, serta baris waktu pesan pribadi sejajar kiri dengan judul (`titleX === timeX`) seperti pengumuman umum |
| Penanda hilang setelah dibaca | Lulus | Setelah pesan pribadi dibuka, titik utama, latar lembut, `data-belum-dibaca`, dan teks `Belum dibaca` hilang |
| Keadaan bertahan setelah muat ulang | Lulus | Setelah navigasi tujuan dan muat ulang halaman, hitungan turun menjadi `1 belum dibaca` dan baris pesan pribadi tetap berstatus sudah dibaca |
| Cakupan penerima dan hitungan tetap | Lulus | `tests/p21f-lonceng.spec.ts` lulus untuk 7 peran baca-saja dan kondisi non-penerima menampilkan 0 penanda belum dibaca |
| HP 360 dan laptop 1280 terang/gelap | Lulus | Tangkapan ulang 360 px dan 1280 px terang dan gelap pada Chromium dan WebKit terverifikasi di `/tmp/ssn-bukti-bug-90-94-98-fix/` |

Pemeriksaan lokal `pnpm typecheck`, `pnpm lint`, `pnpm test`, build jalur C#6, serta Playwright `p88-status-foto`, `p35-lonceng`, dan `p14z-cek-harga` pada 3 profil (`--workers=1`) lulus (`25 passed, 2 skipped, 0 failed`; 2 skip bawaan WebKit headless untuk klik modifier/tengah karena digantikan kasus `tab tujuan`). Belum diuji di iPhone fisik, Safari iOS asli, login Google asli, Staging, dan Production.
