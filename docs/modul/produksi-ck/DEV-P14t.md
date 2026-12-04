# DEV P14t — Bilah aksi HP

`BilahAksi` memiliki slot ringkasan, daftar aksi sekunder, dan tombol utama. Tombol utama tetap bisa memakai tombol submit atau ref yang sudah dipakai form. Aksi yang dipindah ke menu menjalankan callback yang sama. Void dan Hapus tetap memakai dialog konfirmasi asal. Di laptop urutan aksi tetap mengikuti urutan lama, termasuk Void tunggal di kiri pada Stok Terbuang.

Acuan Faktur menentukan ringkasan di atas, dua sekunder sebaris, dan Simpan Final penuh di bawah. Bilah Bahan Baku mengikuti susunan Batal dan Simpan sebaris. Menu **Lainnya** memakai DropdownMenu shadcn seperti menu aksi baris. Bila sudah ada dua sekunder yang berpasangan, pemicu Lainnya memakai satu baris penuh agar tetap ada dua sekunder langsung dan tidak ada tombol setengah yang sendirian. Pada Rencana, Batal diprioritaskan di HP dan urutan laptop mengikuti urutan semula.

| Wilayah | Bilah yang dialihkan |
| --- | --- |
| Pembelian | Purchase Order dan Faktur Pembelian buat, ubah, serta detail |
| Data induk | Bahan Baku, Supplier, Pembeli, dan perubahan Harga Produk |
| Stok | Stok Opname dan Stok Terbuang melalui pembungkus Ringkasan dalam folder Inventori Stok |
| Produksi | Acuan Produksi, Acuan Packing, Rencana Produksi, dan Log Produksi |
| Penjualan | Penjualan ke Outlet, draf dan detail final |
| Peraga | Contoh komponen CK dan Faktur Contoh gaya |

Penjaga statis memeriksa kelas posisi bilah di aplikasi. Tes lama yang sebelumnya mengklik Void atau Hapus secara langsung memakai helper yang membuka Lainnya di HP. Asersi izin, dialog, validasi, dan perubahan data dipertahankan. Skenario impor P3 memakai helper pencarian Bahan Baku yang sudah ada agar isian Cari di WebKit siap menerima input setelah pindah halaman.

## Sisa untuk PM

Detail Inventori Stok berisi informasi dan pergerakan barang. Pencarian kode serta uji browser mengonfirmasi detail itu tidak punya bilah aksi bawah untuk dialihkan.
