# DEV P11d · Database Rencana, Log, dan Gagal QC

- Rencana dan Log memakai RPC P11a lewat klien `@ssn/db` dan `useMuatDaftar`, mengikuti Stok Opname. Daftar, Acuan, dan detail yang independen dimuat paralel. Data sesi tampil lebih dulu dengan garis pemuatan saat disegarkan. Mutasi membuang salinan antarlayar. Produk baru dipilih dari Acuan aktif. Dokumen lama tetap memakai versi resep yang dicatat saat simpan.
- Rencana memakai nomor, status, sisa belum dikemas, dan kebutuhan bahan dari server. Saat mengisi form, hitungan pratinjau memakai bahan dan satuan dari katalog. Simpan Draf ditempatkan bersama Simpan mengikuti bilah tindakan PO. Void sebagian menampilkan alasan, pelaku, dan waktu pada produk yang dibatalkan.
- Log menulis tahap masak, packing, selesai, dan Void ke database. Harga tahap yang tersimpan, sisa, dan selisih lebih dari standar dibaca dari server. Peringatan minus memakai kotak pesan produksi dan Telat Input memakai `InfoTelatInput` pada dialog simpan, mengikuti Stok Terbuang.
- Foto menggunakan bucket privat `foto-qc` P11a. Alur mengikuti unggahan Stok Terbuang dengan kompresi JPEG di perangkat, tautan sementara untuk pratinjau, dan pembersihan unggahan bila simpan gagal. Koreksi mempertahankan foto yang masih dipilih. Stok Terbuang menampilkan dokumen Gagal QC dengan tautan kembali ke Log dan hanya membuka rincian baca saja. Koreksi dan Void dilakukan lewat Log.
- Kartu HP, tabel cetak, dan lencana Prototipe P10i dipertahankan. Lencana tetap bertuliskan “Prototipe” setelah keterangan data contoh dilepas.

| Migrasi | Alasan |
| --- | --- |
| `20261201001500_ck_rencana_pic_draf.sql` | PIC boleh kosong saat Draf dan wajib saat Simpan. |
| `20261201001600_ck_koreksi_tanggal_packing.sql` | Koreksi membalik pergerakan pada tanggal lama dan mencatat ulang pada tanggal baru dalam satu transaksi. Kedua catatan menyimpan label Koreksi dan nomor Log. Dokumen QC lama di-Void dan dokumen pengganti memakai tanggal baru bila masih ada gagal QC. Foto tetap melekat pada kejadian packing. |
| `20261201001700_ck_data_produksi.sql` | Satu permintaan mengambil resep aktif, versi yang dipakai dokumen, identitas dan saldo barang, serta rincian kemasan. Rincian Rencana dan Log menambahkan nama pencatat/pelaku Void dan nomor dokumen QC untuk tautan. |

## Sisa untuk PM

Beranda masih memakai fixture dari `log-produksi/sesi.ts`, `log-produksi/contoh.ts`, dan `rencana-produksi/rencana-packing.ts` sampai P11f. Inventori Stok tampil sesuai ruang lingkup P11f. Pengaturan tanggal mulai stok tetap kosong sampai hari-H.
