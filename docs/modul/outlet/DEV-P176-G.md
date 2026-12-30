# DEV-P176-G · Terima Mutasi Outlet

## Hasil

- Menambah migrasi `20261230080000_p176g_terima_mutasi_outlet.sql` tanpa mengubah migrasi P176-E/F.
- Menambah dokumen, baris, riwayat, idempotensi, RPC daftar/detail/opsi/simpan/aksi/cetak, dan penutupan sisa.
- Final menambah stok tujuan lewat buku stok P176-C, memakai snapshot harga Kirim Mutasi, menutup tugas sekali, dan menerima penerimaan parsial.
- Void membalikkan stok tujuan, menolak sisa yang sudah ditutup, dan tidak membuka tugas bila masih ada penerimaan final atau bukti serah yang sah.
- Kembali menambah stok asal. Hilang/Rusak mencatat sisa tanpa menambah stok.
- `outlet_hapus_bahan` mempertahankan cek Saldo, Resep, PO Outlet, Stok Opname, Stok Terbuang, Kirim Mutasi, dan menambah Terima Mutasi.
- `hrd.outlet_dipakai` mempertahankan semua cek lama dan menambah Terima Mutasi.
- Crew mendapat menu Terima Mutasi untuk outlet aktif dan boleh buat/final/void. Crew tidak mendapat tombol tutup sisa. Finance baca/cetak Final. Logistik dan peran lain ditolak server.
- Menu/ikon, workspaces, Design Hub, P137, P14z, dan spec P176-G sudah diselaraskan.

## Pola yang ditiru

- Daftar dan filter meniru Kirim Mutasi serta Stok Terbuang dengan `TabelCK`, `RentangTanggal`, `ProductFilter`, dan pagination bersama.
- Detail/form meniru Kirim Mutasi dengan `KepalaDetail`, `KartuCatatan`, `TabelGeser`, `BilahAksi`, `DialogHapus`, `DialogVoid`, dan `InputAngka`.
- Cetak meniru pola `TabelCetakPembelian` Kirim Mutasi dengan kop Seblak Ngambek.

## Commit

- `f25954a5` kontrak server, migrasi, dan pgTAP.
- `7909deec` layar, menu, ikon, workspaces, serta tes browser.
- Dokumentasi dan Design Hub ada di commit terakhir cabang ini.

## Sisa untuk PM

- Tes runtime Supabase dan Playwright belum terbukti di worktree ini. CLI Supabase gagal menulis telemetry ke `~/.supabase`, sedangkan Docker socket juga tidak dapat diakses oleh sandbox.
- Tangkapan layar QA belum dibuat karena server lokal tidak dapat dinyalakan.
