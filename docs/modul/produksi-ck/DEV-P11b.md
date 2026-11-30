# DEV P11b · Database Penjualan dan Harga Produk

## Kontrak untuk P11e

Semua RPC menerima argumen bernama `data` berisi JSON. ID contoh disingkat sebagai `<UUID>`. Kuantitas dan harga dikirim sebagai angka tanpa format tampilan.

| RPC | Contoh `data` | Contoh hasil |
| --- | --- | --- |
| `ck_ubah_harga_jual` | `{"baris":[{"jenis_item":"bahan","item_id":"<UUID>","harga":12000}]}` | `{"baris":[{"jenis_item":"bahan","item_id":"<UUID>","harga":12000}]}` |
| `ck_simpan_penjualan` | `{"tanggal":"2026-12-03","pembeli_id":"<UUID>","catatan":"Uji","baris":[{"jenis_item":"bahan","item_id":"<UUID>","qty":2}]}` | `{"id":"<UUID>","nomor":"PJ-20261203-001","status":"Draf","total":24000,"harga_diperbarui":[],"peringatan":[]}` |
| `ck_final_penjualan` | `{"id":"<UUID>"}` | `{"id":"<UUID>","nomor":"PJ-20261203-001","status":"Final","total":26000,"harga_diperbarui":[{"jenis_item":"bahan","item_id":"<UUID>","barang":"Barang Uji","lama":12000,"baru":13000}],"peringatan":[]}` |
| `ck_void_penjualan` | `{"id":"<UUID>","alasan_void":"Koreksi Nota"}` | `{"id":"<UUID>","nomor":"PJ-20261203-001","status":"Void"}` |
| `ck_hapus_penjualan_draf` | `{"id":"<UUID>"}` | `{"id":"<UUID>"}` |

- Master menerima satu baris langsung atau daftar `baris` dan hanya dapat ditulis Owner. `harga: null` mengosongkan master. Trigger mencatat perubahan nilai, termasuk pengosongan, ke riwayat tambah-saja.
- Simpan mengubah Draf bila ada `id`. Final menerima `id` saja untuk memfinalkan Draf tersimpan, `id` bersama perubahan terakhir, atau payload lengkap tanpa `id`. Bila `baris` dikirim, daftar tersebut mengganti daftar lama. Satu barang muncul paling banyak sekali. Satuan jual tetap seperti prototipe, yaitu satuan dasar bahan atau satu kemasan Varian. Bila satuan dikirim, nilainya harus cocok dengan katalog. Konversi dibekukan sebagai 1. Nilai yang dibulatkan ke rupiah penuh adalah subtotal per baris.
- Sesuai jawaban PM, skema §1/§9.3 dibaca sesuai P9a3. Saat Simpan dan Final, harga otomatis diambil dari master server. Field `harga` pada baris otomatis hanya membantu mendeteksi harga lama untuk `harga_diperbarui`. Baris manual memakai `harga_diubah: true` dan `harga`. Owner atau Manager boleh menetapkannya saat master kosong. Inventory hanya bisa meneruskan override yang sudah sah di Draf, dengan harga dan pelaku asli dari database. Snapshot master dan harga Nota membeku saat Final.
- Final mengembalikan `peringatan` per barang minus dengan `jenis_item`, `item_id`, `barang`, `tanggal`, `satuan`, `jumlah_diminta`, `saldo_sebelum`, `saldo_sesudah`, dan `kurang`. Buku stok mempertahankan patokan Telat Input dan konvensi saldo awal fase 1. Nota sebelum Tanggal Mulai Stok tidak mencatat mutasi. Void membalik peristiwa Final yang benar-benar tercatat pada tanggal Nota.
- Pembeli baru atau pengganti harus aktif. Draf yang sudah memilih pembeli boleh diteruskan bila pembeli itu kemudian dinonaktifkan, mengikuti prototipe. Nama dan telepon pembeli serta nama barang disalin untuk Nota. Produk induk maupun varian yang sudah dipakai dalam Nota dilindungi saat Hapus Produk.

## View baca

| View | Pemakaian |
| --- | --- |
| `ck_harga_produk` | Satu baris per barang jual. `kelompok_id`, `kelompok_nama`, `nama_varian`, kategori induk, dan `jumlah_kelompok` membentuk baris induk dan varian. `jenis_item=bahan` masuk kelompok Bahan Baku paling akhir. `stok_ck`, `harga_jual`, `harga_modal`, `margin`, dan `margin_persen` adalah nilai per satuan jual, kecuali stok yang menyatakan jumlah unit. Modal dan margin mengikuti izin harga. |
| `ck_penjualan` | Daftar kepala Nota dan snapshot pembeli, `barang text[]` terurut sesuai Nota, `total_barang` jumlah baris, serta metadata Final dan Void. |
| `ck_penjualan_baris` | Filter `penjualan_id` dan urutkan `urutan` untuk rincian, termasuk `harga_jual_master`, `harga`, `subtotal`, `harga_diubah`, dan `harga_diubah_oleh`. Riwayat status memakai `ck_riwayat_status` dengan jenis dokumen `PJ`. |

## Sisa untuk PM

P11e menyambungkan layar dan menampilkan informasi refresh harga serta peringatan. P11f menyambungkan kolom Terjual dan tautan Nota di Inventori Stok.
