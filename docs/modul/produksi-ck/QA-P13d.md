# QA P13d — Form CK selebar Penjualan

- Acuan owner dan layar Penjualan dibuka di Playwright. Pada 1536 px, Stok Opname sebelumnya tetap 1.100 px. Penjualan berubah dari 1.224 px menjadi 1.404 px saat sidebar dikecilkan.
- Penjaga P13d lulus di 1280 dan 1536 px. Ada 18 layar per ukuran, termasuk 8 menu yang diperbaiki, 6 pembanding, dan detail langsung 4 jenis dokumen. Tiap layar diuji dalam dua keadaan sidebar. Tepi kanan kartu dan bilah bawah yang tersedia sejajar dengan area isi dalam toleransi 1 px. Lebar bertambah lebih dari 100 px saat sidebar dikecilkan. Luapan horizontal halaman ≤ 1 px.
- Pada Chromium 360, kartu Stok Opname sama lebar dengan Penjualan tanpa gulir horizontal. Banding 360 dan 4 banding 1536 dengan sidebar kecil ada di `qa-screenshot/p13d/`.
- Typecheck, lint, unit, dan build lokal lulus. Uji perangkat fisik dan Staging belum dijalankan.

Regresi terkait lulus 24/24 di Chromium 360/1280 dan WebKit 360, termasuk CRUD Bahan Baku, Supplier, dan Pembeli, alur PO/Faktur dan stok, Inventori detail, serta cetak PO, Faktur, dan Opname.

## Regresi CI gabungan 47047752192

Perubahan kelas lebar P13d tidak masuk jalur tampilan Log Produksi. Enam ulangan P8b di WebKit 360 lulus tanpa gangguan terkontrol. Saat respons kartu Produksi hari ini ditahan di WebKit 360, tombol aksi Log turun dari y=691 ke y=766 setelah respons dilepas. Lebar halaman tetap 360 px. Melepas klik di posisi awal gagal membuka detail, sedangkan klik setelah kartu siap membuka Packing ke-1.

Tes P8b kini memilih baris di tabel Log yang tepat dan menunggu penyegaran kartu serta tabel selesai sebelum mengklik. Semua cek hasil masak, packing, dan selesai tetap dijalankan.

Regresi final P8b dan penjaga P13d lulus 9 cek dalam tiga proyek. Enam kombinasi penjaga dilewati sesuai pembagian ukuran Chromium yang sudah ada. CI gabungan belum diverifikasi ulang.
