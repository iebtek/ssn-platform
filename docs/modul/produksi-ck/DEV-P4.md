# P4 · Pembelian Central Kitchen

Purchase Order dan Faktur Pembelian memakai pintu peran CK yang sudah ada. Buka daftar, pilih **Buat Dokumen**, lalu pilih supplier dan barang. Di Faktur, pilih nomor PO pada **Sumber** untuk menerima sebagian atau seluruh sisa pesanan. Draf dapat dilanjutkan melalui **Detail → Ubah Draf**.

Kedua rute memakai komponen pembelian lokal di folder `purchase-order/`. Daftar mempertahankan filter dan halaman selama detail dibuka. Komponen memakai token tema, komponen UI bersama, pemilih supplier P3a dan aturan penerimaan PO dari `@ssn/domain`. Tanggal awal dokumen mengikuti Asia/Jakarta.

Data berasal dari view P2b lewat `@ssn/db`. Daftar dan rincian dibaca per 500 baris dengan urutan tetap. Sisa berasal dari `ck_sisa_po` dalam satuan PO. Untuk Faktur, jumlah yang diterima dan satuan dikirim bersama harga satuan atau nominal baris. Fungsi database menetapkan nomor, memvalidasi sisa, membukukan stok dan menghitung harga modal dalam transaksi. Setelah simpan atau Void, layar membaca ulang dokumen. Rincian galat stok dan peringatan tanggal mundur berasal dari transaksi tersebut.

Cetak memilih lembar A4 tegak dengan logo Seblak Ngambek dari bahan desain proyek. Ringkasan di layar dan kepala tabel di kertas memakai susunan tersendiri. Hak harga diperiksa lewat `bolehLihatHarga` dan berlaku juga pada cetak. Database menerapkan pembatasan yang sama untuk permintaan langsung.

Untuk menjalankan tes P4 pada jalur C#2 dengan Supabase lokal aktif, jalankan `SSN_JALUR=2 pnpm jalur build`, lalu `SSN_JALUR=2 P4_SCREENSHOTS=1 pnpm jalur test tests/p4-pembelian.spec.ts`. Tes membuat supplier dan bahan fiktif tersendiri untuk tiap percobaan. Atur direktori browser sesuai instalasi lokal bila perlu.

## Tambahan 1 · Tautan detail

Kedua halaman membaca parameter `id` dari alamat setelah penjaga akses CK mengizinkan halaman dibuka. Layar mencari ID pada daftar dokumen yang dapat dibaca oleh sesi tersebut, lalu memuat rincian melalui fungsi yang sama dengan tombol Detail. Perubahan parameter dan muat ulang membuka dokumen sesuai alamat. Tautan kembali menghapus parameter ID.

Untuk peran CK, ID kosong, salah format, tidak ada, atau tidak terdapat di daftar dokumen yang dapat dibaca menghasilkan pesan dokumen tidak ditemukan. Kegagalan permintaan data menampilkan pesan gagal memuat tersendiri. Sesuai keputusan PM, peran di luar CK tetap mendapat pesan dari penjaga akses dan tautan ke area perannya.

## Tambahan 2 · Acuan tampilan gaya B

Daftar mengikuti `stock-table.tsx` untuk judul, pencarian, filter, pemilihan kolom, tabel, menu Aksi, dan pager. Filter tanggal dapat dibuka dari toolbar. Pilihan jumlah baris mengikuti kebutuhan daftar dokumen. Badge memakai dua pasangan warna dari tabel acuan, dengan Diterima memakai warna sukses dan status lainnya memakai warna peringatan. Teks status tetap membedakan tiap tahap.

Form dan detail PO/Faktur memakai Card, Field, Input, Textarea, dan Select gaya B. Kartu barang memakai susunan baris dari `invoice.tsx`, termasuk Subtotal rata kiri dan tombol Hapus pada dokumen manual. Sumber PO, nominal, konversi, sisa, serta Atur Barang mengikuti aturan pembelian. Simpan final memakai AlertDialog yang sama dengan acuan. Filter faceted lokal memakai komponen gaya B dan membiarkan pembaca layar membaca teks tombol beserta jumlah pilihan aktif.

Sumber PO dan catatan dibuka dari kepala kartu Informasi Dokumen. Tombol kembali dan badge status berada di baris judul agar tiga isian utama mendapat ruang yang sama dengan acuan pada HP. Perbandingan visual memakai data contoh tetap agar status dapat dibandingkan satu per satu. Tes transaksi terpisah tetap memakai database lokal.

### Penyelarasan setelah tinjauan PM

Pager mempertahankan pilihan 25/50/75/100 baris dalam satu baris pada HP. Filter Tanggal memakai tombol gaya B dengan ikon tambah melingkar dan garis putus seperti filter Supplier dan Status. Daftar menampilkan tanggal dokumen dalam urutan hari/bulan/tahun tanpa konversi zona waktu.

Header form dan detail menempatkan status di samping judul dan tombol outline Kembali di kanan. Tombol final berlabel Simpan Final. Saat melihat detail, pilihan dan angka ditampilkan sebagai isian baca-saja. Atur Barang dan Hapus hanya tersedia saat mengedit dokumen manual.

