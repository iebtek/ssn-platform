# DEV P21l — Stabilkan tes P9z dan P11l

## Diagnosis

| Tes | Bukti | Perubahan tes |
| --- | --- | --- |
| P9z · centang Bisa dijual ke Outlet | CI main `48021500925` percobaan 1 di WebKit dan CI P21k `48041575558` percobaan 4 di Chromium gagal pada asersi yang sama. Locator melaporkan elemen tidak ditemukan. Kedua snapshot kegagalan Chromium masih menunjukkan **Memuat dokumen…**. Kode form menunggu pembacaan data harga, satuan, dan saldo sebelum memasang checkbox. | Klik Ubah pada baris bahan yang ditemukan. Tunggu respons saldo bahan, akhir indikator muat, dan nama bahan yang sesuai sebelum membaca checkbox. Asersi centang dan pemeriksaan kedua katalog tetap ada. |
| P11l · simpan packing dengan satu kemasan Tidak layak | WebKit percobaan 4 pada CI P21k menyimpan packing dan foto, tetapi tabel memperlihatkan 3 Layak, 0 Tidak layak untuk kemasan kecil. Pesan **Packing ke-1 tersimpan.** tampil tanpa tambahan **Tidak layak**. Tes lama langsung mengandalkan `fill()` pada input angka terkontrol tanpa memeriksa bahwa nilai masuk ke state. Snapshot tidak menunjukkan tahap persis ketika input angka hilang. | Gunakan peristiwa tombol seperti ketikan pengguna. Periksa angka setelah berpindah ke Catatan dan setelah foto selesai diproses. Saat menyimpan, cek isi permintaan dan respons RPC. Pesan sukses, kuantitas Stok Terbuang, saldo, dan modal tetap diperiksa. |

Log kedua run dan snapshot `error-context.md` dari runner CI diperiksa. Run tersebut tidak menyimpan berkas trace Playwright. Perbaikan hanya di dua spec, dengan waktu tunggu dan retry bawaan tetap.
