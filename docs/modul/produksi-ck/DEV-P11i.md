# DEV P11i · Urutan kunci impor data induk dan Acuan

`ck_impor_awal` masih dipakai dialog impor di Bahan Baku. Dua sesi psql lokal pada skema main `acde6be` mereproduksi `deadlock detected`. Sesi Acuan memegang kunci transaksi Acuan. Sesi impor memegang kunci tulis tabel master, lalu menunggu kunci Acuan saat memproses produk. Saat sesi Acuan mencoba membuat produk, sesi itu menunggu kunci tabel yang masih dipegang impor.

## Peta kunci

| RPC | Urutan pengambilan kunci dan penulisan |
| --- | --- |
| Impor induk `ck_impor_awal` lama | Setelah cek Owner, `SHARE ROW EXCLUSIVE` pada tabel `ck.bahan` → `ck.produk` → `ck.supplier`. Tulis bahan, kategori, satuan, SKU, dan saldo. `ck.simpan_bahan` mengambil kunci tulis tabel sebelum `FOR UPDATE` pada bahan lama. Pada bagian produk, `ck.impor_produk` mengambil kunci Acuan sebelum menulis produk dan saldo. FK memeriksa kategori dan induk produk. Supplier diproses terakhir. |
| Impor resep `ck_impor_resep_draf` | Kunci Acuan → ubah produk → bila perlu buat satuan dan Acuan Packing dengan komposisi → tulis versi Draf, baris, dan riwayat status. FK komposisi merujuk bahan. FK versi merujuk produk dan FK kemasan resep merujuk Acuan Packing. Baris resep merujuk versi lewat FK. Sumber bahan atau produk pada baris resep dicek oleh fungsi, tanpa FK langsung. |
| Acuan Produksi | Buat, simpan, buang Draf, aktifkan, dan arsip mengambil kunci Acuan sebelum penulisan. Buat menulis produk, saldo, dan Draf. Simpan dapat membuat Draf, mengubah produk dan versi, lalu mengganti isi baris/kemasan. Aktifkan mengubah versi lama, menulis varian dan saldo, lalu mengaktifkan versi baru. Hapus/nonaktifkan mengunci baris induk dan varian dengan `FOR UPDATE` terurut ID sebelum mengubah status. |
| Acuan Packing | Atur satuan, simpan, dan hapus mengambil kunci Acuan. Simpan menulis kepala lalu mengganti komposisi dengan FK ke satuan kemasan dan bahan, kemudian menyelaraskan satuan varian yang memakai Acuan. Hapus mengarsipkan kepala setelah memeriksa pemakaian di resep. |

Migrasi `20261201002200` menempatkan `ck.kunci_acuan()` setelah cek Owner dan sebelum ketiga kunci tabel impor. Kunci tabel tetap menjaga keunikan pada jalur impor. Pengambilan ulang kunci oleh `ck.impor_produk` aman di transaksi yang sudah memegangnya. RPC Acuan biasa tetap mengambil kunci yang sudah dipakai sebelumnya. Bila impor dan simpan bertepatan, transaksi kedua menunggu sampai transaksi pertama selesai.

## Cara reproduksi lokal

1. Buka dua sesi psql dengan identitas uji Owner yang berbeda. Mulai transaksi pada setiap sesi. Di sesi A ambil `pg_advisory_xact_lock(20261130,9)` untuk menahan RPC Acuan tepat sebelum penulisan.
2. Di sesi B jalankan `ck_impor_awal` dengan satu bahan, satu produk, dan satu supplier. Tunggu hingga `pg_blocking_pids` memperlihatkan sesi A menahan sesi B.
3. Di sesi A jalankan `ck_acuan_baru`. Pada skema lama PostgreSQL melaporkan siklus tunggu antara `ExclusiveLock` pada kunci Acuan dan `RowExclusiveLock` pada tabel produk. Pada skema baru, sesi A dapat menyimpan. Setelah transaksi A berakhir, sesi B melanjutkan impor.
4. Batalkan transaksi uji untuk membersihkan data. Tes pgTAP memeriksa kunci Acuan sudah dipegang saat impor menulis bahan pertama, lalu memeriksa data impor dan simpan Acuan dalam transaksi yang masih memegang kunci.

## Hasil uji

- Skenario dua sesi pada skema lama menghasilkan deadlock. Sesudah migrasi, Acuan menyimpan produk dan Draf dalam 4,524 ms saat impor menunggu. Impor kemudian membuat ketiga baris.
- Satu panggilan `ck_simpan_draf_resep` biasa tanpa impor bersamaan tercatat 2,999 ms di PostgreSQL lokal. Ini waktu RPC di database, belum mencakup jaringan dan tampilan pada HP 4G.
- Reset jalur 3 dan seluruh pgTAP lulus. Ada 800 cek di 25 berkas, termasuk 6 cek baru P11i.
- Typecheck, lint, unit, dan build lulus. Lint masih mencatat satu peringatan lama P8g3. Browser dan Staging belum diuji karena perubahan hanya di database.
