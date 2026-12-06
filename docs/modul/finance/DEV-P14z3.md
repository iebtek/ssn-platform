# DEV P14z3 — Satuan Faktur dan penyesuaian harga

- Form Faktur memakai pilihan satuan Bahan Baku, kartu barang HP, dan bilah aksi Faktur yang sudah ada. Isian **Isi sebenarnya** memakai InputAngka sebagaimana jumlah diterima. Di laptop isian ada pada sub-baris, di HP ada di kartu yang sama. Form menampilkan perkiraan berdasarkan konversi master.
- Migrasi `20261206000400_ck_satuan_faktur.sql` menyimpan nilai aktual opsional pada baris Faktur. Peristiwa stok menyimpan kuantitas pokok aktual secara eksplisit agar rasio berulang seperti 2.999 ÷ 3 tidak mengubah stok setelah hitung ulang atau Void. Peristiwa lama tetap dibaca memakai kuantitas dan rasio yang sudah disimpan.
- Sisa PO dihitung dari kuantitas pokok PO dan Faktur final. View menyediakan kolom kuantitas pokok untuk form. Kolom lama tetap memakai satuan PO untuk layar daftar dan rincian pesanan. Faktur memakai harga per pokok PO × konversi penerimaan. Harga otomatis dikunci oleh server untuk Faktur dengan nota. Opsi manual tanpa nota mengikuti hak yang sudah berlaku.
- Cek harga mengikuti editor P14z2. Isian memuat akhiran satuan, subtotal yang langsung berubah, dan label total PO serta total bayar. Tanda biru mengikuti lencana pembayaran. Foto nota masih dapat dibuka dari tombol kecil di atas perbandingan agar tabel memakai lebar layar laptop.
- Server memvalidasi satuan dari hasil baca terbaru dan mengunci baris Bahan Baku saat menambah satuan. Batas tiga satuan menghitung satuan aktif dan nonaktif. Akses hanya untuk Owner, Manager, dan Purchasing. RPC memperbarui perbandingan nota pada Faktur yang sedang dicek. Harga dan stok baru berubah setelah aksi harga yang sesuai, sementara Faktur lain tetap memakai data tersimpan.
- Hasil mentah AI tetap disimpan. Pencocokan memakai satuan terdaftar dan menormalkan angka pembanding ke satuan Faktur. Baris dengan beberapa satuan terdaftar digabung. Campuran yang masih berisi satuan tak dikenal perlu diperiksa karena satu rasio tidak cukup.
- Regresi P14b/P14z/P14z2 mengikuti nama baru Penyesuaian Harga Satuan dan total berlabel. Tes P4 mengikuti urutan kolom mockup dan sisa dalam satuan pokok, misalnya satu sak tersisa tampil sebagai 25.000 g.
- Form tanpa PO juga memakai konversi yang sama untuk harga otomatis dari foto. Bila satuan nota belum dikenal, harga diisi manual. Perubahan jumlah atau isi aktual menghitung ulang saran AI, dan isian harga manual tetap dipertahankan.
- Tes filter Tanpa nota mengaktifkan tombol dengan Enter dan memeriksa aria-pressed. WebKit mencegat klik otomatis di bilah yang dapat digeser, termasuk setelah scrollIntoView. Aplikasi dan asersi hasil filter tetap sama.

## Sisa untuk PM

- Cabang ini memakai dasar `b6b075c` sesuai penugasan. Tindak lanjut P14z2 yang masuk `main` di `f223068` menyentuh `layar-cek-harga.tsx` dan spec P14z/P14z2 yang sama. Integrasi perlu mempertahankan ringkasan dan aksi setelah simpan dari P14z2 serta tabel, konversi, dan tambah satuan dari P14z3.
- Di tes filter P14z, WebKit mencegat klik otomatis pada bilah filter Faktur yang bisa digeser (`_bersama/bilah-filter.tsx:14`). Aktivasi keyboard dan hasil filter diuji. Sentuhan iPhone fisik belum diuji.
