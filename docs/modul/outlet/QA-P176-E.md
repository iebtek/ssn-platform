# QA P176-E · Stok Terbuang Outlet

| Kriteria | Hasil dan bukti |
| --- | --- |
| Draf tidak mengubah saldo | Lulus. pgTAP pemeriksaan 2–4 membuktikan saldo tetap dan tidak ada kartu baru. |
| Ajukan memeriksa saldo tanpa mengurangi stok | Lulus. pgTAP pemeriksaan 6–7 dan 18–20 membuktikan Ajukan minus ditolak atomik dan Draf tetap utuh. |
| Setujui mengurangi stok sekali pada tanggal dokumen | Lulus. pgTAP pemeriksaan 8–12 membuktikan saldo berkurang 10, tanggal kartu memakai tanggal dokumen, dan retry tidak menggandakan kartu. |
| Tolak menyimpan alasan dan riwayat | Lulus. pgTAP pemeriksaan 13–15. |
| Revisi Ditolak tidak dapat dihapus | Lulus. pgTAP pemeriksaan 16–17. |
| Saldo berubah setelah Ajukan diperiksa ulang saat Setujui | Lulus. pgTAP pemeriksaan 21–24. Gerakan sintetis setelah Ajukan membuat Setujui ditolak dan status tetap Menunggu persetujuan. |
| Finance hanya baca/cetak sesuai status | Lulus. pgTAP pemeriksaan 25–28. Finance ditolak menulis dan memutuskan. Cetak Menunggu ditolak, cetak Disetujui lulus. |
| Void beralasan, berjejak, dan membalik saldo | Lulus. pgTAP pemeriksaan 29–32. Saldo kembali, kartu `Void Terbuang` tercatat, dan cetak Void ditolak. |
| Hak menu Outlet | Lulus. `apps/web/app/gaya/workspaces.test.mjs` lulus 41 tes dan menu Stok Terbuang mengikuti grup Stok. |
| Daftar, detail, keputusan, dan layout HP | Lulus. Playwright P176-E lulus 1/1 pada Chromium 360. Tabel memakai komponen bersama, Status berada sebelum Aksi, dan lebar dokumen tidak melewati 360 px. |
| Layout laptop | Lulus. Playwright P176-E lulus 1/1 pada Chromium 1280. Bukti daftar dan detail tersimpan. |
| WebKit HP | Lulus. Playwright P176-E lulus 1/1 pada WebKit 360. |

## Hasil pengujian

- `pnpm typecheck` lulus untuk 4 paket.
- `pnpm lint` lulus tanpa galat. Ada 3 warning lama di berkas referensi dokumentasi.
- `pnpm test` lulus. Paket DB 2/2, Web 10/10, Domain 440 lulus dengan 2 skip yang sudah ada, dan tes Node tambahan 86/86 lulus.
- Suite pgTAP jalur 3 lulus **123 berkas, 4.987 tes** termasuk `p176e_stok_terbuang_outlet.test.sql` dengan 32 assertion.
- Build web export lulus dengan TypeScript dan 88 rute pada `next build --webpack` melalui `SSN_JALUR=3`.
- Perintah resmi `pnpm test:e2e:cepat tests/p176e-stok-terbuang-outlet.spec.ts` lulus 1/1 pada Chromium 360. Uji tambahan Chromium 1280 dan WebKit 360 masing-masing lulus 1/1.

## Tangkapan layar

- [Daftar 360 terang](qa-screenshot/P176-E/daftar-360-terang.png) · [Daftar 1280 terang](qa-screenshot/P176-E/daftar-1280-terang.png)
- [Detail 360 terang](qa-screenshot/P176-E/detail-360-terang.png) · [Detail 1280 terang](qa-screenshot/P176-E/detail-1280-terang.png)

## Belum terbukti

Dua koneksi aktif yang bersamaan pada dokumen yang sama belum diuji sebagai proses terpisah. Login Google sungguhan, iPhone asli, printer fisik, CI, Staging, dan integrasi P176-F/G belum diuji. Tes browser memakai respons RPC sintetis, sedangkan hak dan saldo diuji langsung lewat pgTAP lokal.
