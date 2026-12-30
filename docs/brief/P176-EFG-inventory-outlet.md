# P176-E/F/G · Stok Terbuang dan Mutasi Outlet

**Tujuan:** mencatat barang terbuang dan perpindahan antar-outlet dengan saldo, harga, tugas pengantaran, hak peran, dan jejak audit yang konsisten.

## Batas
Tidak mengubah Production, data asli, pembayaran, akun, hak infrastruktur, atau menu di luar tiga alur ini. Gunakan data sintetis dan lingkungan uji.

## Hak dan integritas bersama
- Crew hanya mengelola alur yang sah untuk outletnya; Purchasing/Manager/Owner menjalankan keputusan sesuai status dan matriks akses; Finance baca/cetak saja; Logistik hanya melihat data pengantaran yang diperlukan.
- Server tetap memeriksa hak, outlet, status, tanggal, dan saldo. Aksi ulang atau dua penulisan bersamaan tidak boleh menggandakan saldo, nilai, atau tugas.
- Draf, Batal, dan kegagalan tidak mengubah stok. Konversi satuan dilakukan di server. Tampilkan galat per baris tanpa kehilangan isian.
- Tabel memakai komponen bersama, Status di kanan sebelum Aksi, tabel HP melebar mendatar, dan bukti 360 px/laptop 1280 px terang/gelap.

## P176-E · Stok Terbuang
Draf → Menunggu persetujuan → Disetujui atau Ditolak. Penolakan menyimpan alasan dan riwayat. Revisi ditolak menjadi draf baru yang tidak dapat dihapus. Stok berkurang tepat sekali hanya setelah Disetujui pada tanggal dokumen; cek saldo saat ajukan dan setujui, termasuk saldo setelah tanggal dokumen. Void yang sah beralasan, berjejak, dan membalikkan gerakan. Cetak hanya Disetujui untuk pembaca berhak.

## P176-F · Kirim Mutasi
Draf tidak mengurangi saldo atau membuat tugas. Asal dan outlet tujuan tervalidasi; saat mengedit Draf, perubahan ruang outlet ditahan sampai Simpan/Batal. SKU tampil di bawah nama. Final mengurangi saldo asal tepat sekali, menolak minus historis, membuat satu tugas pengantaran atau satu tugas Perlu atur ulang bila rute belum ada. Snapshot harga modal diambil saat Final; kosong bukan nol dan tidak menghalangi alur fisik. Void ditahan oleh Draf Terima, Terima sah, atau sisa tertutup; pembalikan memakai tanggal asal dan jejak Telat Input. Cetak hanya Final yang berlaku.

## P176-G · Terima Mutasi
Terima hanya kiriman Final untuk outlet tujuan dan tidak boleh melebihi sisa. Penerimaan Final pertama menutup tugas pengantaran tepat sekali, sisa tetap dipantau. Outlet yang sudah Tutup tetap boleh menerima kiriman yang sudah Final sebelum ditutup. Void hanya membuka tugas bila tidak ada penerimaan sah atau bukti serah; setelah sisa ditutup, Void dilarang dan koreksi lewat Opname. Void ditolak bila membuat saldo tujuan minus. Kembali menambah saldo asal memakai snapshot harga; Hilang/Rusak tidak menambah saldo dan mencatat alasan.

## Bacaan, tes, dan bukti
Baca brief P176-C, aturan stok/harga, alur Pengantaran, komponen tabel dan acuan layar tiga alur. Petakan pemakai kartu stok dan aksi per status sebelum menulis. Uji Draf/Ajukan/Tolak/Setujui, pengajuan ganda, stok berubah, stok minus, satuan, cetak, Void, harga kosong/terlambat, dua penerimaan bersamaan, parsial, sisa Kembali/Hilang, outlet Tutup, peran dan refresh. Jalankan tes server dan browser relevan pada data sintetis, tulis DEV/QA, commit dan push cabang tugas. P176-G baru boleh dianggap selesai setelah kontrak P176-F teruji.
