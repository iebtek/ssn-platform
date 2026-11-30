# QA P11o — Alur satu hari CK per peran

Supabase lokal jalur 1, tema terang. Akun dan data uji fiktif dibuat untuk setiap skenario. Angka Beranda dihitung sebagai selisih kontribusi skenario agar transaksinya tetap terukur saat pekerja lain menyimpan data.

| Cek | Angka dan perilaku yang dijaga |
| --- | --- |
| Pembelian | PO Menunggu tidak menambah stok. Setelah Faktur Diterima Rp1.040, stok bertambah 100 g tepung dan 20 wadah. |
| Acuan dan Rencana | Manager mengaktifkan resep. Inventory menyimpan Draf dan aktivasi ditolak. Kedua peran menyimpan Rencana satu batch dengan 4 dan 3 kemasan lewat layar. |
| Log dan Inventori | Log terhubung ke Rencana hari ini dan selesai. Satu dari empat kemasan 10 g gagal QC. Stok dua varian menjadi 3 dan 3, modal Rp82 dan Rp162. Stok Terbuang memuat satu kemasan Gagal QC, dengan rujukan Log dan tanpa Void langsung. |
| Nota dan Beranda | Manager menyimpan harga manual Rp150 dan total Rp300. Inventory memakai harga tetap Rp125 dan total Rp250. Penjualan dua kemasan menyisakan satu dan Pergerakan Terjual membuka nota yang benar. Nilai stok berkurang Rp82 setelah QC dan Rp164 setelah penjualan. Void Nota mengembalikan saldo dan selisih penjualan. |
| Harga Produk | Manager dan Inventory melihat modal. Isian harga master tidak tampil dan RPC perubahan ditolak. Harga master tetap Rp125. Harga manual yang ditolak tidak tertulis dalam Nota atau muncul di layar. |

Playwright lulus 18/18 dengan tiga pekerja dalam 5,1 menit. Chromium 360 dan WebKit 360 masing-masing lulus 9/9, tiga pengulangan untuk tiap peran.

Typecheck, lint, unit, dan build lulus. Lint melaporkan peringatan lama dari tes P8g3.

WebKit 360 memakai mesin browser Safari secara lokal. Staging dan iPhone fisik belum diuji. Hak HRD dan Logistik tetap dicakup tes akses yang sudah ada.
