# P5 · Stok CK

Daftar Stok membaca katalog bahan dan produk serta rekap periode dari P2b. Periode awal adalah bulan berjalan sampai hari ini di Jakarta. Status pada daftar mengikuti saldo akhir periode dan pengaturan monitor barang. Detail Stok menampilkan saldo sekarang. Pencarian mencakup nama dan SKU.

- Kolom utama tampil saat dibuka. Panel Kolom mengatur rincian per kelompok. Pada fase 1 seluruh Masuk berasal dari Faktur dan seluruh Keluar berasal dari Terbuang. Nilai Void sudah diperhitungkan oleh rekap database.
- Stok Opname memakai rincian satuan, termasuk nol. Semua isian kosong berarti barang belum dihitung. Form memakai saldo pada tanggal dokumen sebagai petunjuk. Detail memakai hasil final yang disimpan dan menjumlahkan gerakan Telat Input berdasarkan ID opname patokan.
- Atur Barang menyimpan pilihan saat pencarian berganti. Tombol Pilih semua bahan memilih bahan aktif. Stok Terbuang memakai satu jumlah dan satuan pilihan pada setiap baris sesuai kontrak P2b. Simpan final dan Void memakai konfirmasi. Galat minus menyebut barang, tersedia dan diminta.
- Daftar, form, dan detail kedua dokumen memakai komponen lokal P5. Alamat detail mengikuti kesepakatan PM di Tambahan 1. Ikon mata menggunakan ID dokumen pemicu, termasuk pada baris penyesuaian.
- Pembacaan katalog memakai kolom eksplisit. Detail meminta hak lihat harga sebelum mengambil modal atau riwayat harga. P5 memakai proteksi database P1/P2b. Pembacaan daftar dibagi per 500 baris dengan urutan tetap.
- Tombol Void memakai garis merah dari token tema dan teks warna utama. Tabel dapat menerima fokus untuk digulir memakai papan ketik. Kedua keputusan mengikuti temuan axe di jalur 3.

Paket, fungsi database, dan komponen bersama yang dipakai sudah tersedia di cabang. Tes berada di `tests/p5-stok.spec.ts`.

## Tambahan 2 · Tampilan gaya B

Daftar memakai tabel, input, tombol filter dan pilihan bertanda centang dari gaya B. Menu Aksi memakai dropdown dan tombol titik tiga dari komponen platform. Form serta detail memakai kartu Faktur, field, input dan pilihan gaya B. Konfirmasi simpan atau Void memakai alert dialog. Bilah Ringkasan menghitung baris barang supaya satuan berbeda tidak dijumlahkan menjadi satu angka.

- Di Daftar Stok, klik periode di bawah judul untuk mengatur tanggal dan jenis barang. Ini menjaga posisi pencarian, Kategori, Status dan Kolom pada HP. Filter Menipis dan peringatan stok minus tetap tersedia.
- Pager mengikuti susunan prototipe, termasuk tombol pertama dan terakhir di laptop. Pilihan jumlah baris mengikuti keputusan 114. Nama status mengikuti PRD. Tautan Buka faktur menuju menu Faktur Pembelian.
- Filter memakai komposisi prototipe di wilayah P5. Saat badge jumlah pilihan tampil, nama aksesibel tombol mengikuti teks yang tampak. Penyesuaian ini diperlukan agar pemakai perintah suara bisa menyebut label yang terlihat.
- Tes visual memakai data tetap dengan tiga keadaan stok dan membandingkan properti CSS browser. Tes transaksi tetap memakai database lokal dengan data uji unik. Berkas prototipe tetap menjadi acuan baca.

## Perapian setelah tinjauan PM

Daftar, filter Jenis, dan Informasi stok memakai label Bahan dan Produk. Nilai transaksi tetap memakai jenis barang dari database. Tanggal kalender pada tabel ditampilkan dengan urutan hari/bulan/tahun tanpa konversi zona waktu. Seluruh tombol Kembali P5 memakai tombol outline ukuran standar. Pager menggunakan satu baris dengan jarak kontrol yang lebih rapat pada HP agar pilihan sampai 100 baris tetap muat.

Badge Minus memakai komponen Badge destructive dari gaya B di daftar, detail dan pilihan Status. Bila satu status dipilih, tombol filter menampilkan badge status itu. Bila beberapa dipilih, tombol menampilkan jumlah pilihan.

## Tinjauan owner 27 November · P5

- **4a–4b.** Daftar, detail, tabel isian dan pemilih memakai pembungkus tabel P5 yang sama. Tabel menampilkan bayangan saat posisi gulir horizontal melewati awal. Di pemilih, centang dan nama ikut beku. Saat rincian grup dipilih, Total ikut tampil di depan untuk menjaga konteks.
- **4c–5a.** Nama barang berada di Informasi stok. Ikon mata membuka alamat barang yang bisa dimuat ulang. Tautan dokumen membawa parameter stok, dan tautan kembali di Opname serta Terbuang memakai alamat barang tersebut. Kalender memakai tanggal WIB dan aritmetika tanggal UTC untuk menghindari pergeseran hari di zona perangkat. Preset mengikuti stkP5Preset. Menghapus tanggal di Daftar Stok menghitung seluruh periode.
- **5b–5d.** Tabel opname memakai stok sistem pada tanggal dokumen dan menampilkan hasil konversi di samping isian satuan. Nilai nol dihitung. Baris kosong boleh disimpan dalam draf. Final memerlukan sedikitnya satu angka stok fisik. Catatan per barang terpisah dari Catatan dokumen. Pesan keberhasilan memakai nomor dokumen setelah data dimuat kembali.
- **6.** Form Terbuang menampilkan saldo pada tanggal pilihan. Detail final memakai stok sebelum pengeluaran dari kartu stok, dihitung dari stok setelah dikurangi perubahan. Draf memakai saldo pada tanggal dokumen. Catatan baris lama tetap terbaca. Untuk Void, tinta badge destructive dicampur dengan token teks tema agar huruf kecil memenuhi kontras. Minus memakai varian destructive sesuai keputusan owner sebelumnya.
- Isian jumlah memformat ribuan saat mengetik dan mempertahankan koma desimal. Penyimpanan memakai pengurai angka domain yang sudah ada. Harga di Detail Stok memakai pemformat rupiah domain.

