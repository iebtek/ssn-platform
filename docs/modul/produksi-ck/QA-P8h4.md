# QA P8h4 — Hak ubah harga jual

| Kriteria | Bukti |
| --- | --- |
| Harga Produk hanya bisa diubah Owner | Tes P8h4 mengubah harga, menyimpan, dan memuat ulang sebagai Owner. Manager dan Inventory melihat nominal yang sama dengan data contoh tanpa isian atau tombol ubah. |
| Harga baris Nota bisa diubah Owner dan Manager | Tes P8h4 memeriksa harga awal, perubahan subtotal, dan harga yang tetap tersimpan setelah draf dibuka kembali. |
| Harga baris Nota baca saja untuk Inventory | Tes P8h4 memeriksa nominal master, subtotal setelah jumlah diubah, serta pesan saat barang tanpa harga menghalangi final. P8c menguji draf sampai Void sebagai Inventory. |
| Harga master menjadi harga awal Nota | P8f menyimpan perubahan master sebagai Owner lalu membuka Nota dalam sesi tab yang sama sebagai Manager. |
| Tampilan HP dan laptop | Tes P8h4 membandingkan lebar halaman dengan lebar layar. [Tangkapan 360 dan 1280 px](qa-screenshot/p8h4/). |

Penyesuaian tes lama mencakup `p8c-prototipe.spec.ts`, `p8f-penjualan.spec.ts`, dan `p8g3-kelompok-wa.spec.ts`.

Pengujian mencakup prototipe lokal. Aturan database fase 2, perangkat fisik, dan CI belum diuji.

Typecheck, lint, unit test, dan build lolos. Keempat spec di Chromium 360 lolos 16/16. Enam cek peran P8h4 di Chromium 1280 juga lolos. Percobaan awal tes Pembeli gagal karena tiga migrasi repo tertinggal di jalur 2. Seluruh spec 360 lolos setelah migrasi lokal diterapkan tanpa reset.
