# P7s · Waktu muat detail Stok Opname

Di worktree terpisah pada `origin/main` (`a115a39`), WebKit 360 gagal menemukan isian satuan saat layar masih menampilkan “Memuat dokumen…”. Pengujian ulang dengan rekaman jaringan berhasil menyelesaikan alur dalam 53,5 detik dan memperlihatkan letak hambatannya.

Pada buka detail pertama, permintaan baris Opname selesai dengan HTTP 200 dalam 15 ms. Layar masih menunggu katalog. Sembilan halaman satuan bahan dimuat berurutan, masing-masing 462–519 ms. Total durasi respons satuan pada pembukaan tersebut sekitar 4,3 detik, di luar waktu pemuatan halaman dan langkah lain. Tidak ada galat JavaScript di rekaman.

Katalog stok dulu meminta `harga_beli`, sehingga tampilan database mengevaluasi izin harga untuk tiap baris. Layar ini hanya memakai satuan dan konversinya. Katalog sekarang mengambil kolom yang dipakai dan mengelompokkan satuan berdasarkan ID bahan dalam satu lintasan. Permintaan modal di Detail Stok tetap memakai kontrol akses yang sama. Tes memeriksa permintaan jaringan dan isian detail Opname yang memakai satuan sak, kg, dan g.

Rekaman sesudah perubahan pada jalur lokal yang sama menunjukkan sembilan respons satuan dalam 7–27 ms per halaman, sekitar 116 ms total. Satu alur stok dengan rekaman jaringan selesai dalam 7,4 detik.

Pemuatan berat tersebut bisa mengenai peramban lain karena berasal dari query. Kemunculannya di Safari iPhone fisik belum diuji. Worktree diagnostik sementara sudah dihapus.
