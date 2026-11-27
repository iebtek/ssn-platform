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

## Putaran B · Kalender, Select dan CI

- P4/P5 serta Contoh Komponen kini memakai RentangTanggal, PilihTanggal, dan Pilihan dari `_bersama/`. PilihTanggal memakai tampilan kalender yang sama, menampilkan satu bulan, dan menyimpan pilihan saat satu hari diklik. Daftar Stok tetap bawaan Bulan Ini. Hapus filter tersedia di daftar dokumen yang bawaannya semua tanggal. Mengubah periode mengembalikan paging ke halaman pertama dan mempertahankan ukuran halaman.
- CI membaca perubahan cabang `codex/*` terhadap `origin/main`. Bahan/Supplier memicu P3, PO/Faktur memicu P4 dan Faktur, stok memicu P5. Browser juga menjalankan spec yang diubah serta `bersama-komponen` dan `p3-peraga`. Perubahan bersama dan jalur kode yang belum dipetakan memicu suite browser penuh. Push dokumen saja ke main melewati langkah tes. Main dengan perubahan kode tetap memakai suite penuh. Contoh satu perubahan halaman memilih 7 skenario untuk Contoh Komponen, 41 untuk Bahan Baku, 22 untuk PO, dan 25 untuk Daftar Stok.
- Tema gelap di Chromium 1280. Daftar Playwright untuk alur utama berkurang dari 192 menjadi 150 skenario, hemat 42 skenario (22%). Tiga skenario alamat aplikasi lama kosong tetap pada langkah terpisah. Perbandingan waktu lokal dan runner GitHub perlu memperhitungkan perangkat dan jaringan.
- Cache browser memakai versi Playwright, OS dan arsitektur. Langkah instalasi browser serta pustaka sistem di dua run lama (46001899982, 45999140169) memakan 46 dan 44 detik. Pemeriksaan instalasi dengan biner lokal tersedia memakan 0,72 detik di Mac, di luar instalasi pustaka dan pengunduhan cache. Waktu CI dengan cache hit menunggu pengukuran di GitHub.
- Percobaan cache Docker untuk lima image jalur 1 menghasilkan arsip 641 MiB. Simpan dan kompres memakan 20,29 detik, pemuatan ulang lokal 11,20 detik dengan image masih tersedia. Langkah Supabase lama di dua run CI memakan 64 dan 81 detik termasuk boot database. Karena pemuatan lokal belum menghitung unduhan cache dan penerapan layer di runner kosong, percepatan belum terbukti. Cache image belum dipasang.
- Fixture tes komponen dulu dilayani oleh server pengembangan sambil mengompilasi dependensi. Gaya yang selesai dipasang belum menjadi tanda React sudah merender Catatan, dan optimizer masih bisa memuat ulang halaman saat menemukan dependensi. Sekarang fixture dibundel sebelum server melayani halaman. Tes menunggu judul yang dirender React, baru memasang stylesheet dan memeriksa Catatan, dengan batas waktu aslinya.

## Pemuat CK dan sesi tab

