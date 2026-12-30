# QA P176-F · Kirim Mutasi Outlet

| Kriteria | Hasil dan bukti |
| --- | --- |
| (1) Hapus Draf dan idempotensi | Lulus pgTAP runtime (`supabase/tests/p176f_kirim_mutasi.test.sql`) dan browser 3 profil. Hapus Draf menyimpan log aksi tanpa FK, kirim ulang hapus mengembalikan hasil sama, muatan berbeda dengan permintaan sama ditolak. |
| (2) `hrd.dokumen_ambil` dan alur Pengantaran | Lulus pgTAP runtime dan regresi Playwright Pengantaran. Status Final dipetakan ke `Diterima`. Lapor gagal, konfirmasi, lapor ambil, serah langsung, koreksi Manager, Checkpoint (`hrd_checkpoint_hari`, `hrd_catat_checkpoint`, `hrd_detail_checkpoint`), dan atur ulang lulus untuk tugas Kirim Mutasi. PO CK, PO Outlet, Faktur, Titipan, dan Nota lulus regresi. |
| (3) Opsi outlet dan `labelOutlet` | Lulus pgTAP runtime (`asal_id` kosong tetap mengembalikan `asal` dan `tujuan`, outlet Tutup dikecualikan) dan browser 3 profil (tampil lewat `labelOutlet`, memilih asal lalu tujuan berjalan mulus). |
| (4) Kunci `stok_saldo` dan balapan Final | Lulus skrip dua koneksi `tests/p176f-kunci-bersamaan.mjs` pada `supabase_db_ssn-ck-jalur-4`. Dua Final paralel (masing-masing 4 dari stok 5) tertahan pada kunci baris dan hanya satu yang berhasil dengan saldo akhir 1, 1 kartu stok, dan 1 tugas. |
| (5) Daftar fungsi P139 eksplisit | Lulus `reset-jalur` dan `test-db`. Pembaruan fungsi P139 dan Checkpoint memakai daftar eksplisit tanpa duplikasi kunci `po_outlet_id`. |
| (6) Void terhadap status Pengantaran dan Telat Input | Lulus pgTAP runtime. Void mengembalikan saldo pada tanggal asal, mencatat `Telat Input` bila ada Opname Tersimpan sesudahnya, membatalkan tugas belum diambil, menolak tugas `Dalam perjalanan` maupun `Diserahkan`, dan kembali mengizinkan Void setelah dikoreksi ke `Dibatalkan`. |
| (7) `hrd.barang_ambil_po` simetris | Lulus pgTAP runtime (baris Kirim Mutasi beserta SKU kembali utuh) dan seluruh suite DB lama (123 berkas, 5.043 tes). |
| (8) UI Pengantaran Barang dan Checkpoint (P176-F-3) | Lulus Playwright 3 profil. Tugas Kirim Mutasi tampil di tab Catat (`tampilDiCatat`), empat RPC aksi mengirim `dari_po: true`, tautan `Jadwalkan ulang` dan `Buka Kirim Mutasi` mengarah ke `/outlet/kirim-mutasi/?id=...`, dan tautan `Buka Kirim Mutasi` di Pengantaran maupun Checkpoint disembunyikan untuk Logistik dan Crew. |
| (9) Guard hapus bahan/outlet, UUID non-valid, ikon dan idempotensi Detail (P176-F-3) | Lulus pgTAP runtime (`outlet_hapus_bahan` menolak `MASIH_DIPAKAI` saat dipakai Draf lalu lulus setelah Draf dihapus, `hrd.outlet_dipakai` memeriksa `asal_id` dan `tujuan_id`, `bahan_id` non-UUID masuk galat per baris `P0001`) dan Playwright 3 profil (token `permintaan` di Detail sama saat muatan sama dan berganti saat alasan berubah, ikon `ArrowLeftRight` tampil unik, `Saldo asal` rata kanan). |
| Layar dan peran | Lulus Playwright 3 profil (`chromium-360`, `chromium-1280`, `webkit-360`). Pagination server halaman 2, buat dari `Semua Outlet` menyinkronkan navbar, ubah Draf mengunci asal dan navbar serta tambah/hapus barang, Final lewat `AlertDialog`, cetak memakai kop `Seblak Ngambek` dan menunggu data sebelum `window.print()`, Void, hapus Draf, Finance baca/cetak saja, Crew ditolak menu dan rute, galat per baris mempertahankan isian. |

## Bukti yang dijalankan

