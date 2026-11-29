# QA P9k · Hak Acuan Packing

| Kriteria | Bukti |
| --- | --- |
| Inventory membuat dan mengubah | Tes membuat satuan, mengubah namanya, memilihnya di form, menyimpan Packing, lalu mengubah nama dan jumlah komposisi. Detail menunjukkan perubahan yang tersimpan. |
| Inventory dan Hapus | Bilah Lihat berisi Cetak dan Ubah. Bilah Ubah berisi Batal dan Simpan. |
| Owner dan Manager | Kedua peran berhasil membuat, membuka cetakan, dan menghapus Packing yang belum dipakai dari mode Ubah. |
| Cetak dan regresi | Cetak Inventory diuji di P8h1. Tes P8a memastikan Inventory masih melihat modal dan dapat menyimpan Draf Acuan Produksi dengan hak yang sama. |
| P9f | SQL lokal menerima tambah/ubah Packing serta tambah/ubah/hapus satuan belum dipakai untuk Inventory. Hapus Packing ditolak dengan `42501 AKSES_DITOLAK`. Transaksi uji dibatalkan. |
| Cek kode | Typecheck, lint, unit, dan build lulus. |
| Browser | P9k, P8a, dan P8h1 lulus 54/54 pada Chromium 360, Chromium 1280, dan WebKit 360 di jalur 1. |

Tangkapan daftar, Lihat, dan Ubah sebagai Inventory tersedia dalam tema terang pada 360 dan 1280 px. [Tangkapan P9k](qa-screenshot/p9k/)

CI, HP fisik, dan printer fisik belum diuji. Layar masih memakai prototipe, dan SQL P9f diperiksa terpisah.
