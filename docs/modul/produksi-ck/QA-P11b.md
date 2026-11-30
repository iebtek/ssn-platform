# QA P11b · Database Penjualan dan Harga Produk

| Kriteria | Hasil |
| --- | --- |
| Reset database dari basis kosong | Lulus pada jalur 3 setelah rebase ke P11a `cc61125`. Migrasi dasar `20261201000100`–`20261201000600` berjalan sebelum migrasi P11b `20261201001000`–`20261201001300`. |
| Hak per peran | Owner dapat mengubah master. Manager dan Inventory ditolak. Inventory dapat membaca harga, menyimpan Draf, memfinalkan, dan Void. Peran luar CK tidak dapat membaca atau menulis Penjualan. Anon tidak diberi hak membaca view Nota. |
| Aturan harga P9a3 | Draf dan Final menyegarkan harga otomatis. Inventory ditolak saat mencoba membuat atau mengganti harga manual. Harga manual Manager tanpa master bisa diteruskan Inventory dengan pelaku asli. Snapshot Final bertahan saat master berubah. Subtotal dibulatkan per baris. |
| Katalog dan rincian | Varian dikelompokkan per induk. Bahan jual masuk katalog, sementara Sub Produk, produk belum dikemas, dan bahan tanpa tanda jual dikecualikan. View Nota mengembalikan nama barang dalam array dan total baris. |
| Final, Void, dan Hapus Draf | Final mengurangi saldo bahan atau unit Varian dan menulis Terjual. Stok minus memberi peringatan berangka. Void membalik pada tanggal asli. Final ulang dan Hapus Nota Final ditolak. Hapus Draf mengikuti hak PO. |
| Pembeli dan Produk | Nota baru menolak Pembeli nonaktif. Pembeli terpakai dilindungi RPC dan FK. Snapshot Final bertahan setelah nama atau telepon Pembeli diubah. Draf yang memakai Varian mencegah induknya dihapus. |
| Telat Input | Tanggal sama dengan atau sebelum opname menulis penyesuaian di tanggal opname. Void menghitung ulang. Nota sebelum Tanggal Mulai Stok dapat difinalkan dan di-Void tanpa mutasi. |
| Riwayat Harga Jual | Trigger mencatat perubahan nyata dan menolak perubahan baris riwayat. |

Seluruh pgTAP lulus dengan **750 pemeriksaan dari 22 berkas**, termasuk 59 pemeriksaan P11b. Tes unit menjalankan dan meluluskan fixture `packages/domain/fixtures/penjualan.json`. Typecheck, lint, dan build lulus. Lint mencatat satu peringatan lama di spec P8g3.

Layar masih menggunakan prototipe sampai P11e. Integrasi layar, uji browser, dan Staging belum diperiksa.
