# DEV P11l — Alur satu hari CK

Spec memakai akun Owner fiktif dan kode unik per pengulangan. Fixture membuat master, Acuan Packing, dan resep Draf lewat RPC Supabase lokal. Resep diaktifkan sesudah Faktur diterima supaya modal tepung dan wadah benar-benar berasal dari Faktur. PO, Faktur, pencatatan masak, packing dengan foto dan Gagal QC, penyelesaian Log, serta Nota Final dijalankan lewat layar.

Rencana punya satu kepala untuk setiap tanggal. Fixture menambahkan baris produk uji ke Rencana hari ini di bawah kunci transaksi produksi. Bila kepala sudah ditutup, fixture lokal mengaktifkannya kembali untuk menambah baris baru dan membiarkan aplikasi menghitung status lagi saat Log selesai. Baris produk skenario lain tidak ditimpa. Playwright mencari barisnya melalui pagination Rencana, mengecek jumlah batch dan kemasan, lalu memastikan Log yang selesai merujuk ke ID baris tersebut.

Beranda dibuka di browser dan angka kartu dibandingkan dengan respons Supabase yang diterima browser. Untuk mengukur kontribusi skenario, tes mengambil angka global dan mengurangkan stok dan penjualan milik skenario lain dalam satu snapshot database. Dengan begitu selisih tetap tepat ketika pengulangan lain menyimpan transaksi bersamaan. Hanya fixture lokal yang memakai akses SQL langsung.

HPP curah dihitung dari 80 g × Rp10 ÷ 100 g = Rp8/g. Satu wadah Rp2 membuat modal kemasan 10 g = Rp82 dan kemasan 20 g = Rp162. Produksi memindahkan nilai stok dari bahan ke produk. Nilai stok berkurang Rp82 ketika satu kemasan gagal QC, lalu Rp164 ketika dua kemasan dijual.
