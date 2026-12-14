# QA P91 — Alur 4

Supabase lokal C#3, data sintetis. Chromium 360 px dan 1280 px. Instalasi migrasi bersih berhasil. Pembungkus reset lokal gagal kemudian pada seed P3a karena fixture memakai Inventory untuk menyimpan PO. Uji dijalankan dengan akun sintetis per peran dan tanpa seed tersebut.

Peningkatan dari sebelum P91 diuji dengan Faktur lama dan catatan Berangkat yang dibuat sebelum migrasi. Empat pemeriksaan lulus. ID dan catatan tugas Faktur tetap sama, Faktur lama bisa dilaporkan lalu diputuskan, dan jam serta status Berangkat lama tetap tersimpan.

| Butir | Bukti |
|---|---|
| 1. Akses Owner | Lulus pada SQL dan browser. SQL membuktikan akses awal Owner ditolak di tiga jalur, lalu 16 pemeriksaan lulus setelah perubahan. Cakupannya meliputi unggah privat, pencatatan Tiba dengan akun asli, konfirmasi, penjadwalan ulang, dan penolakan Manager. Browser menguji Owner memilih outlet, mengunggah foto, lalu melihat laporan pada outlet itu. Alur Crew, Manager dan Logistik diuji di P36. |
| 2. Checkpoint Logistik | Lulus untuk tab, jam per outlet di domain, jam yang tersimpan di server, hari tanpa jadwal dan jadwal berikutnya, alasan GPS, serta antrean yang ditolak, diedit, lalu terkirim. Pencatatan dan tampilan Berangkat ditahan sesuai arahan PM terakhir. |
| 3. Atur rute | Lulus untuk tab Reguler/Khusus, penambahan jadwal khusus, outlet ganda, jam tiba wajib, urutan ketat dan perpindahan pasangan outlet/jam. Jam Berangkat masih tersedia. |
| 4. Ambil barang dan PO | Lulus untuk Draf tanpa tugas, Final satu tugas dengan jumlah dari PO, Void, larangan jadwal baru di Faktur, Faktur dari PO baca saja, laporan GPS gagal dengan alasan, lonceng ke PO, konfirmasi Owner, penolakan Purchasing lain, dan Faktur lama. Uji browser memakai RPC untuk laporan bila tanggal rute berikutnya belum hari ini. |
| 5. Detail Maintenance dan Tugas | Lulus untuk buka foto, validasi, aksi pelaksana dan pemeriksa, serta riwayat. Foto tidak menyediakan kartu kosong. Skenario browser mencakup Logistik mengirim draf dan hasil, Manager memeriksa, lalu hasil muncul di rincian tunjangan. |
| 6. Status Maintenance | Lulus untuk label status dan verifikasi satu per satu. Browser memastikan tabel tanpa centang. SQL menolak kiriman berisi dua laporan. |
| 7. Jatuh tempo | Lulus untuk validasi memakai tanggal saja, akhir tanggal WIB, dan hitungan tunjangan yang terlambat. Jam kejadian tetap tampil pada laporan dan riwayat. |
| 8. Pemilih jam | Lulus untuk ketik menit 37, pilihan menit per 5, dan Escape hanya menutup pemilih. Skenario jam kerja HRD dan Manager lulus. Pemeriksaan sumber aplikasi menemukan nol input jam bawaan. |
| 9. Perapian | Ikon memakai Settings2 sesuai Pengaturan jadwal. Pemisah vertikal tersisa hanya pada kelompok Inventori Stok. Bukti kode dan build, tanpa skenario browser khusus tombol kategori. |

## Hasil otomatis

- Typecheck lulus untuk empat paket. Lint lulus dengan tiga peringatan lama. Unit lulus, termasuk 432 tes Vitest dan 386 tes cakupan domain. Masing-masing pelari domain melewatkan dua fixture sesuai konfigurasi awal. Build ekspor statis lulus.
- pgTAP lulus 3.400 pemeriksaan pada 89 berkas.
- Chromium lulus 32 dari 32 skenario terkait di dua lebar. WebKit lulus 16 dari 16 skenario di 360 px. Penjaga keseragaman daftar CK terhadap Supplier lulus 1 skenario tambahan. Empat pemeriksaan SQL tambahan lulus untuk foto wajib pada Sudah diambil, GPS gagal dengan alasan, dan Perlu dicek pada kunjungan di hari khusus Tidak jalan.
- Perbandingan terhadap baseline menemukan tiga larangan akses Owner dan kriteria lama pada tiga berkas pgTAP. Skenario yang sesuai P91 lulus setelah implementasi.

## Pagination

Skenario p91-pagination memakai 25/26/117 baris pada 360×720 dan 1280×720. Untuk setiap daftar, 25 baris menyembunyikan pagination. Di atas 25, tes mengukur posisi tombol terhadap layar, menggulir sampai bawah, memeriksa ruang bawah minimal 15,5 px, mengubah ukuran menjadi 50, dan maju sampai halaman akhir. Tujuh daftar teruji pada kedua lebar, termasuk Jadwal Khusus sebagai daftar yang dapat memuat lebih dari tujuh rute.

## Perbandingan mockup V3

| Bagian | Tangkapan | Perbedaan |
|---|---|---|
| Checkpoint Catat dan Pantau | cp, pantau | Catat masih menyediakan Berangkat. Progres memakai tabel geser dari kartu bersama. Pantau menampilkan bagian antar dan tabel riwayat dengan filter serta Kolom. |
| Hari kosong dan alasan lokasi | checkpoint-tanpa-jadwal, checkpoint-alasan-lokasi | Berangkat masih dapat dipilih dan muncul pada kartu. Jadwal berikutnya berasal dari database. Popup memakai aksi Batal/Kirim bersama. |
| Jadwal Reguler, Khusus dan form | aturRute, rute-form | Kolom dan isian Berangkat masih tampil. Baris tujuan berbingkai dan seluruh teks tujuan dapat dibuka di HP. |
| Pemilih jam | pilih-jam | Pilihan jam dan menit memakai tombol komponen bersama. Ada penerapan nilai dan Escape mempertahankan nilai semula. |
| Maintenance, validasi dan verifikasi | mtKartuTutup, mtDet1, mtDet2 | Detail memakai kepala halaman dan BilahAksi aplikasi. Kartu informasi dan hasil berdampingan pada laptop, bertumpuk di HP. |
| Tugas maintenance | mtTugas, mtDet3 | Tindakan pelaksana memakai bilah aplikasi. Status dan riwayat tetap mengikuti data. |
| Purchase Order dan Faktur | po, faktur | Pilihan PO mengikuti transaksi asli. Faktur menampilkan ringkasan dan tautan, tanpa alat simulasi mockup. |
| Ambil barang | pantau | Koordinat direkam tanpa cek radius sesuai keputusan PM. GPS gagal meminta alasan dan menampilkan Perlu dicek. |
| Lapor kerusakan | lapor-owner | Owner mendapat pemilih outlet. Laporan outlet ini menampilkan baris outlet yang dipilih. |
| Komponen | pilih-jam, rute-form, faktur | Panduan pemilih jam, tanggal, pilihan, status, dan garis tabel diperbarui di design hub. |

Tangkapan terang tersedia di [qa-screenshot/p91](qa-screenshot/p91/). Pembandingan memakai ukuran browser, belum pada HP asli.

## Belum diuji

GPS/kamera fisik, login Google sungguhan, dan seluruh matriks tema gelap. P88 dan P89 belum di origin/main saat pekerjaan ini diuji. Setelah keduanya masuk, perlu pengujian ulang komponen bersama dan penggabungan oleh PM.
