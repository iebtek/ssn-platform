# DEV P38 · Logistik dan Ambil barang

## 1. Aturan domain

Batas tiba mengikuti urutan kedatangan yang dijadwalkan, bukan urutan daftar outlet. Urutan tambahan memakai batas terakhir. Tambah rute menyertakan outlet tambahan tanpa mengganti jam rutin. Tidak jalan dan Diganti mengecualikan tanggal. Pengiriman di luar jadwal masuk Perlu dicek. Setujui menghitungnya tepat dan Tolak mengecualikannya. Ketentuan offline dan penerimaan otomatis memakai 72 jam. Tanggal pengambilan memakai hari WIB.

## 2. Atur rute

Menu memakai dua TabelCK, mengikuti daftar kategori Dokumen dan aksi baris CK. Hari yang terisi menjadi rute aktif. Pemilik dapat menambah hari kosong dan menghapus hari tanpa ketergantungan. Pengecualian harian memakai satu baris per tanggal. Tambah rute pada hari kosong membutuhkan batas jam. Titik dan radius disimpan di tabel dengan akses terbatas. Nilai awal titik adalah simulasi dan perlu diganti sebelum uji lapangan.

## 3. CheckPoint

Rute hari ini, form foto/GPS, dan bilah aksi memakai komponen aplikasi. Server menyimpan jam penerimaan dan memeriksa jarak, alasan lokasi, keterlambatan, serta umur catatan. Jam perangkat disimpan terpisah untuk catatan offline. UUID pengiriman dan kunci tanggal/jenis/tujuan mencegah duplikasi. Kedatangan offline diurutkan ulang menurut waktu kejadian. Foto dikompres di perangkat dan dibuka melalui akses Storage yang dibatasi per peran.

Antrean foto dan isian disimpan per akun di IndexedDB. Pengiriman otomatis berjalan saat halaman terbuka kembali atau perangkat tersambung saat halaman aktif. Penggunaan offline dimulai dari halaman yang sudah memuat rute. Pengiriman saat aplikasi ditutup dan membuka halaman dari awal tanpa jaringan belum dicakup.

### Tindak lanjut peninjau kedua

Koneksi yang kembali selama pengiriman berjalan menjadwalkan satu percobaan lagi setelah pengiriman sebelumnya berakhir. Pilihan foto terakhir memenangkan hasil kompresi. Pengecualian rute terkini dipakai untuk menentukan status, dengan jam pencatatan asli tetap tersimpan.

## 4. Pengambilan dari Faktur

Migrasi menambahkan pengambilan sebagai bagian dari transaksi simpan Faktur. RPC tetap menerima payload lama. Payload pengambilan hanya tersedia bagi Purchasing pembuat Faktur, dan tanggal hari rute serta alamat lain diperiksa di server. Draf menyimpan pengaturan tetapi tidak masuk daftar Logistik. Konfirmasi oleh pembuat Faktur tersedia selama 72 jam, setelah itu laporan diterima otomatis. Faktur Void tampil sebagai Dibatalkan.

Komponen form dan dialog mengikuti kartu Faktur dan dialog konfirmasi yang ada. Pemasangan komponen menunggu izin PM untuk menambah slot, mengelola state perubahan, dan meneruskan payload di `central-kitchen/purchase-order/{pembelian,isian-pembelian}.tsx`. Kedua berkas itu belum diubah.

## 5. Ambil barang

Daftar menggunakan TabelCK dan pola filter Broadcast. Faktur beku di kiri, Status di kolom kedua dan tindakan di kanan. Barang menampilkan dua nama dan membuka daftar lengkap lewat “+N lainnya”. Dialog laporan mengikuti pola popup CK dan memakai kompresi serta GPS CheckPoint. GPS disimpan tanpa penilaian radius. Koreksi Owner/Manager disimpan terpisah dari hasil laporan. Pembatalan manual masih dapat dikoreksi selama Faktur aktif.

Folder berisi komponen layar, menunggu rute dan akses workspace P35.

## 7. Hapus Request jemput barang

Grup Inventory dan satu-satunya tautan lama di Head Office dihapus. Hak workspace serta menu Central Kitchen bagi Inventory tetap sama. Daftar area per peran dan pencarian menu punya tes yang diperbarui.
