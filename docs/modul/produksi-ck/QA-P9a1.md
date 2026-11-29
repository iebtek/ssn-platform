# QA P9a1 · Aturan hitung Acuan

| Kriteria | Bukti |
| --- | --- |
| Modal resep dan presisi | Minyak Bawang menghasilkan modal bahan Rp180.000, tambahan Rp18.000, Rp198.000 per batch, dan Rp4.400 per 100 g. Kasus pembagian berulang menjaga pecahan sampai hasil akhir. Hasil nol tidak dibagi. |
| Sumber resep | Tiga tingkat lulus. Resep berputar, tingkat keempat, dan sumber tanpa versi Aktif ditolak. |
| Modal packing dan varian | Botol 150 ml memiliki modal packing Rp3.000 dan modal kemasan jual Rp9.600 pada draf contoh. Harga packing kosong dilaporkan. Nama stok mencantumkan nama packing lengkap. |
| Harga versi | Diganti memakai harga bahan dan packing yang disalin ketika aktif. Aktif dan Draf mengikuti harga terkini. Harga Diganti tanpa salinan tetap kosong. |
| Validasi, versi, dan hapus | Fixture memeriksa nama bahan tanpa harga, alasan, jenis dan kemasan, hasil standar, toleransi awal 5%, peringatan tanpa blokir, salinan Draf, transisi Aktif/Diganti, dan penghapusan berdasar pemakaian. |
| Domain | 54 fixture Acuan lulus. Vitest domain 142 lulus, 2 dilewati dari fixture lama. Cakupan baris Acuan 99,07%, di atas ambang 90%. |
| Cek kode | Typecheck, lint, unit, dan build lulus. |
| Browser | Skenario Acuan dari P8a dan P8h1 lulus 13/13 di Chromium 360 (39,4 detik) dan 13/13 di Chromium 1280 (43,8 detik) pada jalur 1. Tes mencakup nominal contoh, penyimpanan, aktivasi, versi lama, cetak, akses Inventory, dan hapus aman. |

Fixture tersedia di [produksi-acuan.json](../../../packages/domain/fixtures/produksi-acuan.json). Migrasi dan integrasi dengan database fase 2 di luar cakupan. WebKit dijalankan lewat CI. HP dan printer fisik belum diuji.
