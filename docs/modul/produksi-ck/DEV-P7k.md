# P7k · Atur kategori Bahan Baku

- Pilihan **Atur kategori…** ada di paling bawah daftar kategori pada form Bahan Baku. Dialog memakai data server dan komponen bersama menerima data serta fungsi saja. Form memuat ulang pilihan setelah mutasi dan menyegarkan daftar Bahan Baku saat dialog ditutup.
- Empat RPC baru memakai izin CK yang sudah ada. Nama dirapikan di kedua ujung, dibatasi 30 karakter, dan unik tanpa membedakan huruf besar/kecil. Perubahan nama mempertahankan ID kategori.
- Penghapusan mengunci kategori sebelum menghitung pemakai. Bahan dan produk nonaktif atau terhapus tetap dihitung selama referensinya masih ada. Pengaman relasi database tetap berlaku.
- RPC menerima jenis sebagai teks agar gateway tidak perlu mengakses tipe di skema privat. Form mengikat empat RPC baru dengan tipe lokal sesuai pola halaman CK. Jalur `kategori_baru` tetap didukung database. Form kategori Produk asli menyusul saat integrasi.

Tampilan dialog di [HP 360](qa-screenshot/p7k/atur-kategori-360.png) dan [laptop 1280](qa-screenshot/p7k/atur-kategori-1280.png).
