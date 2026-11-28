# QA P7s · Detail Stok Opname

| Pemeriksaan | Hasil |
| --- | --- |
| Main murni, WebKit 360 | Percobaan pertama gagal saat detail masih menampilkan “Memuat dokumen…”. Percobaan dengan rekaman jaringan lulus dan memperlihatkan sembilan permintaan satuan berurutan yang masing-masing membutuhkan sekitar setengah detik. |
| Pemeriksaan kode | Typecheck, lint, unit dan build lokal lulus. Suite domain mencatat 88 lulus dan 2 dilewati. |
| WebKit 360 | `alur-stok.spec.ts` lulus 3/3 dan `p5-stok.spec.ts` lulus 9/9. Empat skenario × tiga, tanpa retry. |
| Chromium 360 dan 1280 | Kedua spec lulus 4/4 di masing-masing proyek, tanpa retry. |
| Regresi Opname | Tes memeriksa katalog meminta konversi tanpa kolom harga beli, lalu detail menampilkan sak, kg dan g serta jumlah yang tersimpan. Alur juga memeriksa hitungan stok dan harga modal yang tetap tersedia di Detail Stok. |

Rincian pemuatan ada di [DEV-P7s.md](DEV-P7s.md). Perubahan hanya pada sumber data katalog sehingga tampilan dan tangkapan layar tetap. Safari iPhone fisik dan Staging belum diuji. CI GitHub tidak dijalankan.