- Merge-prep-2 menerapkan urutan migrasi `20261230010000_p176f_kirim_mutasi_outlet.sql`, `20261230060000_p176e_stok_terbuang_outlet.sql`, lalu `20261230070000_p176f_merge_p176e.sql`. Definisi akhir `public.outlet_hapus_bahan` dan `hrd.outlet_dipakai` terbukti memuat pemeriksaan Stok Terbuang dan Kirim Mutasi.
- `SSN_JALUR=4 NOTA_AI_MODE=contoh node scripts/lokal/jalur.mjs test-db` lulus setelah `reset-jalur`: **124 berkas, 5.134 pemeriksaan**, termasuk tes P176-E dan P176-F.
- `git diff --check`, `pnpm typecheck`, `pnpm lint`, dan `pnpm test` lulus. Unit test akhir **90/90**. Lint tetap memiliki 3 peringatan lama di berkas referensi.
- `SSN_JALUR=4 NOTA_AI_MODE=contoh pnpm jalur build` lulus.
- Playwright gabungan `tests/p176f-kirim-mutasi.spec.ts`, `tests/p137-menu-samping.spec.ts`, dan `tests/p14z-bilah-penjaga.spec.ts` (`--workers=1`) lulus **55**, dilewati **11**, gagal **0** pada tiga profil. Spec P176-F lulus 18/18 dan menu P137 lulus semua kasus yang dijalankan.
- `pnpm typecheck`, `pnpm lint`, `pnpm test` lulus (90/90 tes unit, 0 gagal; 3 peringatan lint lama di berkas referensi).
- `SSN_JALUR=4 NOTA_AI_MODE=contoh pnpm jalur build` lulus (20,47 detik).
- `SSN_JALUR=4 NOTA_AI_MODE=contoh node scripts/lokal/jalur.mjs test-db` lulus penuh setelah `reset-jalur` dengan **123 berkas, 5.055 pemeriksaan** (termasuk 100 pemeriksaan runtime di `supabase/tests/p176f_kirim_mutasi.test.sql`).
- `SSN_JALUR=4 node tests/p176f-kunci-bersamaan.mjs supabase_db_ssn-ck-jalur-4` lulus pada putaran P176-F-2 (exit 0).
- Playwright `tests/p176f-kirim-mutasi.spec.ts` (`--workers=1`) mencapai **18/18 lulus** (6 `chromium-360`, 6 `chromium-1280`, 6 `webkit-360`).
- Playwright `tests/p139-pengantaran-barang.spec.ts` dan `tests/p38-checkpoint.spec.ts` (`--workers=1`) mencapai **18/18 lulus** (6 `chromium-360`, 6 `chromium-1280`, 6 `webkit-360`).
- Playwright `tests/p137-menu-samping.spec.ts` (`--workers=1`) mencapai **35 lulus, 10 dilewati, 0 gagal** (11 `chromium-360`, 13 `chromium-1280`, 11 `webkit-360`).
- Playwright `tests/p14z-bilah-penjaga.spec.ts -g kirim-mutasi` (`--workers=1`) mencapai **2 lulus, 1 dilewati, 0 gagal** (1 `chromium-360`, 1 `chromium-1280`, 1 dilewati `webkit-360` sesuai penjaga Chromium di spec).
- Suite regresi P176-F-2 (`tests/p98-*.spec.ts`, `tests/p149-*.spec.ts`, `tests/keseragaman-daftar.spec.ts`, `tests/p91-*.spec.ts`) tercatat pada putaran sebelumnya (4 kegagalan hanya di `Tugas maintenance` 360 px pada `tests/p91-pagination.spec.ts` akibat pembungkusan font macOS).
- Tangkapan layar 360 px dan 1280 px terang dan gelap disimpan di `docs/modul/outlet/qa-screenshot/p176-f/` (`owner-daftar-{terang,gelap}-{360,1280}.png`, `owner-final-{terang,gelap}-{360,1280}.png`, `owner-void-{terang,gelap}-{360,1280}.png`).

## Belum terbukti atau tidak bisa dijalankan

- Interaksi nyata dengan tabel `outlet.terima_mutasi` (P176-G belum digabung).
- Uji `tests/p91-pagination.spec.ts` pada lingkungan CI Linux untuk memastikan 4 kasus `Tugas maintenance` 360 px hijau tanpa pembungkusan font macOS.
- Perangkat HP fisik, login Google sungguhan, Staging, dan pencetak fisik.
