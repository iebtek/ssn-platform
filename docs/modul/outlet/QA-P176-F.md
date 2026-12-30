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
| Layar dan peran | Lulus Playwright 3 profil (`chromium-360`, `chromium-1280`, `webkit-360`): pagination server halaman 2, buat dari `Semua Outlet` menyinkronkan navbar, ubah Draf mengunci asal dan navbar serta tambah/hapus barang, Final lewat `AlertDialog`, cetak memakai kop `Seblak Ngambek` dan menunggu data sebelum `window.print()`, Void, hapus Draf, Finance baca/cetak saja, Crew ditolak menu dan rute, galat per baris mempertahankan isian. |

## Bukti yang dijalankan

- `pnpm typecheck`, `pnpm lint`, `pnpm test` lulus (90/90 tes unit, 0 gagal; 3 peringatan lint lama di berkas referensi).
- `SSN_JALUR=4 NOTA_AI_MODE=contoh node scripts/lokal/jalur.mjs build` lulus (12,78 detik).
- `SSN_JALUR=4 NOTA_AI_MODE=contoh node scripts/lokal/jalur.mjs test-db` lulus penuh setelah `reset-jalur`: **123 berkas, 5.043 pemeriksaan** (termasuk 88 pemeriksaan runtime di `supabase/tests/p176f_kirim_mutasi.test.sql`).
- `SSN_JALUR=4 node tests/p176f-kunci-bersamaan.mjs supabase_db_ssn-ck-jalur-4` lulus (exit 0).
- Playwright `tests/p176f-kirim-mutasi.spec.ts`: **12/12 lulus** (4 `chromium-360`, 4 `chromium-1280`, 4 `webkit-360`).
- Playwright `tests/p38-checkpoint.spec.ts`, `tests/p98-*.spec.ts`, `tests/p139-pengantaran-barang.spec.ts`, `tests/p149-*.spec.ts`, `tests/keseragaman-daftar.spec.ts`: **119 lulus, 1 dilewati, 0 gagal** di 3 profil.
- Playwright `tests/p91-*.spec.ts`: **156 lulus, 2 dilewati, 4 gagal** di 3 profil. Seluruh skenario Pengantaran, Checkpoint, Rute, Panel Pengambilan, dan Tema lulus. Empat kegagalan hanya terjadi pada `Tugas maintenance` (owner dan logistik di `chromium-360` dan `webkit-360`) di `tests/p91-pagination.spec.ts` karena legenda `117 berjalan` terbungkus dua baris pada font macOS (selisih jarak bawah 9 px) di layar Maintenance yang tidak disentuh cabang ini.
- Tangkapan layar 360 px dan 1280 px terang dan gelap disimpan di `docs/modul/outlet/qa-screenshot/p176-f/` (`owner-daftar-{terang,gelap}-{360,1280}.png`, `owner-final-{terang,gelap}-{360,1280}.png`, `owner-void-{terang,gelap}-{360,1280}.png`).

## Belum terbukti atau tidak bisa dijalankan

- Interaksi nyata dengan tabel `outlet.terima_mutasi` (P176-G belum digabung).
- Uji `tests/p91-pagination.spec.ts` pada lingkungan CI Linux untuk memastikan 4 kasus `Tugas maintenance` 360 px hijau tanpa pembungkusan font macOS.
- Perangkat HP fisik, login Google sungguhan, Staging, dan pencetak fisik.
