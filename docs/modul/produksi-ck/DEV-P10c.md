# DEV P10c · Detail Stok dan kolom Outlet

- Kartu Informasi stok mengikuti tab **Usulan A · ringkas** yang dibuka di Chromium 360 dan 1280. Nama barang tetap di kepala halaman. Kartu menempatkan stok dan harga modal di atas garis pemisah, lalu metadata barang di bawah dalam dua kolom pada HP dan tiga pada laptop.
- Susunan `dl`, label redup, dan nilai tebal meniru [Hasil Masak di Log Produksi](../../../apps/web/app/central-kitchen/log-produksi/form-log.tsx#L219). Nilai modal satuan dasar tampil pertama, disusul satuan lain dari faktor terkecil. Modal dan Riwayat Harga Beli tetap mengikuti izin harga yang sudah ada.
- Garis stok dihitung dari saldo dibagi minimum positif dan dibatasi 0–100%. Isi positif sangat kecil diberi lebar visual minimum 2% seperti mockup. Nilai aksesibilitas tetap menyampaikan persentase sebenarnya. Minimum nol tetap ditulis sebagai nol tanpa garis karena rasio dengan nol tidak terdefinisi. Saldo habis memakai latar token merah, Menipis memakai token peringatan, dan saldo yang mencapai minimum memakai token sukses. Penanda status di kepala halaman tetap memakai aturan stok yang berlaku.
- Perubahan dan Stok Setelah memakai `kolomAngka` seperti [Riwayat Harga Beli](../../../apps/web/app/central-kitchen/inventori-stok/page.tsx) dan tetap memakai format minus yang sama. Latar kuning di mockup adalah anotasi untuk menunjukkan kolom yang berubah.
- Sesuai izin PM, `TabelCK` menerima prop opsional `kolomTersembunyiAwal`. `DaftarInduk` meneruskannya dari Bahan Baku. Pilihan **Dijual ke Outlet** masuk ke pemilih **Kolom** yang sudah ada, dengan pola `ProductFilter columns` seperti [Purchase Order](../../../apps/web/app/central-kitchen/purchase-order/daftar.tsx#L178). Pilihan berlaku selama daftar terbuka dan kembali ke bawaan saat daftar dibuat ulang. Supplier, Pembeli, dan pemakai `TabelCK` lain memakai bawaan mereka.

- Bahan uji P10c memakai nilai bawaan `bisa_dijual = false` di database. Tes kolom mengganti tanda pada satu ID di respons daftar untuk browser P10c saja. P8g3 tetap bisa memeriksa jumlah barang di Harga Produk, dan P9z tetap menguji simpan tanda ke database.

## Sisa untuk PM

Tidak ada konsumen komponen bersama yang memerlukan perubahan tambahan untuk P10c. Tinjauan Owner di pratinjau dilakukan setelah push.
