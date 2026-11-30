# DEV P11o — Alur satu hari CK per peran

P11o memakai skenario dan angka pembanding P11l. Setiap pekerja mendapat kode data dan akun baru. Owner menyiapkan master dan harga jual Rp125. Sesi browser dan pemeriksaan server berikutnya memakai akun sesuai skenario. Manager mengaktifkan resep lewat layar. Inventory menyimpan Draf, lalu Owner mengaktifkannya untuk melanjutkan alur.

Rencana hari ini berbagi satu kepala di database. Fixture P11l menambahkan baris produksi uji dengan kunci transaksi. Untuk membuktikan sendiri hak Simpan Rencana, Manager dan Inventory juga menyimpan dan melakukan Void Rencana lewat layar pada tanggal terpisah per pekerja. Hanya alur hari ini yang dilanjutkan sampai Log dan masuk pembanding Beranda hari ini. Hasil Real di Log diisi lewat ketikan dan nilainya diperiksa sebelum menekan Simpan, termasuk di WebKit.

## Hak yang diperiksa

| Aturan | Bukti |
| --- | --- |
| PRD 154 dan 160 | Manager dan Inventory mencatat PO, Faktur, Rencana, Log, Packing, dan Nota Final. Keduanya bisa Void Nota yang sudah final dan saldo kembali. Void Faktur tersedia setelah Faktur Diterima. |
| PRD 169 | Harga dan HPP boleh dibaca oleh Owner, Manager, dan Inventory. Inventory tidak mendapat tombol Acuan Baru dan Aktifkan. Kedua RPC itu mengembalikan HTTP 403, kode `42501` dan pesan `AKSES_DITOLAK`. |
| PRD 199 | Hanya Owner bisa mengubah harga master. Manager dan Inventory melihat harga serta HPP, tanpa isian ubah harga master. RPC menolak perubahan dengan `42501 / AKSES_DITOLAK`. Manager menyimpan harga Nota Rp150 per kemasan dengan harga master tetap Rp125. Inventory mencatat Nota Rp125 per kemasan dan harga kiriman manual ditolak. |
| PRD 203 | Inventory dapat membuka form Ubah Acuan Packing dan tombol Simpan tersedia. Tombol Hapus tidak tampil dan RPC hapus mengembalikan `42501 / AKSES_DITOLAK`. |
| Gagal QC | Stok Terbuang otomatis hanya dapat dibatalkan lewat Log yang membuatnya. Detail Stok Terbuang tidak menampilkan Void langsung dan RPC Void langsung menolak. |

Matriks `tests/akses-peran-ck.spec.ts` juga membuktikan HRD dan Logistik ditolak di halaman, RPC, dan view. Cakupan P11o memakai tiga peran CK.

## Sisa untuk PM

Batas hak sesuai PRD pada skenario ini. Dua penolakan memakai kode PostgreSQL `P0001` (HTTP 400), yaitu percobaan Inventory mengganti harga Nota dan Void langsung Stok Terbuang Gagal QC untuk semua peran. Keduanya punya pesan khusus dan ditolak tanpa transaksi. Tes mengunci kontrak yang berlaku sekarang. Keputusan menyeragamkan kode galat di luar P11o.
