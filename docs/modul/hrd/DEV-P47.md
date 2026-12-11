# DEV P47 · Riwayat absen dan Banding

## Yang berubah

- Riwayat absen Team Outlet membaca kalender pribadi WIB melalui `hrd_riwayat_absen`. Sumbernya `hrd.absen_kejadian`, jam kerja efektif P46, dan putusan M2. Perpindahan bulan tetap bisa dipakai untuk melihat bulan lalu sebagai riwayat saat Banding normal sudah ditutup.
- `hitungJamAbsen` memisahkan menit aktual, telat yang tampil, dasar denda, dan jam dibayar. Batas jam Outlet 12 dan pembulatan mulai 11,5. Lembur Outlet dihitung per hari yang disetujui. Lembur CK dihitung per menit setelah jam pulang efektif ditambah keterlambatan, dengan batas jam harian. Izin Masuk sebagian mengganti jam masuk sesuai kolom Q Sheet. Jam pulang izin dipakai untuk penanda Pulang cepat. Titik awal lembur CK tetap memakai jam pulang berlaku.
- Versi awal CK dari P46 dibagi pada 17 November 2026 sesuai versi lama dan baru di Sheet. Migrasi melengkapi versi pada entri bawaan yang masih memakai jam baru untuk semua tanggal. Jam kosong diberi nol sampai Banding disetujui. Hasil persetujuan masuk perhitungan dari `hrd.pengajuan` sehingga kejadian P46 dan buktinya tetap utuh.
- **BUG-18 tercakup.** `hrd_m2_ajukan` memakai satu batas server untuk formulir manual dan tautan Riwayat. Tanggal 2 bulan berikutnya masih terbuka sepanjang menit 23.59 WIB. Konteks formulir berhenti mengirim setelan manual. Daftar M2 menyembunyikan penanda Terlambat historis dan server tidak menambah penanda baru. Koreksi penolakan sesudah batas ditandai untuk TF 2 bila periode terbuka saat pengajuan diterima. Putusan juga memeriksa status tutup periode.
- Tujuan lonceng M2 membuka Banding terkait dari `DaftarM2`. Penerima, status dibaca, dan aksi pemeriksaan memakai jalur M2 yang sudah ada. Pembacaan detail tetap mengikuti peran.
- Tampilan meniru daftar Pengajuan saya untuk tabel, kolom Aksi dan Pagination, serta tombol ikon `AksiBaris`. Ringkasan memakai `KartuRingkasHariIni` seperti Laporan Pembayaran. Kartu tersusun dua kolom pada HP dan tiga pada laptop supaya judul dan angka tetap muat di komponen bersama. Formulir memakai pola P37 dengan tanggal terikat saat datang dari Riwayat. Varian **Perlu dicek** warna ungu ditambahkan ke komponen `Status` untuk absensi dan dicatat di halaman hub. Varian yang dipakai CheckPoint tetap terdaftar sendiri sebagai Menunggu.

## Kontrak integrasi

| Paket | Sumber yang disiapkan |
|---|---|
| P48 | Ganti `hrd.riwayat_periksa(text,date)` dengan satu hasil efektif per orang dan tanggal. Kembalikan `status` dengan nilai `sah`, `perlu_dicek`, `foto_ditolak`, atau `ditolak_hrd`, waktu `ditolak_pada` yang nyata, serta array `atribut`. Waktu penolakan mengikat putusan Banding ke penolakan yang dikoreksi. |
| P49 | Ganti `hrd.riwayat_jadwal(text,date)` dengan jadwal efektif `masuk` atau `libur`. Nilai NULL berarti status jadwal belum diketahui. |
| P50 | Versi jam tetap berasal dari `hrd.jam_kerja_efektif`. Tanggal merah dan nominal denda global adalah sumber paket masing-masing. Riwayat tidak menampilkan nominal. |
| P53 | Pakai `hitungJamAbsen` dan status Banding efektif sekali per orang dan tanggal. `menitTelatGaji` terpisah dari menit tampilan. Nilai jumlah denda global dapat diterapkan dari P50. Kolom `banding_tf2` menandai koreksi yang disetujui untuk TF 2. |
| P54 | Ganti `hrd.riwayat_periode_tertutup(date)` dengan sumber periode asli dari tanggal pertama bulan. `false` mengonfirmasi terbuka, `true` tertutup, dan NULL belum diketahui. Saat P54 membangun penutupan atomik, koordinasikan penguncian jalur keputusan M2 dengan penutupan bulan yang sama. |

## Sisa untuk PM

- Aktifkan sumber P48/P49/P54 saat paketnya siap. Sementara itu jadwal yang kosong tampil **Belum dicatat**. Pengecualian lewat tenggat belum aktif tanpa waktu penolakan nyata dan status periode terbuka.
- Label **Tukar jadwal** menunggu sumber resmi P49 sesuai keputusan PM.
- P53 dan P54 masih perlu menguji hasil gaji mundur terhadap arsip Sheet dan memastikan pembekuan TF 1 serta pemakaian koreksi TF 2 pada periode asli.
