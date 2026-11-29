# DEV P9a3 — Rencana Produksi, Harga Produk, dan Penjualan

## Rencana Produksi

- `validasiRencana` menolak tanggal lampau, pilihan selain Produk/Sub Produk dengan versi Aktif, batch di bawah satu atau pecahan, PIC kosong atau lebih dari 40 karakter, serta kemasan asing, pecahan, atau melampaui hasil standar. Sub Produk tidak punya kemasan jual.
- `hasilStandarRencana`, `isiKemasanRencana`, `sisaPackingRencana`, dan `jumlahRencana` menghitung kebutuhan dan hasil dengan Fraction. `kebutuhanBahanRencana` menjumlahkan resep satu tingkat dan komposisi packing dalam dua kelompok beserta stok dan kekurangan. Adonan Wonton tetap dihitung sebagai stok tersendiri. Data contoh komposisi packing memakai satu unit per komponen.
- `statusRencanaProduksi` memberi Draf, Aktif, atau Selesai ketika seluruh Log yang dibutuhkan sudah Selesai. `rencanaTerkunci` hanya mengunci bila Log Tersimpan. Prototipe menyimpan Log langsung dan tetap memakai label daftar Direncanakan, Berjalan, Selesai, dan Void. Form dan cetak memakai hitungan kebutuhan yang sama.

## Harga Produk dan Penjualan

- `bolehDijual` membatasi barang ke varian kemasan jual dan bahan yang ditandai bisa dijual. `bolehUbahHargaJual` membatasi master ke Owner. `bolehUbahHargaBaris` mengizinkan Owner dan Manager mengubah harga Nota.
- Keputusan PM P9a3. `siapkanPenjualan` menyegarkan baris otomatis saat Simpan atau Final dari Harga Produk terkini. Jika berbeda, fungsi mengembalikan ID barang, harga lama, dan harga baru untuk pesan “Harga diperbarui”. Final membekukan harga master dan harga Nota. Nama bidang prototipe `hargaAwal` menyimpan snapshot master dan `hargaDiubah` menandai harga manual.
- Owner/Manager boleh memberi harga manual saat Harga Produk kosong. Inventory tidak bisa membuat atau mengubah harga manual. Harga manual yang sudah sah pada draf tetap dipertahankan saat Inventory meneruskannya tanpa mengubah harga. Final Inventory tanpa harga ditolak dengan pesan yang meminta Owner mengisi Harga Produk. Perilaku refresh ini menggantikan snapshot harga otomatis sejak barang ditambahkan pada prototipe P8h4.
- `subtotalPenjualan` menghitung jumlah × harga dengan Fraction, membulatkan tiap subtotal ke rupiah penuh, lalu `totalPenjualan` menjumlahkannya sesuai Nota lama. `marginPenjualan` menghitung nominal dan persentase. `mutasiPenjualan` menerima kuantitas dalam satuan dasar, menghasilkan mutasi Terjual bertanda negatif untuk Final dan sebaliknya untuk Void, serta peringatan saldo minus. `saldoPenjualan` memakai mutasi itu untuk saldo sesi contoh.
- Dua fixture JSON memakai format P2a dengan rujukan PRD dan dijalankan sebagai tes domain. P9a3 menguji cakupan per berkas secara tersendiri karena laporan cakupan P2a hanya menjalankan fixture fase 1 dan mencakup beberapa berkas di akar `src`. Saat penggabungan P9a, rangkaian cakupan gabungan perlu ikut memuat fixture modul fase 2.
