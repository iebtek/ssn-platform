# DEV P9y — Void Log tampil dan Void Rencana lebih jelas

Log Produksi memakai filter kosong yang sama dengan daftar Rencana Produksi. Semua status masuk daftar. Saat filter dipilih, hanya status yang dipilih tampil. Lencana Void pada daftar Log mengikuti komponen Status dari detail Rencana.

Void Rencana memakai dialog dan alur penyimpanan prototipe yang sudah ada. Untuk pembatalan sebagian, teks memakai jumlah dan nama produk tersimpan yang belum dimasak serta yang sudah punya Log masak. Baris yang dibatalkan tetap tersedia di detail dalam keadaan baca saja dengan lencana Void. Perhitungan kebutuhan dan ringkasan untuk Rencana yang masih aktif memakai produk tersisa. Rencana yang seluruhnya Void masih menampilkan rincian historisnya. Tombol Void hanya tampil bila ada produk tersimpan yang belum dimasak.

Daftar Rencana sudah menghitung status dari produk aktif, sehingga rumusnya dipertahankan. Fixture domain menambah kasus satu produk aktif yang masih dimasak dan satu produk aktif yang Log-nya selesai. Regresi Rencana juga membuktikan status Berjalan beralih ke Selesai setelah Log yang tersisa selesai.

| Menu | Bukti baris Void tanpa filter |
| --- | --- |
| Log Produksi | Wonton dari data contoh, diperiksa penjaga keseragaman. |
| Penjualan ke Outlet | Nota contoh `PJ-20261128-001`, diperiksa penjaga keseragaman. |
| Rencana Produksi | Data bawaan belum memiliki baris Void. Tes P9y membuat rencana contoh di sesi browser, mem-void seluruhnya, lalu memeriksa daftar tanpa filter. |
| Purchase Order, Faktur Pembelian, Stok Opname, Stok Terbuang | Fixture awal repo tidak menjamin baris Void. Skenario transaksi masing-masing membuat data lokal sendiri. |

## Sisa untuk PM

Tinjauan Owner di pratinjau dan penyatuan dengan P9x saat dialog bersama masuk. P9y hanya mengubah isi dan logika dialog Rencana.
