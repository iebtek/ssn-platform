# DEV P11g · Fitur fase 2 tanpa penanda prototipe

Lencana dicabut dari daftar dan detail Acuan Produksi, Acuan Packing, Rencana Produksi, Log Produksi, Penjualan, Harga Produk, dan pratinjau cetak Acuan. Detail QC ikut lewat form Log. Inventori Stok dan Beranda sudah memakai pembacaan database P11f. Beranda kini membentuk inisial dari nama barang database.

Acuan, Log, dan Penjualan memindahkan data lama yang diperlukan regresi ke fixture di `tests/`. Simpanan Log di memori, hitungan kemasan Rencana lama, dan cadangan katalog Penjualan dicabut. Penjualan mengambil nama dokumen dari baris historis atau katalog aktif. Pilihan prioritas Rencana serta tipe dan hitungan yang masih dipakai layar tetap tersedia.

Penjaga statis mencakup semua sumber Central Kitchen, termasuk `contoh-komponen/`. Halaman peraga itu diakses langsung untuk QA dan tidak muncul di sidebar atau pencarian menu. Tidak diperlukan pengecualian karena peraga tidak memakai penanda atau impor yang dilarang. Identitas pengenal komponen internal dari pustaka gaya tetap dipakai.

Uji layar mengambil respons Supabase lokal. Untuk menjalankan bersama suite penuh, pemeriksaan menghapus awalan nama uji yang disisipkan spec lain dari respons database pada skenario penjaga saja. Penanda yang dibuat aplikasi tetap terdeteksi. Aplikasi menampilkan nama master apa adanya.