Supabase JS tetap di `2.119.2 → 2.119.2`. Repo sudah memakai rilis stabil yang tercantum di GitHub. SDK telah menghapus ketergantungan bawaan ke Web Locks sejak 2.107.0. Klien SSN memakai antrean lokal eksplisit. Bila antrean tertahan, pekerjaan boleh berjalan setelah 5 detik. Dua tab dapat menyegarkan token bersamaan karena antrean tidak dibagi antartab. Risiko persaingan refresh diterima agar tab aktif tidak ikut macet. Keberhasilan pertukaran token di dua tab sungguhan pada Staging belum diperiksa. [Rilis Supabase JS](https://github.com/supabase/supabase-js/releases) · [Perubahan koordinasi Auth](https://github.com/supabase/supabase-js/blob/master/packages/core/auth-js/migrations/lockless-coordination.md)

Setelah tab kembali aktif dari latar selama 60 detik, layout CK meminta refresh sesi dan kemudian memberi sinyal untuk memperbarui data layar. Form pembelian yang sedang diedit mempertahankan isian lokalnya. Transport membaca data CK dengan batas 15 detik, termasuk membaca isi respons, dan mengulang satu kali ketika transport gagal. Galat database diteruskan ke penanganan layar yang ada. Perintah simpan, hapus dan Void tidak dikirim ulang otomatis. PostgREST memakai kebijakan retry aplikasi untuk menghindari dua lapis pengulangan.

Playwright mensimulasikan Web Locks yang tertahan. Simulasi membuktikan layar tetap memuat data tanpa Web Locks, sementara penyebab kejadian asli di Staging belum terkonfirmasi. [Laporan Supabase #2013](https://github.com/supabase/supabase-js/issues/2013)

## Putaran C

Tabel CK berbagi pembatas teks satu baris, tinggi isian 36 px, dan tampilan nilai lengkap lewat atribut judul. Teks konversi tetap tampil untuk satuan yang berbeda, sejajar dengan jumlah agar tinggi baris seragam. Tabel detail dan formulir memakai ukuran awal 10 serta pilihan 10/25/50/100. Status CK memakai ikon dan label yang sama di daftar, judul, filter yang menampilkan lencana, serta Riwayat status. Riwayat menampilkan tanggal dan jam WIB.

Peramban tanpa `AbortSignal.any` atau `AbortSignal.timeout` memakai `AbortController`, pewaktu yang dibersihkan setelah permintaan, dan penerusan sinyal pembatalan. Playwright menjalankan skenario PO dengan kedua API modern dihapus dari konteks browser.

### Integrasi Putaran C

Cabang `codex/p3` menggabungkan `origin/main`, `origin/codex/p4` (`2a3a720`) dan `origin/codex/p5` (`d8e0f72`). Git menggabungkan perubahan tes Data Induk secara otomatis. Kedua perubahan tetap tercakup, yaitu nama lama satu baris dengan teks lengkap pada judul dan label Nama satuan mengikuti tabel baru. Penggabungan selesai tanpa konflik manual.

Daftar Stok membatasi lebar nama di HP agar nama panjang terpotong dengan elipsis. Tabel Satuan Bahan memakai tinggi isian dan lencana status dari komponen CK bersama. Kolom status membaca nilai satuan yang tersimpan.

## Langkah 15 · C#1

Commit awal `90a8e5b` dikirim sebelum matriks akses. `KepalaDetail` menerima tautan Kembali, judul, status, dan identitas. Layar pembelian dan stok menggunakannya pada blok kepala. Untuk U25, `TabelCK` menerima `kolomAngka` berisi nama kolom. Tabel yang merakit baris sendiri memakai prop `angka` pada `TableHead` dan `TableCell`. Harga, modal, dan konversi di tabel Satuan Bahan memakai opsi tersebut. SKU dan telepon merupakan identitas teks.

Data Utama mempertahankan data yang sudah dimuat saat penyegaran sesi gagal. Form yang sedang dibuka tetap aktif dan menampilkan Coba lagi. Pengambilan ulang dari form tidak mereset isian lokal. Tes akses memakai sesi dan data fiktif yang dibuat sendiri untuk setiap skenario. Aturan SQL ditambah melalui pgTAP. Tidak ada migrasi.

### Integrasi langkah 15

Merge `81ff3d8` memasukkan `a7140e4` (P4) dan `cf3eac0` (P5). Konflik tunggal di `tests/p5-ui.spec.ts` diselesaikan dengan nama U24 yang tepat untuk tiap rute. Ukuran 36 px berasal dari tombol bawaan di tiap layar. Commit kepala detail hanya menyentuh blok judul dan perubahan Data Utama hanya mengatur tombol P3. Tombol Buat Dokumen dan Simpan Final kini memakai kelas bersama untuk minimal 44 px di HP.

Tes alur Pembelian dan Stok memakai pemeriksaan koneksi di `sesiUji`, yang membatasi penyiapan data ke Supabase lokal. Dengan begitu, kedua alur dapat dijalankan sekaligus dari jalur 1. Tes pemilih ukuran halaman menunggu opsi yang disorot mendapat fokus sebelum mengirim Enter. Tes Pembelian menunggu formulir siap dan aksi detail aktif kembali setelah simpan, lalu memeriksa pesan keberhasilan. Uji kerangka detail PO memakai katalog kecil dan menahan permintaan baris sampai tes membuktikan kerangkanya tampil.
