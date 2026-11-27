# P3 · Data induk Central Kitchen

Bahan Baku dan Supplier memakai judul persis nama menu. Daftar mengambil data terurut dari view CK per 500 baris, lalu menerapkan pencarian, filter, dan ukuran halaman pilihan pengguna. Kedua form memakai fungsi simpan dan hapus P2b. Penolakan hapus menampilkan dokumen atau saldo dari rincian database serta tautan menuju layar terkait.

Bahan menyimpan satu sampai tiga satuan. Faktor tiap satuan langsung terhadap satuan dasar. Satuan dasar terkunci setelah simpan. Min memakai satuan dasar. Frekuensi opname mendukung hari, minggu dengan pilihan hari, serta bulan menurut tanggal atau urutan hari. Jadwal lama dipertahankan saat isian lain diubah.

Layar meminta izin harga sebelum memilih kolom. Bila diizinkan, harga modal per satuan memakai saldo saat ini dikalikan faktor satuan. Query tanpa izin mengabaikan kolom harga dan view saldo. Hanya Owner melihat tombol impor. Database tetap memeriksa peran pada setiap operasi.

## Impor

SheetJS CE 0.20.3 membaca XLSX dan CSV dalam browser. Satu dependensi menangani kedua format, nilai hasil perhitungan sel dan tampilan kode SKU. Modul dimuat saat kedua berkas diperiksa. Paket berasal dari tarball resmi dengan hash integritas di lockfile. Versi 0.20.3 sudah mencakup perbaikan dua kerentanan pembaca yang tercatat saat pemeriksaan. [CVE-2023-30533](https://github.com/advisories/GHSA-4r6h-8v6p-xvw6) · [CVE-2024-22363](https://github.com/advisories/GHSA-5pgg-2g8v-p4x9). [Panduan penerbit](https://docs.sheetjs.com/docs/getting-started/installation/frameworks/) · [Keamanan SheetJS](https://docs.sheetjs.com/docs/miscellany/security/)

Dialog memakai dua tab yang ditetapkan P3i, menjaga nomor baris sumber, dan menjalankan parser domain sebelum konfirmasi. Hanya hasil parser dikirim ke fungsi impor. Laporan persiapan menghitung per jenis, sedangkan hasil simpan menghitung master yang dibuat, diperbarui dan dilewati.

## Navigasi bersama

PM mengizinkan C#1 menyunting navigasi bersama di gelombang 1. Perubahan cukup di menu-search.tsx untuk menyembunyikan grup Contoh gaya dari pencarian. Pintu akses tetap mengenali alamat contoh untuk Owner, Manager dan Inventory.

## Tambahan 2 · Tampilan gaya B

Daftar memakai tabel, isian, dan filter pilihan dari gaya B. Tombol utama, menu Aksi dan konfirmasi hapus memakai paket UI yang sama dengan prototipe. Filter mendukung beberapa pilihan. Pengguna dapat menampilkan kolom, memilih 5, 10 atau 20 baris per halaman dan berpindah halaman lewat tombol pager. Jumlah awal mengikuti prototipe, 10 baris. Badge Aktif memakai warna Normal, Nonaktif memakai warna peringatan.

Form menggunakan kartu, field, select dan dialog dari gaya B. Ringkasan dan tombol simpan menempel di bawah seperti Faktur. Data dan operasi penyimpanan tetap memakai kontrak P3. Filter di folder bersama menambahkan jumlah pilihan ke nama aksesibel tombol agar pembaca layar juga membacakan jumlahnya. Nama ekspor dan props komponen bersama dipertahankan. Pemilih tetap menyediakan tombol berlabel per jenis, pencarian dalam dialog, dan pilihan barang. JumlahSatuan mempertahankan select satuan bawaan untuk interaksi pemanggil P4, dengan ukuran dan sudut gaya B.

Perubahan navigasi yang disebut pada P3 awal sudah ada sebelum tambahan ini. Referensi di folder gaya dibaca langsung oleh layar dan tes pembanding. Izin PM untuk tes P3a digunakan untuk mengganti cara memilih status Void, dengan pemeriksaan daftar kosong yang sama.

## Tiga catatan tinjauan PM

Dialog impor memakai tombol outline “Pilih berkas” untuk masing-masing sumber. Label menjelaskan jenis berkas, teks pendamping menyebut nama pilihan, dan pembaca layar mendapat pemberitahuan ketika pilihan berubah. Kartu satuan mengikuti struktur kartu barang Faktur, dengan judul di dalam kartu dan aksi Hapus untuk satuan tambahan. Pemformat tanggal tabel CK bersama menampilkan dua digit hari dan bulan dalam zona waktu UTC, misalnya 07/01/2026.

## Tinjauan owner 27 November

- **1a–1b / U1.** Isian harga, konversi dan Min memisahkan teks Indonesia dari nilai angka yang dikirim ke RPC. Koma desimal dapat diketik bertahap. Harga modal, ringkasan pengulangan dan jumlah dalam laporan impor mengikuti format Indonesia. Telepon dan SKU tetap berupa teks agar nol awal terjaga.
- **1c.** Monitor serta status aktif bahan dan supplier memakai sakelar dengan status yang dapat dibaca pembaca layar.
- **1d.** Commit migrasi tersendiri `ec2ec7d`. SKU bahan wajib dan unik sesuai keputusan 89. Saat bahan baru diimpor tanpa SKU sumber, kode BHN yang diterbitkan menjadi SKU. SKU satuan kosong disimpan sebagai NULL dan tidak dimasukkan ke registri. Migrasi membersihkan SKU satuan IMP beserta entri registrinya. Jumlah SKU bahan IMP di jalur 1 sebelum migrasi adalah 0. Data SKU bahan lama dibiarkan sesuai arahan PM.
- **U2–U7.** Form kembali ke daftar melalui tautan di atas judul. Kotak galat menampilkan alasan dan kotak sukses berlaku untuk kunjungan daftar tersebut. Keterangan supplier berada di bawah alamat. Tabel bersama membekukan kolom pertama dan menampilkan bayangan ketika bergulir. Badge dokumen dan stok mengikuti warna owner. P3 tidak memiliki dialog Atur Barang, daftar bertanggal, atau Daftar Stok (U5, U8, U9).

Nominal P3 dibulatkan saat ditampilkan dengan maksimum dua desimal. Harga beli lama tetap menyimpan presisi aslinya selama pengguna belum mengubah isian.

## Tambahan 4 · Data induk dan komponen bersama

- Migrasi `4028baf` memeriksa batas 30 karakter saat simpan bahan dan impor bahan/produk. Impor mengambil kondisi masing-masing tabel setelah dikunci dan sebelum baris pertama ditulis. Tabel kosong boleh menerima nama lama yang panjang. Simpan dan impor ulang menerima nama panjang yang persis sama. Perubahan kapitalisasi dihitung sebagai perubahan nama.
- Dialog meminta pemeriksaan baca-saja untuk berkas dengan nama panjang. Pelanggaran menampilkan jenis barang, nomor baris sumber, dan alasan. Tombol konfirmasi tetap nonaktif hingga berkas diperbaiki. Fungsi simpan tetap memeriksa ulang sehingga hasil pemeriksaan yang sudah berubah tidak bisa disimpan.
- `_bersama/` menyediakan `Pilihan`, `KartuCatatan`, `AksiBaris`, dan `RentangTanggal`. Gunakan `disabled` untuk Input/Angka/Pilihan yang baca saja dan `bacaSaja` untuk KartuCatatan. Isi memakai token latar tema. P3 belum punya daftar dengan filter tanggal sehingga komponen rentang diuji di halaman khusus pengujian.
- Kerangka aplikasi di `app/_kerangka/` menyimpan pilihan buka/tutup menu laptop di browser. Di HP, laci tetap ditutup setelah memilih menu. Breadcrumb grup membuka menu pertamanya. P3 memakai ikon Ubah/Hapus sesuai hak peran. Rute prototipe menggunakan kerangka acuannya sendiri.
