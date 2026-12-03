# DEV P13a — Jadwal opname produk dan Beranda

- Commit awal `905a8cb` menyediakan `ck_ubah_jadwal_opname_produk`, `ck_opname_hari_ini`, tipe RPC dan `susunOpnameHariIni` untuk C#2. RPC baca memakai tanggal Asia/Jakarta bila tanggal kosong. Opname final dengan angka fisik nol tetap dihitung. Baris varian, baris fisik kosong dan dokumen Void tidak menjadi patokan produk induk.
- Jadwal produk tersimpan terpisah dari versi resep. Owner dan Manager bisa mengubahnya. Inventory dapat membacanya. Jadwal dilepas bila jenis Draf pertama berubah menjadi Sub Produk, sehingga perubahan jenis yang sebelumnya diizinkan tetap berfungsi.
- Dialog memakai isian Frekuensi opname Bahan Baku yang sama. Bahan Baku tetap menerapkan hasil ke form hingga form disimpan. Acuan Produksi menyimpan langsung dan memakai kotak pesan berhasil dari Acuan. Pilihan hari, jarak dan susunan tombol dialog produk mengikuti mockup bagian 4.
- Beranda tetap memakai satu permintaan. `ck_beranda` menambahkan hasil `ck_opname_hari_ini` pada tanggal Beranda. Kedua layar menghitung status dari fungsi domain yang sama. Payload `jadwal` lama dipertahankan untuk pemakai versi lama.

## Sisa untuk PM

- Blok Beranda di `apps/web/app/central-kitchen/page.tsx` sekitar baris 49 dan 73 berada di luar wilayah tertulis `beranda/**`. Data dan perhitungan produk sudah terhubung. Perlu izin untuk mengganti keterangan menjadi “sesuai jadwal di Bahan Baku dan Acuan Produksi”, menambah rincian jumlah bahan/produk di kartu angka, dan menampilkan status Draf di daftar Beranda.
- P13b meminta nomor SO final pada status Sudah, sementara kontrak P13a hanya menetapkan tanggal final dan nomor Draf. Perlu keputusan PM sebelum menambah kolom kontrak.
- Penggabungan layar Stok Opname dan integrasi end-to-end dengan cabang P13b tetap di wilayah C#2.
