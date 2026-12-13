# DEV P90 · Data contoh Alur 4

Owner mengizinkan lonceng Maintenance bawaan di Staging pada 14 Desember 2026. Empat laporan baru mengirim empat lonceng ke setiap akun Owner dan Manager yang berhak. **Valid** dan **Belum sesuai** masing-masing mengirim satu lonceng ke setiap akun Logistik yang berhak. Teks bawaan “perlu divalidasi” juga berlaku untuk dua laporan yang sudah siap diverifikasi. Pemicu aplikasi tetap aktif dan memakai aturan penerima yang ada.

## Bentuk data

- Satu karyawan fiktif `CONTOH P90` di Head Office, tersembunyi, tanpa akun, kewajiban absen, kontak, tarif atau data bayar. ID dan penanda pendaftaran diturunkan dari nama tetap P90.
- Empat laporan Maintenance dibuat pada 1 Desember 2026 WIB. Bagian ketiga nomor tetap angka dan akhiran `P90` memberi ruang nama terpisah dari nomor resmi. Dua laporan sudah Valid, Sendiri, mulai dan selesai, dengan nominal manual Rp0 serta catatan dan riwayat konsisten. Jatuh tempo 20 Desember 2026.
- Empat CheckPoint berjenis Tiba menggunakan titik outlet aktif dan tanggal Desember yang sudah lewat. Alat mengambil paling banyak satu pencatatan per tanggal, melewati kombinasi yang sudah terpakai dan hari rute berstatus Tidak jalan atau Diganti. Dua baris Perlu dicek karena GPS tidak tersedia. Dua lainnya menunjukkan Tepat dan Telat dengan jam dan batas sintetis. Lokasi, titik, dan rute yang sudah ada tetap sama. Foto kosong.
- Daftar, penghitung dan kartu **Maintenance** serta **Laporan CheckPoint** ikut berubah. **Tugas maintenance** dapat menampilkan laporan contoh yang Valid sesuai akses Logistik. Jangan menekan **Final** Maintenance untuk bulan yang berisi contoh.

## Transaksi dan efek

- `cek` membuat potret baca saja. `isi` dan `hapus` memakai transaksi serializable. Kunci tabel diperoleh sebelum potret pertama. Kondisi lokasi, tanggal, identitas, rujukan, dan bulan Maintenance diperiksa dalam transaksi. Benturan kunci menghentikan job. Hasil yang berbeda membatalkan seluruh tulisan.
- Pengisian memeriksa katalog pemicu dan seluruh lonceng yang dihasilkan, termasuk penerima, judul, teks, tautan, dan jumlah. Set lengkap dilewati tanpa menulis kembali data. Data parsial atau identitas tumpang tindih ditahan.
- Penghapusan memeriksa penanda dan kepemilikan data. Relasi yang mengarah ke set P90 diperiksa sebelum penghapusan. Lonceng terhapus hanya jika tautan persis menuju laporan P90, termasuk tautan **Tugas maintenance**. Bulan yang terkunci, rujukan asing atau set yang meragukan ditahan dan dikembalikan sebagai jumlah agregat.
- Pemicu yang ditemukan pada tabel sasaran mencatat versi tarif karyawan, membuat lonceng Maintenance, dan memeriksa umur foto CheckPoint. Tarif kosong tidak membuat versi dan foto kosong lolos. Tugas terjadwal Maintenance dan Logistik menangani retensi foto berdasarkan objek yang sudah ada. Baris P90 tidak punya objek foto dan tidak mengubah himpunan objek yang memenuhi syarat penghapusan. Tidak ada jalur ke WA, Wallet, Faktur atau stok dari pemicu yang dipakai P90.
- Uji gaji membandingkan perhitungan domain dengan masukan dan overlay database untuk November 2026 hingga Januari 2027, sebelum isi, sesudah isi, dan sesudah semua putusan. Terdapat karyawan pembanding dengan kehadiran sah agar tes juga memeriksa hasil gaji yang terisi.

## Operasi Orchestrator

1. Tinjau perubahan, pastikan CI cabang dan `main` lulus dan versi migrasi Staging sesuai. Pastikan izin pengisian satu kali masih tersedia.
2. Jalankan **Data contoh Alur 4 P90 Staging** dari `main` dengan **cek**. Sebelum pengisian, harapkan `aman=true`, lokasi, slot, dan bulan terbuka, serta semua jumlah nol. Berhenti jika hasil berbeda.
3. Jalankan **isi** sekali. Izin habis saat dipicu, termasuk bila job gagal. Hasil sukses adalah `terisi`, satu karyawan, empat Maintenance, empat CheckPoint, sembilan penanda cocok dan nol tertahan. Jumlah lonceng adalah empat kali jumlah akun Owner dan Manager yang berhak. Galat yang ambigu diperiksa lewat **cek**.
4. Setelah Owner menguji, **cek** tetap melaporkan sembilan penanda cocok jika data masih utuh. Aksi **hapus** disimpan untuk izin Owner tersendiri.
5. Workflow berbagi antrean migrasi Staging dan memakai koneksi DB serta CA yang sudah ada. TLS memverifikasi host dan sertifikat. Job tulis menolak percobaan kedua. Pemeriksaan awal, hasil dan galat publik hanya mengeluarkan status, nilai benar atau salah, dan hitungan.

## Sisa untuk PM

CI GitHub, hasil Staging, dan penerima lonceng Staging menunggu peninjauan, penggabungan dan pengisian oleh Orchestrator. Preview cabang menunjukkan aplikasi yang ada. Data contoh baru tersedia di Staging setelah operasi yang diizinkan.
