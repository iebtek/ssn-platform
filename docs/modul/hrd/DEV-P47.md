# DEV P47 · Riwayat absen dan Banding

## Yang berubah

- Riwayat absen Team Outlet membaca kalender pribadi WIB melalui `hrd_riwayat_absen`. Sumbernya `hrd.absen_kejadian`, jam kerja efektif P46, dan putusan M2. Perpindahan bulan tetap bisa dipakai untuk melihat bulan lalu sebagai riwayat saat Banding normal sudah ditutup.
- `hitungJamAbsen` memisahkan menit aktual, telat yang tampil, dasar denda, dan jam dibayar. Batas jam Outlet 12 dan pembulatan mulai 11,5. Lembur Outlet dihitung per hari yang disetujui. Lembur CK dihitung per menit setelah jam pulang efektif ditambah keterlambatan, dengan batas jam harian. Izin Masuk sebagian mengganti jam masuk sesuai kolom Q Sheet. Jam pulang izin dipakai untuk penanda Pulang cepat. Titik awal lembur CK tetap memakai jam pulang berlaku.
- Migrasi `20261213004700` membetulkan jam CK bawaan P46 menjadi 07.30–15.30 sebelum 17 November 2026 dan 07.00–15.00 sejak tanggal itu, sesuai Sheet dan `SN-Sistem/src/payroll/Central Kitchen.js`. Jam kosong diberi nol sampai Banding disetujui. Hasil persetujuan masuk perhitungan dari `hrd.pengajuan` sehingga kejadian P46 dan buktinya tetap utuh.
- **BUG-18 tercakup.** `hrd_m2_ajukan` memakai satu batas server untuk formulir manual dan tautan Riwayat. Tanggal 2 bulan berikutnya masih terbuka sepanjang menit 23.59 WIB. Konteks formulir berhenti mengirim setelan manual. Daftar M2 menyembunyikan penanda Terlambat historis dan server tidak menambah penanda baru. Koreksi penolakan sesudah batas ditandai untuk TF 2 bila periode terbuka saat pengajuan diterima. Putusan juga memeriksa status tutup periode. Banding Pulang kosong tersedia mulai hari berikutnya menurut WIB, termasuk dari formulir manual.
- Tujuan lonceng M2 membuka Banding terkait dari `DaftarM2`. Penerima, status dibaca, dan aksi pemeriksaan memakai jalur M2 yang sudah ada. Pembacaan detail tetap mengikuti peran.
- Tampilan meniru daftar Pengajuan saya untuk tabel, kolom Aksi dan Pagination, serta tombol ikon `AksiBaris`. Ringkasan memakai `KartuRingkasHariIni` seperti Laporan Pembayaran. Kartu tersusun dua kolom pada HP dan tiga pada laptop supaya judul dan angka tetap muat di komponen bersama. Formulir memakai pola P37 dengan tanggal terikat saat datang dari Riwayat. Varian **Perlu dicek** warna ungu ditambahkan ke komponen `Status` untuk absensi dan dicatat di halaman hub. Varian yang dipakai CheckPoint tetap terdaftar sendiri sebagai Menunggu.

## Kontrak untuk P48/P49/P54

Fungsi baca internal di skema `hrd` dipakai kalender pribadi dan pemeriksaan Banding di jalur M2. Pertahankan tanda tangan dan ganti isi fungsi ketika sumber resmi tersedia. Tanggal absensi memakai tanggal kalender WIB.

| Paket | Tanda tangan dan tipe kembalian | Arti nilai |
|---|---|---|
| P48 | `hrd.riwayat_periksa(p_karyawan text, p_tanggal date) returns table(status text, ditolak_pada timestamptz, atribut text[])` | Maksimal satu hasil efektif per orang dan tanggal. Nol baris atau `status = NULL` berarti belum ada status pemeriksaan. `sah` menyelesaikan pemeriksaan kelayakan, `perlu_dicek` menunggu tindakan HRD, `foto_ditolak` dan `ditolak_hrd` menandai penolakan. `ditolak_pada` berisi waktu penolakan sebenarnya untuk dua status penolakan. NULL berarti belum ada waktu penolakan nyata dan tidak mengaktifkan pengecualian. Waktu itu juga mengikat putusan Banding ke penolakan yang dikoreksi. `atribut` berisi label pelanggaran pada hari itu, misalnya `Apron`. NULL atau array kosong menghasilkan daftar pelanggaran kosong. |
| P49 | `hrd.riwayat_jadwal(p_karyawan text, p_tanggal date) returns text` | `masuk` untuk hari terjadwal, `libur` untuk libur resmi, NULL bila jadwal orang dan tanggal belum diketahui. NULL tidak menghasilkan Alpa atau Libur. |
| P54 | `hrd.riwayat_periode_tertutup(p_bulan date) returns boolean` | `p_bulan` adalah tanggal pertama bulan kalender WIB. `false` mengonfirmasi periode resmi terbuka, `true` berarti tertutup, NULL berarti status resmi belum tersedia. Koreksi TF 2 setelah tenggat memerlukan `false` dan penolakan nyata sesudah tenggat. Saat membangun penutupan atomik, koordinasikan penguncian jalur keputusan M2 dengan penutupan bulan yang sama. |

### Pemakai lain

- P50 tetap memakai versi dari `hrd.jam_kerja_efektif`. Tanggal merah dan nominal denda global berasal dari pengaturan P50.
- P53 memakai `hitungJamAbsen` dan status Banding efektif sekali per orang dan tanggal. `menitTelatGaji` terpisah dari menit tampilan. Sejak [P75](DEV-P75.md), persetujuan banding lupa absen memberi jam penuh dan tetap memperhitungkan telat jika jam masuk tercatat. Jam masuk kosong atau persetujuan banding Telat menghasilkan dasar denda nol. Kolom `banding_tf2` menandai koreksi yang disetujui untuk TF 2.

## Sisa untuk PM

- Aktifkan sumber P48/P49/P54 saat paketnya siap. Sementara itu jadwal yang kosong tampil **Belum dicatat**. Pengecualian lewat tenggat belum aktif tanpa waktu penolakan nyata dan status periode terbuka.
- Label **Tukar jadwal** menunggu sumber resmi P49 sesuai keputusan PM.
- P53 dan P54 masih perlu menguji hasil gaji mundur terhadap arsip Sheet dan memastikan pembekuan TF 1 serta pemakaian koreksi TF 2 pada periode asli.
