# QA P91 — Alur 4

Supabase lokal C#3, data sintetis. Chromium 360 px dan 1280 px serta WebKit 360 px. Instalasi migrasi bersih hingga 20261221009107 berhasil. Uji menggunakan akun sintetis per peran.

Uji peningkatan memakai tugas Faktur dari sebelum P91 dan catatan Berangkat dari sebelum migrasi 09107. Empat pemeriksaan lulus. ID dan catatan tugas Faktur tetap sama, Faktur lama bisa dilaporkan lalu diputuskan, dan jam serta status Berangkat lama tetap tersimpan.

| Butir | Bukti |
|---|---|
| 1. Akses Owner | Lulus pada SQL dan browser. SQL membuktikan akses awal Owner ditolak di tiga jalur, lalu 16 pemeriksaan lulus setelah perubahan. Cakupannya meliputi unggah privat, pencatatan Tiba dengan akun asli, konfirmasi, penjadwalan ulang, dan penolakan Manager. Browser menguji Owner memilih outlet, mengunggah foto, lalu melihat laporan pada outlet itu. Alur Crew, Manager dan Logistik diuji di P36. |
| 2. Checkpoint Logistik | Lulus untuk tab, jam per outlet di domain, jam yang tersimpan di server, hari tanpa jadwal dan jadwal berikutnya, alasan GPS, serta antrean yang ditolak, diedit, lalu terkirim. Checkpoint hanya menawarkan Tiba. Antrean Berangkat dari sebelum migrasi terkirim dalam batas 72 jam. Server menolak Berangkat baru. Browser mengirim ulang dua bentuk antrean Berangkat lama, tanpa penanda offline dan dari kiriman online yang tertunda. Laporan dan ringkasannya hanya menampilkan Tiba. |
| 3. Atur rute | Lulus untuk tab Reguler/Khusus, penambahan jadwal khusus, outlet ganda, jam tiba wajib, urutan ketat dan perpindahan pasangan outlet/jam. Form dan daftar memakai jam tiba. Jadwal lama tetap memberi batas tiba. |
| 4. Ambil barang dan PO | Lulus untuk Draf tanpa tugas, Final satu tugas dengan jumlah dari PO, Void, larangan jadwal baru di Faktur, Faktur dari PO baca saja, laporan GPS gagal dengan alasan, lonceng ke PO, konfirmasi Owner, penolakan Purchasing lain, dan Faktur lama. Uji browser memakai RPC untuk laporan bila tanggal rute berikutnya belum hari ini. |
| 5. Detail Maintenance dan Tugas | Lulus untuk buka foto, validasi, aksi pelaksana dan pemeriksa, serta riwayat. Foto tidak menyediakan kartu kosong. Skenario browser mencakup Logistik mengirim draf dan hasil, Manager memeriksa, lalu hasil muncul di rincian tunjangan. |
| 6. Status Maintenance | Lulus untuk label status dan verifikasi satu per satu. Browser memastikan tabel tanpa centang. SQL menolak kiriman berisi dua laporan. |
| 7. Jatuh tempo | Lulus untuk validasi memakai tanggal saja, akhir tanggal WIB, dan hitungan tunjangan yang terlambat. Jam kejadian tetap tampil pada laporan dan riwayat. |
| 8. Pemilih jam | Lulus untuk ketik menit 37, pilihan menit per 5, dan Escape hanya menutup pemilih. Skenario jam kerja HRD dan Manager lulus. Pemeriksaan sumber aplikasi menemukan nol input jam bawaan. |
| 9. Perapian | Lulus. Browser memeriksa tombol Kelola kategori bergaris dengan ikon Settings2. Pemeriksaan sumber dan build memastikan pemisah vertikal hanya tersisa pada kelompok Inventori Stok. |

## Hasil otomatis

