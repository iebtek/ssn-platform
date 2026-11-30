# DEV P9z · Bahan Baku untuk Outlet

- Migrasi `20261129000400` menambahkan `ck.bahan.bisa_dijual` dengan bawaan `false` dan menambahnya di view `public.ck_bahan`. View tetap menyembunyikan bahan terhapus dan mengikuti izin CK serta izin harga lama.
- RPC publik `ck_simpan_bahan` tetap mengembalikan ID bahan. Fungsi internal memakai versi terbaru dari `20261127000300_ck_batas_nama.sql` agar validasi nama dan impor lama tetap berlaku. Simpan baru tanpa nilai memakai `false`. Ubah dan impor tanpa nilai mempertahankan tanda yang ada. Mengirim `false` menghapus centang.
- Form Bahan Baku memakai checkbox native seperti [Jadwal Bahan Baku](../../../apps/web/app/central-kitchen/bahan-baku/jadwal.tsx#L113) dan komponen Field yang sudah dipakai di [form Stok Opname](../../../apps/web/app/central-kitchen/stok-opname/konfirmasi-stok.tsx#L54). Database pra-migrasi memakai pembacaan lama untuk Bahan Baku. Centang dinonaktifkan sampai kolom tersedia.
- Harga Produk dan Atur Barang di Penjualan memakai katalog yang sama. Katalog membaca bahan aktif yang dicentang, dengan satuan dasar dan saldo yang sudah ada. Harga modal mengikuti izin database. Barang asli digabung dengan barang contoh pada kelompok terakhir **Bahan Baku**. Bila pembacaan gagal, kerangka dan data contoh tetap tampil dengan pesan Indonesia dan tombol Coba lagi, mengikuti pola Beranda.
- Lencana Prototipe meniru [Rencana Produksi](../../../apps/web/app/central-kitchen/rencana-produksi/tampilan.tsx#L14). Harga jual dan nota tetap memakai sesi browser. Baris yang memakai bahan asli menyimpan salinan nama, satuan, dan saldo untuk dibaca ulang bila tanda bahan dilepas. Sumber barang untuk cetak mengambil salinan dari nota dalam sesi. Harga modal dari database tidak disalin ke nota.

## Sisa untuk PM

- Tambahkan kolom opsional **Dijual ke Outlet** (Ya/—) setelah koordinasi komponen daftar dengan P9x. PM menunda kolom daftar pada putaran P9z.
- Skema fase 2 bagian `ck.bahan` sudah dikerjakan. Migrasi P9f/P9l perlu memakai kolom ini saat diintegrasikan.
- Staging menerima migrasi lewat `main` setelah merge. Bukti sebelum merge memakai tangkapan dari jalur lokal 3.
