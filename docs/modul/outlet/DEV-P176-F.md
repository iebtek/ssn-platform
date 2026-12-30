# DEV P176-F · Kirim Mutasi Outlet

## Hasil

- Menambah dokumen `Kirim Mutasi` dengan status Draf, Final, dan Void.
- Server memvalidasi outlet asal/tujuan, outlet Tutup, bahan yang berlaku di kedua outlet, satuan, konversi, jumlah, revisi, dan peran.
- Draf tidak menulis kartu atau saldo. Final mengambil snapshot harga modal yang bisa kosong, menulis gerakan `Kirim Mutasi` pada tanggal dokumen, lalu membuat satu tugas Logistik versi P139. Jika rute berikutnya tidak tersedia, tugas diberi `perlu_atur_ulang`.
- Void memakai tanggal asal dan fungsi buku stok P176-C untuk membalik gerakan serta jejak Telat Input. Tugas terbuka dibatalkan dalam transaksi yang sama.
- Simpan dan aksi memakai `permintaan` per akun untuk menghindari penulisan ganda.
- Baris menyimpan nama, SKU, satuan, konversi, jumlah dasar, dan snapshot harga modal. Harga kosong tetap `null`.
- Menu Outlet menampilkan Kirim Mutasi untuk Owner, Manager, Purchasing, dan Finance. Crew tetap dapat membaca Inventori Stok dan Stok Opname, tetapi tidak mendapat menu atau rute Kirim Mutasi.
- Gerbang halaman dan server menolak Crew untuk daftar, opsi, detail, simpan, aksi, dan cetak. Finance tetap dapat membaca dan mencetak Final, tetapi ditolak untuk simpan dan Void.
- Koreksi CI #52653110941 mengambil SKU PO Outlet dari `outlet.bahan.sku` melalui `bahan_id`. `outlet.purchase_order_baris` tidak diubah.
- Audit rujukan kolom migrasi mencakup `ck.purchase_order_baris`, `outlet.purchase_order_baris`, `outlet.kirim_mutasi_baris`, `hrd.ambil_barang`, `hrd.outlet`, `outlet.bahan`, `outlet.bahan_satuan`, `outlet.bahan_outlet`, dan `outlet.stok_saldo`. Fungsi Ambil Barang memakai alias kolom pada semua sumber CK, PO Outlet, Kirim Mutasi, Faktur, Titipan, dan Nota agar perilaku PO tetap sama seperti `main`.

## Pola yang ditiru

- Daftar meniru **Stok Opname Outlet** dan **Purchase Order Outlet** dengan `TabelCK`, `AksiBaris`, `Status` sebelum `Aksi`, dan pagination dari komponen bersama.
- Formulir meniru **Stok Opname Outlet** dengan `KepalaDetail`, `BilahAksi`, `useBatalUbah`, `DialogHapus`, `DialogVoid`, `KartuCatatan`, `InputAngka`, dan pemilih bersama.
- Tabel barang memakai `TabelGeser` seperti **Purchase Order Outlet**. SKU tampil di bawah nama barang.
- Tugas Logistik memakai sumber dokumen P139 dan `hrd.ambil_barang`, bukan tabel tugas baru.

## Berkas

- `supabase/migrations/20261230010000_p176f_kirim_mutasi_outlet.sql`
- `supabase/tests/p176f_kirim_mutasi.test.sql`
- `apps/web/app/outlet/kirim-mutasi/data.ts`
- `apps/web/app/outlet/kirim-mutasi/page.tsx`
- `apps/web/app/gaya/workspaces.ts`, `apps/web/app/gaya/workspaces.test.mjs`

## Keputusan kecil

- Nomor memakai bentuk `KM-<asal>-<YYMM>-<urut>` dengan penghitung atomik per outlet asal dan bulan, mengikuti pola nomor PO/Opname Outlet.
- Rute otomatis memakai `hrd.rute_ambil_berikutnya`. Saat tidak ada rute, tugas tetap dibuat dan ditandai perlu diatur ulang agar Final fisik tidak gagal hanya karena jadwal Logistik.
- Tugas Kirim Mutasi masuk sebagai sumber PO-like pada `hrd.dokumen_ambil` agar status dan pembacaan barang mengikuti P139.

## Sisa untuk PM

- P176-G Terima Mutasi belum dibuat di cabang ini. Void Kirim Mutasi hanya menahan tabel `outlet.terima_mutasi` bila tabel tersebut sudah tersedia.
- Cetak Kirim Mutasi memakai `window.print` sederhana dan belum memakai kop A4 Outlet bersama. Ini perlu diselaraskan saat pola cetak P176-G atau acuan cetak Outlet tersedia.
- Panggilan RPC P139 yang memperlakukan `po_id` sebagai sumber PO diperbarui melalui blok migrasi. Regresi penuh semua fungsi P139 perlu dijalankan di CI.
- Runtime Supabase dan pgTAP belum dijalankan karena slot migrasi masih dipakai C#1.
