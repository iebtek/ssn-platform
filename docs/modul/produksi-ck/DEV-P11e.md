# DEV P11e · Harga Produk dan Penjualan

- Harga Produk dan pemilih barang berbagi katalog dari `ck_harga_produk`. Varian memakai ID dan nama kelompok induk. Bahan Baku tetap di kelompok terakhir. Modal memakai nilai yang diizinkan view. Margin dihitung lagi untuk pratinjau ketika Owner mengetik harga baru. Simpan perubahan memakai `ck_ubah_harga_jual`, lalu katalog dimuat ulang.
- Daftar Penjualan memakai kepala Nota, nama barang, dan total dari `ck_penjualan`. Rincian dan riwayat PJ dimuat saat membuka Nota. Operasi Draf, Final, Void, dan Hapus Draf memakai RPC P11b. Setelah mutasi, daftar dan saldo katalog disegarkan. Tindakan yang dimulai dari daftar tetap kembali ke daftar.
- Form mengikuti P9a3. Nilai harga manual ada di Nota dan pemeriksaan hak dilakukan lagi oleh server. Pesan “Harga diperbarui” memakai kotak sukses Penjualan yang sudah ada. Stok minus memakai gaya peringatan kuning dari konfirmasi Final. Peringatan sebelum konfirmasi menampilkan perkiraan dari katalog, lalu pesan setelah simpan memakai hasil perhitungan RPC.
- Cetak memakai snapshot nama Pembeli, barang, satuan, dan harga. WhatsApp memakai telepon Pembeli yang disimpan saat Final. Galat Hapus Pembeli menggunakan dialog fase 1 dengan pesan dari P11b.
- Migrasi `20261201001400` menambahkan `peran_pembuat` di akhir view Nota. Peran disimpan saat Nota dibuat, sehingga tetap sama saat pengguna lain melanjutkan atau saat undangan pembuat berubah. Nota lama memakai peran CK yang masih dapat ditelusuri dari undangan, dengan “Central Kitchen” sebagai teks cadangan seperti cetak PO. Riwayat status mengikuti fase 1 yang menampilkan status, waktu, dan catatan. Nama pribadi tetap tidak dibaca.
- Cetak Nota mempertahankan `jarakTabel`, `data-angka`, dan CSS P10h, dengan nama serta satuan barang dari snapshot melalui `barangBaris`.
- Lencana Prototipe dipertahankan. Keterangan lama tentang penyimpanan dihapus karena perubahan sekarang disimpan ke database.
- Tes tampilan yang sebelumnya bergantung pada isi sesi contoh sekarang memasang respons tetap untuk katalog dan Nota per tes. Spec P11e dan alur P9z menggunakan database lokal. Staging dapat menampilkan kotak galat dan Coba lagi sementara view P11b belum tersedia.

Tautan dari Inventori Stok membuka Nota dengan `penjualan-ke-outlet/?id=<UUID>`. Kembali ke daftar menghapus `id` dari URL. Tautan yang tidak bisa dibuka menampilkan pesan di daftar.

## Sisa untuk PM

- Riwayat Harga Jual menunggu pembahasan audit T4.
- Beranda masih memakai data contoh sampai P11f. P11f juga menangani kolom Terjual dan tautan ke Nota dari Inventori Stok.
- Kartu HP P10i dikerjakan terpisah. Integrasikan dari main ketika sudah digabung.
