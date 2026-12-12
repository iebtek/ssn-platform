# DEV P76 · Revisi hasil uji Jadwal

## 1 · Analisa kosong

Pakai slot aksi kartu ringkasan. Tautan Buka Omzet Majoo mengikuti izin pengelola yang sama dengan pembaca Pengaturan jadwal. Halaman tujuan membuka tab Omzet Majoo dari query, mengikuti pola Dokumen yang membaca tab dari URL.

## 2 · Pagination dialog Jadwal

Playwright Chromium 360 mengulang temuan dengan 32 calon aktif. Setelah membuka pilihan 50, tombol Batal pada dialog Radix menerima klik di posisi yang sama. Select Base UI membuka daftar di luar lapisan dialog Radix, sehingga pilihan tidak diterapkan. Perhitungan ukuran halaman sudah benar.

Tambah orang dan snapshot Riwayat versi memakai dialog Base UI, mengikuti pola Data Karyawan dan pemilih kalender. Di kedua dialog, 25 baris menjadi 32 dan navigasi berganti dari 1 dari 2 ke 1 dari 1. Pratinjau Pakai pola contoh berisi paling banyak sembilan baris, sehingga tidak punya pemilih ukuran halaman.

## 3 · Outlet asal

Kolom di Tambah orang dan Info pada tabel Jadwal memakai format kode-nama seperti Data Karyawan. Bila nama Outlet lama tidak ada pada daftar yang dimuat, tampilkan kodenya.

## 4 · Bilah simpan

Jadwal mengaktifkan pilihan sejajar bawah pada BilahAksi. Perataan dasar mengikuti isian Jumlah dan Satuan di formulir CK. Di HP tombol tetap di bawah isian sesuai pola BilahAksi.

## 5 · Tanggal berlaku

Hanya Jadwal mengisi `min` pada pemilih tanggal. Pilihan tanggal sebelum hari ini WIB dinonaktifkan sejak kalender dibuka. RPC simpan sudah menolak tanggal lampau dan tes SQL P49 membuktikannya.

## 6 · Mengganti tanggal draf

Ganti tanggal pada Outlet yang sama memperbarui data acuan dan batas versi. Isian Alasan serta roster yang sudah diubah dipertahankan, dan status anggota mengikuti tanggal baru. Draf yang diubah tetap memakai nomor revisi awal agar versi simpanan pengguna lain tidak tertimpa. Data yang belum diubah mengikuti versi efektif tanggal baru. Dialog Buang perubahan tetap dipakai ketika pindah Outlet atau memilih Batal.

### Keputusan Owner · konfirmasi ganti jadwal

Saat tanggal draf berubah, `muatDraf` membaca versi efektif pada tanggal tujuan sambil membawa susunan anggota yang sudah diubah. `hrd_jadwal_simpan` menyimpan susunan draf sebagai versi baru. `hrd.jadwal_versi_pada` memilih tanggal mulai terbaru yang sudah berlaku, lalu ID tertinggi pada tanggal yang sama. Menyimpan di tengah masa berlaku versi lain membuat draf berlaku sejak tanggal tujuan hingga versi berikutnya. Versi lama masih ada di Riwayat versi.

Pada commit 86164382, syarat tanggal tujuan sama dengan tanggal mulai versi efektif melewatkan konfirmasi bila draf disimpan sehari sesudah versi lain mulai. Simpan versi sekarang membandingkan ID versi efektif pada tanggal tujuan dengan ID versi asal susunan draf. Bila berbeda, dialog **Ganti jadwal mulai [tanggal]?** menunjukkan tanggal mulai draf dan anggota yang keluar sejak tanggal itu. Penyimpanan dalam versi asal tetap langsung. Batal menjaga tanggal, alasan, dan susunan anggota tanpa memanggil RPC. Ganti jadwal mengirim nomor revisi awal agar server menolak draf bila ada perubahan bersamaan.

Tata letak mengikuti DialogHapus (mis. Hapus Supplier) di komponen konfirmasi bersama. Fokus awal di Batal dan kembali ke Simpan versi setelah Batal. Dialog bisa digulir bila daftar nama panjang.

## 7 · Tabel kosong

