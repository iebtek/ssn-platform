# DEV P8h3 — Stabilitas tes Daftar Stok

- Dua spec alur memakai helper `tests/daftar-stok-fixture.ts`. Pencarian Daftar Stok menunggu tabel dan indikator pemuatan selesai. Isian diketik dengan peristiwa tombol biasa, lalu tes memastikan nilai pencarian dan baris barang sudah terpasang sebelum membuka filter atau aksi.
- Setelah membuka dokumen dari Detail Stok, tes menunggu respons rincian untuk ID dokumen yang tepat dan memastikan nomor dokumen sudah tampil sebelum mengklik Kembali. Tautan yang sama sudah tersedia di kerangka muat dan dapat diganti saat detail selesai dimuat. Setelah klik, tes memeriksa URL, respons kartu stok untuk ID yang tepat, dan heading Detail Stok.
- P5 menetapkan tanggal sebelum membuka Daftar Stok, sehingga periode awal diketahui ketika halaman pertama kali dirender. Pemeriksaan angka, status, aksesibilitas, dan alur sebelumnya tetap dijalankan.
- P5 menunggu dialog sebelumnya tertutup sebelum membuka dialog lagi dan menunggu pembacaan terbuang usai simpan final sebelum memeriksa tombol Void.
