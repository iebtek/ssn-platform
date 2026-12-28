# DEV-P181-A · Harga saluran dan komponen pemilih

## Hasil

- Menambah migrasi `20261228020000_p181_harga_saluran_aktif.sql` sesudah migrasi P176-D2. Flag baru ada pada versi Produk Utama, Produk Paket, dan pilihan Produk Ekstra. Baris lama diaktifkan bila pernah memiliki harga tambahan, sedangkan harga tetap dipertahankan saat sakelar dimatikan.
- `hargaEfektif` dan peringatan harga di bawah modal kini menerima status sakelar. `bedaHarga` mencatat perubahan status pada Produk Utama, Paket, dan pilihan Ekstra.
- Dialog lama diganti sakelar inline pada tiga form Produk. Lima harga tambahan muncul saat aktif, kosong tetap berarti ikut Kasir, dan Rp0 tetap berarti gratis. Mode baca mengunci sakelar dan isian.
- `Pilihan` mendapat mode `cari` berbasis `Command`, dengan keyboard dan keadaan `Tidak ada hasil`. `PopupPilihBarang` menyediakan kerangka dialog, pencarian nama/SKU, pilihan per baris, dan `Terapkan (n)` tanpa pilih semua, sesuai keputusan susulan Owner.
- Design Hub memuat aturan baru untuk Harga saluran, dropdown data banyak, dan popup pemilih barang.
- Koreksi peninjau menambahkan pemeriksaan gagal-migrasi per setiap `replace`, termasuk bentuk indentasi khusus Produk Paket. Flag Ekstra sekarang berada di level pilihan, sejajar dengan tipe dan nama, sehingga simpan, muat, dan salin mempertahankannya.
- Popup bersama menyimpan centang di draf lokal sampai Terapkan, mengosongkan pencarian saat ditutup, menerima slot `saringanKategori` dan `pagination`, serta dropdown cari memakai label sebagai `keywords` dan mempertahankan `name` lewat input tersembunyi.

## Pola yang ditiru

- Dropdown mengikuti `Pemilih` di `apps/web/app/central-kitchen/_bersama/isian.tsx` dan `ProductFilter` yang sudah memakai `Command`.
- Struktur popup mengikuti popup tambah produk di `apps/web/app/outlet/produk-paket/isi.tsx`, termasuk kaki Batal dan Terapkan serta tabel yang dapat digeser.

## Sisa untuk PM

- Tahap B dan C perlu memindahkan 14 alur pemilih barang ke `PopupPilihBarang`.
- Tahap D perlu memberi `cari` pada 22 pemakai dropdown dinamis dan melengkapi arsip Design Hub/acuan-p146.
- `packages/db/src/database.types.generated.ts` tidak berubah karena generator hanya menampilkan skema public.