TabelCK merender ilustrasi berkas untuk data kosong dan kaca pembesar ketika cari atau filter aktif. Galat tetap memakai GalatMuat. Lebar pesan mengikuti area yang terlihat saat kolom tabel bergulir. DaftarInduk meneruskan konfigurasi dan izin Finance baca saja.

| Layar | Judul | Kalimat dan aksi |
| --- | --- | --- |
| Broadcast | Belum ada broadcast | Buat broadcast pertama untuk tim. · Buat broadcast |
| Jadwal Head Office | Belum ada orang di jadwal | Tambah orang untuk mulai menyusun jadwal. · Tambah orang |
| Jadwal Crew | Belum ada jadwal terbit | Jadwal akan muncul setelah HRD menerbitkannya. |
| Omzet Majoo | Belum ada data omzet pada periode ini | Pilih berkas Majoo untuk mengisi omzet. · Pilih berkas Majoo |
| Dokumen | Belum ada dokumen | Dokumen muncul setelah folder Drive disinkronkan. |
| Kelola kategori | Belum ada kategori | Tambah kategori pertama. · Tambah kategori |
| Freelance Outlet | Belum ada freelance | Daftarkan freelance yang bekerja di Outlet ini. · Daftar freelance baru |
| Lapor kerusakan | Belum ada laporan | Laporan kerusakan Outlet ini akan muncul di sini. Formulir Lapor kerusakan sudah tampil di halaman, dengan aksi Simpan khusus formulir. |
| Atur rute | Belum ada hari rute / Belum ada pengecualian rute | Tambah hari untuk menjadwalkan rute. / Tambah pengecualian untuk tanggal tertentu. · Tambah hari / Tambah pengecualian |
| Penjualan ke Outlet | Belum ada dokumen penjualan | Buat dokumen penjualan pertama. · Buat dokumen |
| Acuan Produksi | Belum ada resep | Impor resep untuk mulai. · Import resep |
| Bahan Baku | Belum ada bahan baku | Impor data awal untuk mulai. · Import data awal |
| Acuan Packing | Belum ada acuan packing | Tambah acuan packing pertama. · Tambah Acuan Packing |

Teks pada daftar baca-saja menjelaskan dari mana data muncul, seperti shift Freelance Head Office, perubahan data karyawan, riwayat akses, laporan Maintenance, Ambil barang, CheckPoint, Pengajuan saya, Riwayat absen, Pengumuman, Panduan, Harga Produk, Log Produksi, Laporan Pembayaran, dan Pengaturan Wallet. Dialog Tambah orang, snapshot dan Riwayat versi juga punya teks khusus. Pratinjau Pakai pola selalu berisi pola 3–9 orang.

Pola kerja mingguan di Head Office adalah tabel isian dengan tombol Masuk/Libur dan baris total. Tabel itu memakai panel kosong yang sama. Purchase Order dan Faktur Pembelian memakai daftar khusus di `purchase-order/daftar.tsx` untuk kolom, filter, dan aksi dokumen yang berubah menurut jenisnya. Kartu ringkasan memakai TabelKartuRingkas. Saat rinciannya kosong, kartu memakai keadaan kosong sesuai panduan kartu. Rute Kelola pengguna mengarah ke Data Karyawan dan riwayat akses memakai TabelCK.

CI percobaan 1 menemukan dua tombol dengan label yang sama pada keadaan kosong. Tes alur lama untuk Freelance dan Penjualan kini memilih tombol di kepala halaman. Tes Atur rute memilih tombol di bilah Pengecualian rute. Fixture Penjualan membuat daftar kosong saat alur pertama dibuka supaya kedua tombol hadir ketika diuji.

## 8 · Ringkasan absen

Ringkasan Absen masuk dan shift Freelance memakai kisi dua kolom yang meregang setinggi kolom tertinggi, seperti Data diri. Kartu terakhir di kolom kanan mengisi sisa tinggi pada laptop. Di HP tinggi kartu mengikuti isinya. Judul alasan memakai label lokasi yang sama dengan Ringkasan.

## 9 · Jadwal Crew per Outlet

Tab memakai tab garis bawah seperti Jadwal Head Office. Outlet asal tampil pertama. Outlet lain ditampilkan ketika roster efektif hari ini WIB memuat Crew aktif tersebut. Setiap tab memakai versi, jam, dan roster Outlet itu. Crew dengan satu Outlet langsung melihat tabelnya.

