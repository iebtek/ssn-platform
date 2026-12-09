# QA P38 · Logistik dan Ambil barang

## 1. Aturan domain

Tes `packages/domain/src/logistik.test.ts` mencakup urutan kedatangan, batas jam, pengecualian rute, GPS kosong, batas radius, persetujuan, umur antrean offline, akhir tanggal ambil, dan penerimaan otomatis.

## 2. Atur rute

14 cek SQL lokal lulus. Cakupan Selasa/Jumat, rute mandiri, Diganti, tambah outlet tanpa mengganti jam, serta akses Owner/Manager dan penolakan Inventory/Logistik. Typecheck lulus. Browser dan tangkapan menunggu rute serta penjaga menu P35.

## 3. CheckPoint

20 cek SQL lokal lulus, mencakup peran, foto wajib, GPS bermasalah, penyebab telat, kedatangan offline yang menggeser urutan, catatan tanpa keterangan di luar jadwal, batas 72 jam, pengiriman berulang, dan persetujuan atomik. Pengujian kamera/GPS HP asli dan pengiriman dari ponsel offline belum dilakukan. Browser dan tangkapan menunggu rute P35.

Tindak lanjut peninjau kedua menambah cek SQL untuk pengecualian yang dibuat setelah CheckPoint tercatat. Kasus koneksi kembali di tengah pengiriman dan pemilihan dua foto cepat masih perlu tes browser setelah halaman tersedia.

## 4. Pengambilan dari Faktur

16 cek SQL lulus untuk hari rute, alamat wajib, penolakan peran, rollback transaksi, mempertahankan draf dari payload lama, Final, konfirmasi pembuat, dan penerimaan otomatis.

Tes `p38-pengambilan-faktur.spec.ts` membuka PO, membuat dan memfinalkan Faktur dari Draf, memeriksa pengambilan, melaporkan Tidak bisa diambil dan mengonfirmasi sebagai Purchasing pembuat. Logistik memakai RPC lokal dengan peran Logistik sampai halaman Ambil barang dari P35 tersedia. Langkah Faktur, pembatalan perubahan draf, dan konfirmasi memakai layar aplikasi. Nota memakai mode contoh.

Tes P38 lulus di Chromium 360/1280 dan WebKit 360. Typecheck, lint, unit, dan build lulus. Tes menolak tanggal di luar rute dan alamat kosong, memeriksa isian tetap utuh ketika pemuatan jadwal ditahan selama penyegaran sesi, dan memastikan aksi konfirmasi hilang sebelum data terbaru tiba. Regresi `p4-pembelian`, `alur-pembelian`, dan `p14z3-satuan-faktur` lulus di Chromium 360/1280 dengan 12 tes. Dua skenario peran P14a lulus di Chromium 360/1280 dan WebKit 360 dengan 6 tes.

| Acuan | HP 360 | Laptop 1280 |
|---|---|---|
| `fakturAmbil` | [Pilihan tujuan](qa-screenshot/p38/fakturAmbil-360.png) | [Pilihan tujuan](qa-screenshot/p38/fakturAmbil-1280.png) |
| `fakturAlamat` | [Alamat lain](qa-screenshot/p38/fakturAlamat-360.png) | [Alamat lain](qa-screenshot/p38/fakturAlamat-1280.png) |
| `fakturKonf` | [Konfirmasi](qa-screenshot/p38/fakturKonf-360.png) | [Konfirmasi](qa-screenshot/p38/fakturKonf-1280.png) |

## 5. Ambil barang

19 cek SQL lulus untuk daftar per peran, Draf tersembunyi, status lewat tanggal, konfirmasi beda tanggal, bukti foto/lokasi, koreksi, dan konfirmasi Purchasing. Browser dan tangkapan menunggu halaman P35.

## 7. Hapus Request jemput barang

Chromium 360 dan 1280 menjalankan `area.spec.ts` dan `gaya.spec.ts` dengan 18 lulus. Dua kasus alamat aplikasi lama kosong dilewati karena build pembanding memakai alamat contoh. Tes memeriksa kartu Dashboard, pencarian menu, akses per peran, dan navigasi tiga workspace.

## 8. Retensi foto

Lima cek SQL lulus untuk batas umur, bucket privat, perlindungan berkas yang baru dirujuk, dan akses pekerja. Tiga tes handler dengan HTTP tiruan lulus, mencakup penolakan pemicu, penghapusan hanya pada bucket yang ditentukan, dan sanitasi galat. Jadwal dan penghapusan fisik di lingkungan target belum diuji. Lonceng menunggu P35.

## Ringkasan tahap independen

- Reset Supabase jalur 3 tanpa data awal. Seluruh 2.195 cek SQL lulus, termasuk 75 cek P38.
- Typecheck, lint, unit dan build lulus. Lint memuat dua peringatan pada skrip mockup yang sudah ada.
- Chromium 360 dan 1280 lulus 24 tes. Cakupan navigasi, akses per peran, keseragaman 14 daftar CK dan dua alur Faktur P14z3 per profil. Dua skenario alamat kosong dilewati pada build dengan alamat contoh.
- Layar Logistik serta kartu laporan terbuka masih menunggu rute/menu P35 untuk diuji dan ditangkap di kedua lebar. Kamera, GPS, dan penggunaan offline di HP asli belum diuji.
