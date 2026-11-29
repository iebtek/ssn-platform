# QA P9a3 — Rencana Produksi dan Penjualan

| Kriteria | Bukti |
| --- | --- |
| Rencana dan penguncian Log | Fixture menguji tanggal lalu, batch nol/pecahan, PIC 40/41 karakter, jenis dan versi produk, Draf/Aktif/Selesai, serta Log Draf, Tersimpan dan Void. |
| Packing dan kebutuhan bahan | Fixture menguji kapasitas pas/melebihi, jumlah kosong, Sub Produk tanpa packing, penjumlahan kebutuhan dari beberapa baris, komposisi packing, stok CK dan kekurangan. |
| Hak dan pembaruan Harga Jual | Fixture menguji Owner/Manager/Inventory, adopsi harga master terbaru saat Simpan dan Final, pesan pembaruan berisi barang/lama/baru, harga manual tanpa master untuk Manager, serta penolakan tanpa harga bagi Inventory. |
| Nota dan stok | Fixture menguji subtotal nol dan pecahan, total nota contoh Rp615.000, mutasi Terjual Final, peringatan 10 − 15 = −5 dan Void yang mengembalikan saldo. |

Sebanyak 75 fixture P9a3 lulus. Cakupan baris modul Penjualan dan Rencana masing-masing 100%. Suite domain bawaan lulus dengan cakupan 90,02%. Typecheck, lint, unit test, dan build lulus.

Chromium 360 lulus 15/15 skenario dan Chromium 1280 lulus 15/15 di jalur 3. Regresi mencakup Rencana sampai Log selesai, Nota dari draf sampai Void, harga manual Manager dengan master kosong, izin Owner/Manager/Inventory, dan pengecekan lebar halaman 360 px dari spec lama.

Saat menjalankan berkas campuran di Chromium 360, pengujian Faktur U29/U32 kehabisan waktu menunggu nomor dokumen dan pengujian PO WhatsApp kehabisan waktu menunggu tombol Ubah. Kedua skenario di luar wilayah P9a3 dan dicatat terpisah dari regresi Rencana, Penjualan, dan Harga Produk.

Browser memakai spec yang sudah ada. Tidak ada perubahan susunan tampilan atau tangkapan baru. Migrasi fase 2, Staging, perangkat fisik, dan WebKit akan diverifikasi pada tahap masing-masing.