Migrasi `20261216007600` mempertahankan nama, parameter opsional, tipe hasil, dan izin RPC. Respons tanpa parameter tetap memberi jadwal Outlet asal pada properti yang dipakai layar lama, ditambah daftar Outlet lain yang diizinkan. RPC menolak permintaan Outlet yang tidak memuat Crew pada roster efektif.

SQL lokal lulus 78 kasus. Hasil regenerasi tipe sebelum dan sesudah migrasi identik. Pembaruan penuh terhadap tipe yang tersimpan melibatkan fungsi lama dan gagal di typecheck, sehingga tipe yang tersimpan dipertahankan.

## 10 · Navigasi Pengaturan jadwal

Menu samping dan hasil Cari menu menawarkan Jadwal. Pengaturan jadwal tetap terdaftar sebagai rute internal HRD supaya akses langsung, izin per peran, dan jejak halaman tetap berfungsi. Tautan Kembali ke Jadwal mengikuti pola Riwayat versi dan Dokumen.

## 11 · Kebutuhan orang

Kontainer tab Kebutuhan orang mengikuti tinggi tabel dan isi di bawahnya. Bilah pilihan menggunakan baris yang dapat membungkus, seperti bilah pengaturan lain. Jarak di bawah tab mengikuti jarak standar antarbagiannya.

## 12 · Panduan berkas Majoo

Kedua tombol Pilih berkas Majoo membuka popup bersama. Fokus awal di Batal dan kembali ke pemicu saat popup ditutup. Pilih berkas menutup popup dan membuka jendela berkas dalam klik yang sama. Catatan pemeriksaan angka tetap tampil saat pratinjau. Tata letak dialog mengikuti formulir Tanggal merah.

## 13 · Pesan kosong utuh

Judul kosong Omzet, tabel pola, dan Jadwal Crew memakai panel yang mengikuti lebar area terlihat ketika kolomnya digeser. Keterangan Analisa menggunakan teks sesuai mockup dan dapat turun baris. Informasi versi di atas tabel Head Office dan Crew juga dapat membungkus.

## Tindak lanjut peninjau kedua

- Jadwal Crew memakai pesan tabel **Jadwal tidak tersedia** saat RPC gagal. GalatMuat tetap menyediakan aksi Coba lagi. Setelah pemuatan berhasil dengan roster kosong, tabel menampilkan **Belum ada jadwal terbit**.
- Periksa foto, kedua tab Rekap absen, Verifikasi pengajuan, dan Kompensasi membersihkan kata kunci dan semua pilihan filter tabel. Periksa foto juga membersihkan pilihan massal. Pilihan periode wajib kembali ke bulan bawaan layar. Galat Periksa foto dan Rekap tampil lewat GalatMuat, termasuk saat hasil sebelumnya masih tersedia.
- Audit pemakai TabelCK dan DaftarInduk menemukan pemilih periode di Riwayat absen, Omzet Majoo, dan Tanggal merah. Ketiganya sekarang menawarkan reset saat periode yang dipilih berbeda dari periode bawaan dan tidak berisi data. Supplier, Bahan Baku, dan Pembeli sudah memakai reset DaftarInduk. Tab navigasi tanpa filter data serta tabel yang tidak memiliki kontrol cari atau filter tidak memiliki tombol reset. Contoh DaftarDokumen pada halaman demonstrasi komponen berada di luar layar operasional P76.
- Tes Log Produksi memeriksa awalan judul kosong agar dapat mendeteksi pesan yang muncul terlalu dini selama daftar masih dimuat.

## Sisa untuk PM

- Tipe database dari skema lokal sudah dibandingkan sebelum dan sesudah P76. Regenerasi penuh terhadap tipe lama di repo menghasilkan perubahan lintas modul dan memerlukan penyesuaian pemakai di `packages/db/src/client.ts`.
- Galat dan tata letak daftar khusus Purchase Order serta Faktur Pembelian tetap mengikuti `apps/web/app/central-kitchen/purchase-order/daftar.tsx`. Contoh DaftarDokumen di `central-kitchen/contoh-komponen/page.tsx` memakai pesan kosong dari `_bersama/dokumen.tsx`. Kartu ringkasan memakai aturan kosong khusus di `_bersama/kartu-ringkas-bertab.tsx`.
- Uji Owner di Staging dan HP fisik setelah CI cabang.