## Tinjauan Owner 27 November

- PO dan Faktur memakai pola tabel pemilih barang yang sama. Centang semua hanya mengubah hasil filter saat itu. Pilihan di luar hasil filter tetap tersimpan. Kolom centang dan Nama memiliki latar buram serta bayangan saat bergeser.
- Isian harga dan nominal menampilkan awalan Rp. Pembentuk muatan transaksi tetap memakai angka bersih dan menjaga presisi harga tersimpan saat pengguna mengubah isian lain.
- Tautan dari Detail Stok membawa parameter `stok` menurut kesepakatan PM. Form Faktur menerima `po` dan, untuk asal Detail PO, `asal=detail`. Form memeriksa ulang status PO melalui katalog sebelum memuat barang. Hak akses tetap mengikuti penjaga CK dan pemeriksaan database.
- Cetak A4 memakai SKU satuan lalu SKU bahan, mengabaikan SKU sementara impor pada kedua tingkat. Cetak memakai nilai subtotal tersimpan bila tersedia.

## Filter tanggal dan Kategori

- Kalender rentang mengikuti salinan komponen C#3 dari `origin/codex/p5` (`5a911dd`). P4 memakai tombol dari komponen prototipe Gaya B agar tinggi dan gaya garisnya sama dengan Supplier dan Status. Rentang awal kosong agar semua tanggal tampil.
- Dialog Atur Barang memakai komponen faceted yang sama dengan daftar. Beberapa kategori bisa dipilih sekaligus. Urutan Nama memakai pembanding bahasa Indonesia.

## Tinjauan Owner kedua, 27 November

- Aksi daftar dan detail memakai aturan status yang sama. Daftar memilih ikon ber-tooltip atau menu titik tiga dari jumlah aksi terbanyak di daftar.
- Migrasi `20261127000400_ck_p4_hapus_draf_nomor_supplier.sql` menambah dua fungsi hapus draf. Keduanya mengunci dokumen sebelum cek status, menghapus baris dan riwayat di transaksi yang sama, dan mempertahankan nomor yang sudah terbit. Fungsi Void PO dan Faktur juga mengunci dokumen dan menolak draf. Akses mengikuti peran CK, yaitu Owner, Manager, dan Inventory.
- No. Faktur Supplier disimpan terpisah dari nomor sistem, dibatasi 50 karakter di form dan database, dan bisa dipakai untuk mencari Faktur. Nomor dari dokumen lama tetap kosong. Permintaan simpan dari pemanggil lama yang belum mengirim kolom baru mempertahankan nilai yang ada. Detail membaca kontak dari data supplier saat ini.
- Tabel Faktur menggunakan kolom Produk beku saat digulir, angka rata kanan, serta Total yang tetap bisa diisi untuk alur nominal pembelian. Baris PO lengkap terkunci. Catatan memakai kartu tersendiri, dengan label Catatan di cetak PO.
- Pemilih tanggal dan pilihan komponen bersama, breadcrumb, serta status menu samping mengikuti pembagian wilayah putaran ini. P4 hanya membatasi lebar nama produk di tabel. Batas nama baru pada master dan impor ada di P3.

## Perbaikan tinjauan PM

Migrasi `20261127000600_ck_p4_hapus_draf_jsonb.sql` mengganti kedua fungsi hapus draf P4 dengan kontrak `data jsonb` berisi ID, seragam dengan P5. Fungsi memeriksa peran sebelum membaca ID. Migrasi awal tetap utuh karena sudah diterapkan di Staging. Tabel penerimaan Faktur memberi ruang utama untuk Produk pada laptop dan membatasi tampilan nama hingga dua baris. Detail memakai label Supplier seperti form.

## Tambahan 5

Keputusan 156 menghapus aksi Salin teks dari detail dan daftar Purchase Order. Bilah detail PO final memakai tombol langsung untuk Void dan Cetak, serta Buat Faktur Pembelian saat status Menunggu atau Diproses.

## Putaran C · Navigasi Central Kitchen

Data Utama berada setelah Beranda Central Kitchen dan berisi Bahan Baku serta Supplier. Pembelian berisi Purchase Order dan Faktur Pembelian. Menu samping memakai grup ruang kerja, sedangkan pencarian menyaring Contoh gaya. Rute Contoh Komponen tetap tersedia lewat alamat langsung.

Breadcrumb grup di CK memakai menu dengan indikator halaman aktif dan mendukung navigasi keyboard. Tautan Central Kitchen kembali ke Beranda. Aturan klik grup Putaran C menggantikan perilaku buka menu pertama dari U15.

## Langkah 15 · Temuan awal Staging

Keterangan U27 memakai satu blok 36 px dengan nama 20 px di atas dan keterangan 16 px di bawah. Kedua teks bisa dipotong dengan elipsis dan dibaca lengkap lewat tooltip. Tabel transaksi memakai nama barang sesuai U26. Pencarian Atur Barang dan format cetak PO tetap memakai SKU.

Kolom harga dan nilai PO/Faktur memakai opsi `angka` dari tabel bersama untuk judul dan isi. Opsi yang sama dipakai di cetak PO.
