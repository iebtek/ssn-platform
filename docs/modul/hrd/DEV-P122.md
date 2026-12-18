# DEV P122 · Kompensasi dan Data diri

## Kompensasi

- Konfirmasi final Owner melalui Orchestrator menetapkan bahwa semua jabatan bisa mengajukan Kompensasi pribadi bila karyawan aktif, akun tertaut masih berhak, dan **Tampil di Web** aktif. Penerima awal berasal dari sesi pengaju dan pilihan rekan terbatas pada lokasi yang sama. Pemeriksaan sesi di server memakai `hrd.karyawan_komunikasi()`. Akun aktif tertaut ditolak saat Tampil di Web mati, termasuk peran selain Crew.
- `hrd_m2_konteks` menerima jenis Kompensasi dan hanya mengirim data pengaju, tanggal server dan rekan untuk formulir itu. Pengajuan memakai jalur simpan M2 yang sama, termasuk kunci periode, kunci orang dan tanggal, serta nominal dari pengaturan. Pesan duplikat milik pengaju menyertakan nomor sendiri. Jika pengajuan terdahulu milik akun lain, server hanya mengirim “Kompensasi sudah pernah diajukan.” Pengajuan yang Ditolak dikecualikan.
- Form mengikuti pemilih tanggal, isian dan bilah aksi M2 yang sudah dipakai Perizinan dan Banding. Bilah form Kompensasi mengikuti contoh laptop di Hub dengan Batal di kiri dan Kirim di kanan. Di HP kedua aksi langsung sebaris. Daftar pribadi tetap memakai `DaftarM2` dan `TabelCK`.

| Pemanggil | Pengajuan pribadi P122 | Data sensitif |
| --- | --- | --- |
| Crew aktif tertaut dan tampil di web | Kompensasi, Perizinan dan Banding seperti hak sebelumnya | Membuka tiga bidang sendiri tanpa audit pembukaan |
| Owner atau HRD aktif tertaut dan tampil di web | Kompensasi, Perizinan dan Banding seperti hak sebelumnya | Jalur petugas atas karyawan yang dipilih, dengan audit |
| Manager aktif tertaut dan tampil di web | Kompensasi, Perizinan dan Banding seperti hak sebelumnya | Data kerja, akun dan riwayat sesuai izin sebelumnya |
| Finance, Inventory, Logistik dan Purchasing aktif tertaut dan tampil di web | Kompensasi sendiri, termasuk status Menunggu HRD | Hak pembukaan yang baru tertutup |
| Anonim, tanpa tautan, resign efektif, akses dicabut, atau Tampil di Web mati | Kompensasi pribadi tertutup | Fungsi Crew membutuhkan sesi Crew dengan tautan aktif dan Tampil di Web |

Verifikasi, Pembayaran karyawan, Wallet, status, nilai historis, dan hak transfer tetap memakai jalur petugas yang sudah ada. Saat akun petugas tidak punya tautan, hak petugas mengikuti peran yang sudah berlaku.

## Data diri

- Panel memakai kartu informasi Data Karyawan dan Data diri serta tombol outline ukuran ikon. Email login berasal dari akun Auth yang ditautkan. NIK, nomor rekening dan email login penuh hanya diminta lewat tombol mata. Nilai kembali tersamar setelah dua menit, saat tab disembunyikan, keluar dari layar, berganti karyawan, atau saat tombol samarkan ditekan. Respons tertunda diabaikan ketika permintaan sudah dibatalkan di layar.
- `hrd_buka_rahasia` menulis satu catatan pembukaan petugas sebelum mengembalikan nilai. Riwayat menyimpan pelaku, subjek, peran saat pembukaan, waktu dan jenis bidang. Ringkasan **Terakhir dilihat oleh** memakai pembukaan terbaru walau Riwayat yang ditampilkan hanya memuat 50 aktivitas. Kontak dan e-wallet masih bisa dibuka petugas melalui tombol terpisah dan dicatat. Foto KTP tetap memakai jalurnya sendiri.
- `hrd_buka_data_diri()` hanya menerima sesi Crew dan menentukan subjek dari tautan akun. Tabel HRD tetap tertutup untuk klien. Ganti peran, onboarding dan persetujuan perubahan data tetap memakai jalur lama. Tautan `/head-office/data-karyawan/?id=…` memakai pemeriksaan rute yang sama dengan menu dan pemeriksaan detail di server.

## Migrasi dan sisa untuk PM

- `20261222000000_p122_kompensasi_pribadi.sql` memperbarui fungsi pengajuan efektif setelah P97. `20261222000001_p122_data_diri_sensitif.sql` menambah proyeksi dan audit pembukaan. Cast tipe di antarmuka mengikuti kontrak HRD yang sudah ada di folder Data Karyawan.
- `tests/p37-pengajuan.spec.ts` menyesuaikan regresi lonceng agar Crew yang memenuhi syarat bisa membuka Kompensasi pribadi. Pemeriksaan penolakan rute Head Office dan pembacaan hasil Perizinan lewat lonceng tetap diuji. Spesifikasi P122 memeriksa akses aktif dan nonaktif serta badan respons RPC dan pesan layar untuk kedua jenis duplikat.
- Bilah Kompensasi memakai pengaturan tata letak `BilahAksi` yang sudah tersedia. Form Perizinan dan Banding memakai susunan yang sudah berlaku. Hub mendapat pola panel sensitif yang dipakai detail Data Karyawan dan Data diri Crew.
- PM perlu menyelaraskan PRD M2 pada baris 14, 22, 27 dan 72 dengan aturan akun aktif tertaut dan Tampil di Web aktif tanpa syarat jabatan. Baris 46 perlu mencatat pengaju sebagai penerima awal dan aturan pesan duplikat dari server. Hak mengubah penerima saat verifikasi mengikuti jalur yang sudah berlaku.
- Peninjauan independen aplikasi dan database, urutan migrasi saat gabung, serta verifikasi CI untuk commit yang ditinjau tetap ditangani Orchestrator.

## Penjagaan muatan Rekap

- Tes P48 menunggu status aksesibilitas `Memuat dokumen…` hilang atau baris data pertama muncul sebelum mencari Crew sintetis. Asersi baris tetap ada dengan batas 30 detik. Titik Rekap kedua setelah navigasi langsung memakai helper yang sama. Tes P48 yang memakai RPC tiruan tidak diberi jeda tambahan karena responsnya sudah langsung tersedia. Tes P88 menunggu kondisi selesai setelah setiap respons RPC bulan.
- Pengukuran jalur lokal dengan 140 karyawan sintetis tambahan mencatat RPC Rekap sekitar 1.506 ms dalam transaksi rollback. Fixture P122 dibersihkan per test dan tidak ada fixture spec lain yang ditemukan bocor pada jalur yang diuji.

## Isolasi data uji Playwright

- Fixture P122 memberi tanggal mulai kerja pada hari uji menurut WIB agar Rekap Absen tidak menghitung riwayat sebelum karyawan sintetis mulai. Setelah tiap skenario, fixture menghapus pengajuan dan riwayat yang dibuat skenario, karyawan, data sensitif yang terkait, akun, serta undangannya dengan ID yang dicatat saat membuat data. Perubahan ini ada di spesifikasi Playwright P122.
- CI 50170261834 percobaan 1 melaporkan baris Rekap hilang pada P48 dan HTTP 500 dari RPC Rekap pada P88. Pengukuran lokal menunjukkan fixture aktif tanpa tanggal mulai menambah beban kueri. Bagian WebKit 1/3 berhenti saat port Supabase runner sudah terpakai. Konfigurasi CI tetap menjadi wilayah PM.