## Tambahan 4 · Keputusan 154 dan tampilan stok

- Opname dan Terbuang menyediakan Hapus, Ubah, dan Simpan Final untuk draf. Simpan Final dari Detail Dokumen memakai seluruh baris serta Catatan yang tersimpan. Daftar memakai menu titik tiga untuk draf dan dokumen final. Detail dokumen Void dibuka lewat tautan nomor dokumen.
- Migrasi `20261127000500_ck_p5_hapus_draf.sql` menambah fungsi Hapus Draf untuk Owner, Manager, dan Inventory. Penghapusan mencakup kepala, baris barang, dan riwayat draf, serta menjaga nomor yang sudah diterbitkan. Hapus, Void, dan Simpan Final saling menunggu kunci dokumen di database sebelum mengubahnya. Fungsi Void hanya menerima dokumen Tersimpan.
- Detail menampilkan isian yang tersimpan sebagai nonaktif. Catatan ada di kartu sendiri. Form memakai token latar halaman untuk isian, sehingga isian terlihat di atas kartu abu-abu pada kedua tema.
- Daftar Stok menampilkan opsi Hasil Produksi, Terjual, dan Pakai Produksi dengan nilai nol pada fase 1. Nilai total grup tetap berasal dari rekap database. Kolom angka memakai lebar dasar dan perataan yang sama. Nama barang panjang dibungkus di tabel.
- U13 dan U14 dijadwalkan di putaran komponen bersama. U15 dan U16 ditangani C#1 di kerangka aplikasi. Penegakan panjang nama di form dan database masuk wilayah data induk C#1.

## Tambahan 5 · Rincian stok dan foto Stok Terbuang

- Daftar Stok menampilkan Total Masuk, Keluar, dan Selisih Opname setiap saat. Menu Kolom menyatukan pilihan kolom biasa dan tiga sakelar rincian yang mengikuti tombol di kepala tabel. Rincian mulai tertutup pada pemuatan halaman. Baris di ketiga daftar lebih rapat di laptop.
- Stok Terbuang menampilkan label Satuan dan Alasan di kepala tabel. Label untuk pembaca layar berada di tiap isian. Opname dan Terbuang menampilkan hasil konversi di bawah isian saat satuannya berbeda dari satuan dasar.
- Foto JPEG diunggah langsung dari perangkat ke bucket privat `ck-terbuang-foto`. Unggahan memakai ID dokumen dan ID baris draf yang dipertahankan ketika dokumen diubah. Database memeriksa keberadaan foto di Storage sebelum finalisasi manual, lalu menyimpan jalurnya. Detail meminta URL sementara saat dibuka. Penghapusan draf dan pengurangan baris membersihkan foto yang tersisa lewat Storage API. Foto yang masih terikat ke baris dilindungi kebijakan hapus, termasuk setelah Void.
- Dokumen penyesuaian otomatis keputusan 99 yang baru diberi penanda `otomatis_sistem`. Penanda berasal dari jalur sistem saat baris memakai bahan terhapus. Dokumen lama tetap bisa dibaca meski belum memiliki foto.
- Storage API diaktifkan pada langkah Supabase di CI agar tes browser bisa mengunggah foto. Jalur 3 memakai direktori konfigurasi sementara dengan ID dan port jalur yang sama, serta Storage aktif. Skrip uji transaksi bersamaan menyalin skema Storage ke database uji supaya migrasi bisa dijalankan lengkap. Data uji SQL undangan dan hapus draf serta skenario browser P4 dan P5 memakai foto fiktif untuk tetap menguji keputusan stok minus dan Void.

## Putaran C · Tabel Satuan Bahan

Form Bahan Baku memakai `_bersama/tabel-dasar.tsx` untuk menampilkan satuan dalam satu tabel. Nama Satuan tetap terlihat saat tabel digeser di HP. Konversi, SKU, harga beli dan harga modal memakai kolom sendiri. Satuan dasar ditandai dengan baris abu-abu dan ikon gembok, dan nama satuan dasar bisa diisi saat membuat bahan. Tombol Tambah satuan ada di kepala kartu sampai batas tiga satuan tercapai.

## Langkah 15 · Stok fase 1

Tabel barang di form dan detail Opname serta Terbuang menampilkan nama barang. Dialog Atur Barang tetap menampilkan dan mencari SKU. Form Opname membiarkan isian kosong dan detail menampilkannya sebagai tanda pisah. Daftar Stok dan Riwayat Harga Beli memakai opsi angka bersama untuk meratakan judul dan nilai.

`tests/alur-stok.spec.ts` membuat data fiktif sendiri dan menghubungkan Faktur, Opname, Terbuang, serta Void dengan rekap bulanan dan Detail Stok. `supabase/tests/p5_buku_stok.test.sql` mencocokkan saldo setiap barang dengan jumlah perubahan buku stok. Jalankan tes SQL sesudah Playwright untuk mencakup data yang dibuat alur tersebut.
