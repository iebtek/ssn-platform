# DEV P176-F · Kirim Mutasi Outlet

## Hasil

- Menambah dokumen `Kirim Mutasi` dengan status Draf, Final, dan Void di jalur `/outlet/kirim-mutasi/`.
- Status outlet mengikuti pola P176-B dan P176-D. Hanya outlet `Tutup` serta outlet sistem `00` dan `HO` yang ditolak, sedangkan outlet berstatus `Belum lengkap` tetap diperbolehkan sebagai asal maupun tujuan.
- `outlet.aksi_kirim_mutasi` tidak memakai foreign key ke `outlet.kirim_mutasi` dan menyimpan `muatan` penuh (mengikuti `outlet.aksi_stok_terbuang` pada P176-E). Penghapusan Draf dan pengiriman ulang hapus dengan `permintaan` sama mengembalikan hasil identik, sedangkan `permintaan` sama dengan muatan berbeda ditolak.
- `hrd.dokumen_ambil` memetakan status Kirim Mutasi sama seperti PO (`Draf` dan `Void` apa adanya, selain itu `Diterima`). Fungsi P139 dan Checkpoint diperbarui lewat daftar fungsi eksplisit (`hrd.isian_ambil`, `hrd.isian_ambil_dokumen`, `public.hrd_daftar_ambil`, `public.hrd_checkpoint_hari`, `public.hrd_detail_checkpoint`), dan `hrd.kunci_dokumen_ambil` didefinisikan langsung.
- `hrd.barang_ambil_po` memisahkan sumber PO CK, PO Outlet, dan Kirim Mutasi secara simetris.
- `public.outlet_opsi_kirim_mutasi` memisahkan daftar `asal` dan `tujuan` dengan perbandingan `o.id is distinct from asal` agar daftar tujuan tetap terisi ketika `asal_id` kosong.
- `public.outlet_simpan_kirim_mutasi` mengunci `outlet.bahan` (`for share`) dan `outlet.stok_saldo` (`for update`) terurut menurut `bahan_id` sebelum membaca `harga_modal` dan menulis baris. Saat rute Logistik belum tersedia, tugas dibuat dengan `mode_jadwal = 'manual'` dan `perlu_atur_ulang = true` sehingga statusnya terbaca `Perlu atur ulang`.
- `public.outlet_aksi_kirim_mutasi` mengunci baris `hrd.ambil_barang` terkait sebelum Void. Void ditolak bila status efektif Pengantaran berada pada `Terambil`, `Dalam perjalanan`, atau `Diserahkan`, dengan pesan meminta koreksi Pengantaran oleh Owner atau Manager terlebih dahulu. Tugas yang belum diambil dibatalkan dalam transaksi yang sama.
- Layar Daftar memakai `TabelCK` dengan pagination server sungguhan (`paginationServer`), pencarian dan saringan bersama (`Input`, `RentangTanggal`, `ProductFilter`, `Reset`), serta label outlet lewat `labelOutlet`.
- Layar Formulir mendukung tambah dan hapus barang pada dokumen baru maupun ubah Draf, mengunci `Outlet asal` pada Draf bernomor, menyinkronkan pemilih outlet navbar saat `Outlet asal` berubah pada dokumen baru, menahan pemilih outlet navbar selama Draf diedit sampai Simpan atau Batal, menampilkan galat server per baris lewat `rincianGalatBaris` tanpa menghapus isian, memakai `AlertDialog` bersama untuk konfirmasi Final, dan memakai `TabelCetakPembelian` (`merek="seblak-ngambek"`, `unit="Outlet"`) yang menunggu data cetak siap sebelum `window.print()`.
- Hak akses mempertahankan keputusan Owner 30 Des (3 A / 1 B): Crew dan Logistik ditolak penuh pada menu, rute, dan semua RPC Kirim Mutasi. Finance hanya dapat membaca dan mencetak Final. Owner, Manager, dan Purchasing menjalankan aksi penuh.

## Pola yang ditiru

- Daftar meniru **Purchase Order Outlet**, **Faktur Pembelian Outlet**, dan **Stok Opname Outlet** menggunakan `TabelCK`, `AksiBaris`, `Status` sebelum `Aksi`, dan pagination bersama.
- Formulir meniru **Stok Opname Outlet** dan **Stok Terbuang Outlet (P176-E)** dengan `KepalaDetail`, `BilahAksi`, `useBatalUbah`, `DialogHapus`, `DialogVoid`, `AlertDialog`, `KartuCatatan`, `InputAngka`, `Pilihan`, dan `rincianGalatBaris`.
- Cetak meniru **Faktur Pembelian Outlet** (`apps/web/app/outlet/faktur-pembelian/cetak.tsx`) dengan `TabelCetakPembelian`.
- Idempotensi dan tabel aksi meniru `outlet.aksi_stok_terbuang` pada P176-E.

## Berkas

- `supabase/migrations/20261230010000_p176f_kirim_mutasi_outlet.sql`
- `supabase/tests/p176f_kirim_mutasi.test.sql`
- `tests/p176f-kunci-bersamaan.mjs`
- `apps/web/app/central-kitchen/_bersama/tabel.tsx`, `docs/panduan/design-system/index.html`
- `apps/web/app/outlet/_bersama/data-outlet.ts`, `apps/web/app/outlet/_bersama/pilih-outlet-navbar.tsx`
- `apps/web/app/outlet/kirim-mutasi/data.ts`, `apps/web/app/outlet/kirim-mutasi/page.tsx`
- `apps/web/app/gaya/workspaces.ts`, `apps/web/app/gaya/workspaces.test.mjs`
- `tests/p176f-kirim-mutasi.spec.ts`
- `docs/modul/outlet/qa-screenshot/p176-f/*.png`

## Sisa untuk PM

- P176-G Terima Mutasi belum dibuat di cabang ini. Penahanan Void terhadap `outlet.terima_mutasi` aktif otomatis lewat pemeriksaan dinamis `to_regclass('outlet.terima_mutasi')` saat P176-G digabung.
- Pada laptop macOS, 4 kasus `Tugas maintenance` 360 px di `tests/p91-pagination.spec.ts` (`owner` dan `logistik` pada `chromium-360` dan `webkit-360`) mencatat `jarak bawah nyata` selisih 9 px saat 117 baris karena pembungkusan legenda `117 berjalan` pada font macOS. Halaman `apps/web/app/head-office/tugas-maintenance/` berada di luar wilayah berkas P176-F dan perlu dicek di CI Linux.
