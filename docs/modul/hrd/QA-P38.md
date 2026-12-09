# QA P38 · Logistik dan Ambil barang

## 1. Aturan domain

Tes `packages/domain/src/logistik.test.ts` mencakup urutan kedatangan, batas jam, pengecualian rute, GPS kosong, batas radius, persetujuan, umur antrean offline, akhir tanggal ambil, dan penerimaan otomatis.

## 2. Atur rute

14 cek SQL lokal lulus. Cakupan Selasa/Jumat, rute mandiri, Diganti, tambah outlet tanpa mengganti jam, serta akses Owner/Manager dan penolakan Inventory/Logistik. Typecheck lulus. Browser dan tangkapan menunggu rute serta penjaga menu P35.

## 3. CheckPoint

20 cek SQL lokal lulus, mencakup peran, foto wajib, GPS bermasalah, penyebab telat, kedatangan offline yang menggeser urutan, catatan tanpa keterangan di luar jadwal, batas 72 jam, pengiriman berulang, dan persetujuan atomik. Pengujian kamera/GPS HP asli dan pengiriman dari ponsel offline belum dilakukan. Browser dan tangkapan menunggu rute P35.
