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

Dengan izin PM, `central-kitchen/purchase-order/{pembelian,isian-pembelian}.tsx` memasang kartu Pengambilan dan dialog Konfirmasi hanya untuk Purchasing di Faktur. Kartu mengikuti `kartuIsian` dan dialog memakai tombol Faktur yang sudah ada. Tanggal di luar rute ditolak saat dipilih, termasuk Tidak jalan dan Diganti. Alamat lain wajib diisi. Draf memakai pengaturan terakhir yang sah, dan pengaturan yang tidak diedit tidak dikirim ulang pada saat Final.

Peninjau kedua menemukan risiko perubahan hilang saat sesi disegarkan, perubahan terbuang saat Batal, dan aksi konfirmasi tersisa setelah Void. Perubahan lokal sekarang dipertahankan selama pemuatan jadwal. Simpan menunggu jadwal bila isian pengambilan berubah. Batal memakai dialog Buang perubahan, dan konfirmasi hanya tersedia untuk Faktur Diterima yang menunggu keputusan.

## 5. Ambil barang

Daftar menggunakan TabelCK dan pola filter Broadcast. Faktur beku di kiri, Status di kolom kedua dan tindakan di kanan. Barang menampilkan dua nama dan membuka daftar lengkap lewat “+N lainnya”. Dialog laporan mengikuti pola popup CK dan memakai kompresi serta GPS CheckPoint. GPS disimpan tanpa penilaian radius. Koreksi Owner/Manager disimpan terpisah dari hasil laporan. Pembatalan manual masih dapat dikoreksi selama Faktur aktif.

Folder berisi komponen layar, menunggu rute dan akses workspace P35.

## 7. Hapus Request jemput barang

Grup Inventory dan satu-satunya tautan lama di Head Office dihapus. Hak workspace serta menu Central Kitchen bagi Inventory tetap sama. Daftar area per peran dan pencarian menu punya tes yang diperbarui.

## 8. Retensi foto dan pemberitahuan

Cron harian memilih sampai 500 objek privat berumur 60 hari, termasuk unggahan tanpa catatan. Edge Function `logistik-retensi` menghapus lewat [Storage API](https://supabase.com/docs/guides/storage/management/delete-objects). Catatan pengiriman tetap tersimpan. Berkas yang berumur lebih dari 72 jam tidak dapat ditautkan ke catatan baru, agar retensi tidak balapan dengan pelaporan. Kegagalan penghapusan tidak menandai berkas sebagai terhapus dan daftar diperiksa lagi pada jadwal berikutnya.

Aktivasi oleh PM setelah digabung mengikuti pola cron Dokumen. Pasang fungsi Edge dengan `--no-verify-jwt`, isi `LOGISTIK_CRON_SECRET` di Edge, lalu isi `logistik_cron_secret` yang sama dan `logistik_project_url` di Vault. Tanpa konfigurasi, cron tidak mengirim permintaan. Workflow deploy berada di luar wilayah P38 dan belum diubah. Pemberitahuan ke Purchasing menunggu P35 masuk main.

## Sisa untuk PM

- P35 belum masuk main. Setelah PM memberi aba-aba, sambungkan halaman CheckPoint, Atur rute, dan Ambil barang, teruskan pemberitahuan ke pembuat Faktur melalui lonceng, lalu kerjakan Laporan CheckPoint dan centang massal terakhir.
- Alur dan bukti visual 360/1280 untuk layar Logistik, termasuk kartu Laporan CheckPoint terbuka, menyusul setelah halaman P35 tersedia.
- Pasang dan uji jadwal penghapusan pada lingkungan target sesuai wewenang PM.

## Perlu keputusan Owner

- Isi titik GPS dan radius operasional sebelum uji HP di lapangan. Nilai saat ini fiktif. Belum ada keputusan bisnis tambahan.