- Typecheck lulus untuk empat paket. Lint lulus dengan tiga peringatan lama. Unit lulus, termasuk 432 tes Vitest dan 386 tes cakupan domain. Masing-masing pelari domain melewatkan dua fixture sesuai konfigurasi awal. Build ekspor statis lulus.
- pgTAP setelah keputusan 1 C lulus 3.410 pemeriksaan pada 89 berkas.
- Uji upgrade 09106 → 09107 memakai catatan Berangkat lama. Sebelum migrasi, API Checkpoint mengirim jam Berangkat. Setelah migrasi, respons layar tidak memuatnya. Baris, batas waktu, status lama, dan jam reguler lama tetap tersimpan. Uji SQL juga menolak Berangkat online baru dan Berangkat offline yang waktunya setelah peralihan.
- Putaran akhir tes browser terkait lulus 86 skenario. Chromium 360 dan 1280 masing-masing lulus 29, WebKit 360 lulus 28. Satu skenario keseragaman daftar dilewati di WebKit sesuai konfigurasi. Cek keseragaman terhadap Supplier lulus di kedua ukuran Chromium.
- Pada putaran pertama, data uji kartu Telat masih mengandalkan Berangkat. Setelah data uji memakai Tiba telat, uji ulang fokus lulus 39 skenario. Enam uji tambahan lulus setelah perapian lebar kolom Reguler di laptop.
- Empat pemeriksaan SQL tambahan lulus untuk foto wajib pada Sudah diambil, GPS gagal dengan alasan, dan Perlu dicek pada kunjungan di hari khusus Tidak jalan.
- Perbandingan terhadap baseline menemukan tiga larangan akses Owner dan kriteria lama pada tiga berkas pgTAP. Skenario yang sesuai P91 lulus setelah implementasi.

## Pagination

Skenario p91-pagination memakai 25/26/117 baris pada 360×720 dan 1280×720. Untuk setiap daftar, 25 baris menyembunyikan pagination. Di atas 25, tes mengukur posisi tombol terhadap layar, menggulir sampai bawah, memeriksa ruang bawah minimal 15,5 px, mengubah ukuran menjadi 50, dan maju sampai halaman akhir. Tujuh daftar teruji pada kedua lebar, termasuk Jadwal Khusus sebagai daftar yang dapat memuat lebih dari tujuh rute.

## Perbandingan mockup V3

| Bagian | Tangkapan | Perbedaan |
|---|---|---|
| Checkpoint Catat dan Pantau | cp, pantau | Catat menawarkan Tiba. Progres memakai tabel geser dari kartu bersama. Pantau menampilkan bagian antar dan tabel riwayat dengan filter serta Kolom. |
| Hari kosong dan alasan lokasi | checkpoint-tanpa-jadwal, checkpoint-alasan-lokasi | Keadaan kosong tanpa baris CK. Jadwal berikutnya berasal dari database. Popup memakai aksi Batal/Kirim bersama. |
| Jadwal Reguler, Khusus dan form | rute-reguler, aturRute, rute-form | Form dan daftar menampilkan jam tiba. Baris tujuan berbingkai dan seluruh teks tujuan dapat dibuka di HP. Pada 1280 px, seluruh pasangan outlet dan jam pada contoh empat outlet muat dalam satu baris. |
| Laporan CheckPoint | cpLaporan, cpLaporan-terbuka, cpLaporan-tertutup, cpOffline | Tabel, pilihan bulan, filter, dan ringkasan hanya memuat kedatangan. Layar ini belum menyediakan ekspor. |
| Pemilih jam | pilih-jam | Pilihan jam dan menit memakai tombol komponen bersama. Ada penerapan nilai dan Escape mempertahankan nilai semula. |
| Maintenance, validasi dan verifikasi | mtKartuTutup, mtDet1, mtDet2 | Detail memakai kepala halaman dan BilahAksi aplikasi. Kartu informasi dan hasil berdampingan pada laptop, bertumpuk di HP. |
| Tugas maintenance | mtTugas, mtDet3 | Tindakan pelaksana memakai bilah aplikasi. Status dan riwayat tetap mengikuti data. |
| Purchase Order dan Faktur | po, faktur | Pilihan PO mengikuti transaksi asli. Faktur menampilkan ringkasan dan tautan, tanpa alat simulasi mockup. |
| Ambil barang | pantau | Koordinat direkam tanpa cek radius sesuai keputusan PM. GPS gagal meminta alasan dan menampilkan Perlu dicek. |
| Lapor kerusakan | lapor-owner | Owner mendapat pemilih outlet. Laporan outlet ini menampilkan baris outlet yang dipilih. |
| Komponen | pilih-jam, rute-form, faktur | Panduan pemilih jam, tanggal, pilihan, status, dan garis tabel diperbarui di design hub. |

Tangkapan terang tersedia di [qa-screenshot/p91](qa-screenshot/p91/). Pembandingan memakai ukuran browser, belum pada HP asli.

## Belum diuji

GPS/kamera fisik, login Google sungguhan, seluruh matriks tema gelap, dan hasil CI setelah push. P88 dan P89 belum di origin/main saat pekerjaan ini diuji. Setelah keduanya masuk, perlu pengujian ulang komponen bersama dan penggabungan oleh PM.
