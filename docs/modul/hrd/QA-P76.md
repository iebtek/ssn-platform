# QA P76 · Revisi hasil uji Jadwal

Pengujian memakai Supabase lokal jalur C#4, akun uji per peran, serta data dan kamera tiruan. Ukuran visual adalah Chromium 360 dan 1280 px dalam mode terang.

| Butir | Hasil | Bukti |
| --- | --- | --- |
| 1 | Lolos | Analisa tanpa omzet menampilkan tautan yang membuka tab Omzet Majoo. Analisa berisi data tetap menampilkan perbandingan. |
| 2 | Lolos | Sebelum perbaikan, klik 50 diambil tombol dialog di bawah opsi. Setelah perbaikan, Tambah orang dan snapshot versi menampilkan 32 baris dari 25 serta berpindah dari 1 dari 2 ke 1 dari 1. |
| 3 | Lolos tes domain | Enam kasus domain lulus. Tes baru memeriksa `Outlet asal 00-Central Kitchen` dan cadangan kode saat nama tidak ada. |
| 4 | Lolos | Selisih dasar tombol dan isian maksimal 1 px di laptop. Di HP tombol berada di bawah isian dan muat di layar. |
| 5 | Lolos | Kalender menonaktifkan tanggal kemarin dan menerima besok. Tes Jam Kerja dan Rentang tanggal lulus. Server menolak tanggal mundur pada SQL P49. |
| 6 | Lolos | Jadwal draf dan Alasan bertahan saat tanggal diganti. Pindah Outlet dan Batal tetap meminta konfirmasi. Memilih tanggal pada draf bersih tetap membaca roster efektif. |
| 7 | Lolos pada alur yang diuji | Broadcast kosong, hasil pencarian kosong, tombol buat, reset, dan galat pemuatan diuji. Keseragaman daftar CK diuji berdampingan dengan Supplier di 360 dan 1280 px. Daftar HRD, Freelance, dan pengaturan per karyawan ikut tes regresi. |
| 8 | Lolos | Foto dan kartu Alasan sejajar hingga selisih 1 px di laptop. Di HP kartu tersusun ke bawah. Absen dan Freelance diuji dengan GPS gagal serta di luar radius. |
| 9 | Lolos | Playwright memeriksa satu Outlet tanpa tab dan dua Outlet dengan jam serta roster berbeda. SQL menguji Outlet asal, penugasan aktif, versi mendatang, dan penolakan Outlet tanpa penugasan. |
| 10 | Lolos | Pencarian menemukan Jadwal. Pengaturan dibuka lewat tombol, URL langsung dapat dimuat ulang, ada jejak HRD dan Kembali ke Jadwal. Manager tetap bisa membuka rute. Inventory ditolak pada tautan langsung. |
| 11 | Lolos | Tinggi tangga diukur sampai pengali tanggal merah. Saklar berada satu baris di laptop dan membungkus dalam lebar HP. |
| 12 | Lolos | Batal mendapat fokus dan menutup popup. Pilih berkas baru membuka pemilih berkas, lalu berkas XLSX tiruan masuk pratinjau. |
| 13 | Lolos pada layar yang diuji | Teks Analisa dan Omzet diukur agar seluruh rentang teks berada dalam layar. Tangkapan kedua ukuran memperlihatkan judul kosong utuh. |

Typecheck, lint, tes unit, dan build lulus. Lint melaporkan dua peringatan di mockup lama. Playwright pada tiga proyek lulus 204 kasus, dengan 9 dilewati sesuai penanda tes. Putaran terpisah lulus enam pemeriksaan Jadwal Crew dan akses langsung Inventory, termasuk tiga kasus yang mengulang skenario Crew. SQL P49/P76 lulus 78 kasus.

## Tindak lanjut CI 49013311658

Tiga tes gagal pada percobaan pertama karena aksi di kepala halaman atau bilah filter memiliki label yang sama dengan aksi tabel kosong. Sebelum perbaikan, kegagalan Atur rute terulang di Chromium lokal. Setelah tes diarahkan ke lokasi tombol yang dimaksud, enam tes Chromium 360 dan lima tes WebKit 360 lulus, termasuk kedua keadaan kosong Broadcast. Typecheck, lint, tes unit, dan build juga lulus. Lint melaporkan dua peringatan lama.

## Tangkapan dibandingkan dengan mockup

| Layar | Laptop 1280 | HP 360 | Acuan |
| --- | --- | --- | --- |
| Analisa tanpa omzet | [Lihat](qa-screenshot/p76/analisa-1280-terang.png) | [Lihat](qa-screenshot/p76/analisa-360-terang.png) | [Mockup Analisa](referensi-mockup/p76/analisa-laptop.png) |
| Broadcast tanpa data | [Lihat](qa-screenshot/p76/tabel-belum-ada-1280-terang.png) | [Lihat](qa-screenshot/p76/tabel-belum-ada-360-terang.png) | [Mockup kosong](referensi-mockup/p76/tabel-belum-ada-laptop.png) |
| Hasil pencarian Broadcast kosong | [Lihat](qa-screenshot/p76/tabel-hasil-kosong-1280-terang.png) | [Lihat](qa-screenshot/p76/tabel-hasil-kosong-360-terang.png) | [Mockup pencarian](referensi-mockup/p76/tabel-hasil-kosong-laptop.png) |
| Absen masuk | [Lihat](qa-screenshot/p76/absen-masuk-1280-terang.png) | [Lihat](qa-screenshot/p76/absen-masuk-360-terang.png) | [Temuan Owner](referensi-kumpulan-bug/revisi-uji-p49/b08-absen-masuk-tidak-rata.png) |
| Jadwal Crew satu Outlet | [Lihat](qa-screenshot/p76/crew-satu-outlet-1280-terang.png) | [Lihat](qa-screenshot/p76/crew-satu-outlet-360-terang.png) | [Mockup Crew satu Outlet](referensi-mockup/p76/crew-satu-outlet-laptop.png) |
| Jadwal Crew dua Outlet | [Lihat](qa-screenshot/p76/crew-dua-outlet-1280-terang.png) | [Lihat](qa-screenshot/p76/crew-dua-outlet-360-terang.png) | [Mockup Crew](referensi-mockup/p76/crew-dua-outlet-laptop.png) |
| Jadwal Crew Outlet kedua | [Lihat](qa-screenshot/p76/crew-outlet-b-1280-terang.png) | [Lihat](qa-screenshot/p76/crew-outlet-b-360-terang.png) | [Mockup Outlet kedua](referensi-mockup/p76/crew-outlet-b-laptop.png) |
| Omzet Majoo kosong | [Lihat](qa-screenshot/p76/tab-omzet-majoo-1280-terang.png) | [Lihat](qa-screenshot/p76/tab-omzet-majoo-360-terang.png) | [Mockup Omzet](referensi-mockup/p76/tab-omzet-majoo-laptop.png) |
| Popup Majoo | [Lihat](qa-screenshot/p76/popup-majoo-1280-terang.png) | [Lihat](qa-screenshot/p76/popup-majoo-360-terang.png) | [Mockup popup](referensi-mockup/p76/popup-majoo-laptop.png) |

Ilustrasi, posisi aksi, tab Crew, dan teks popup dibandingkan dengan mockup. Tabel Broadcast mengikuti kartu daftar aplikasi yang mengisi tinggi halaman. Tombol buat di atas daftar tetap tersedia. Omzet memiliki kalimat dan tombol khusus sesuai rincian butir 7. Popup memakai judul, isi, dan dua aksi komponen dialog aplikasi.

## Cara uji Owner di HP

1. Buka Jadwal sebagai HRD, lalu pilih Outlet non-CK tanpa omzet. Ketuk Buka Omzet Majoo, lalu Kembali ke Jadwal.
2. Tambah orang dan pilih 50 baris bila calon lebih dari 25. Ubah satu pola, isi Alasan, dan ganti Berlaku mulai. Kemarin harus nonaktif dan draf tetap ada. Ketuk Batal atau pindah Outlet untuk melihat konfirmasi.
3. Buka Kebutuhan orang dan Omzet Majoo. Ketuk Pilih berkas Majoo, periksa teks, coba Batal, lalu ulangi dengan Pilih berkas.
4. Sebagai Crew, buka Jadwal dengan satu penugasan dan dengan penugasan di dua Outlet. Buka Absen masuk, lanjut ke ringkasan, dan cek alasan yang sesuai dengan status lokasi.
5. Buka Broadcast kosong atau cari judul yang tidak ada. Coba aksi buat dan reset sesuai keadaan.

## Tindak lanjut peninjau kedua

- RPC Jadwal Crew yang gagal menampilkan GalatMuat dan **Jadwal tidak tersedia**. Setelah Coba lagi, respons yang berhasil dengan roster kosong menampilkan **Belum ada jadwal terbit**.
- Reset pencarian dan filter memulihkan hasil Periksa foto, Rekap absen, Verifikasi pengajuan, serta Kompensasi dengan akun Manager. Riwayat absen, Omzet Majoo, dan Tanggal merah kembali ke periode bawaan saat pilihan sebelumnya kosong. Regresi Log Produksi memeriksa judul kosong selama pemuatan.
- Cadangan Supabase lokal awalnya belum memuat P48. Migrasi yang sudah ada diterapkan ke jalur lokal sebelum pengujian ulang. Pengujian ulang lulus 122 tes Playwright pada Chromium 360, Chromium 1280, dan WebKit 360. Satu tes ukuran khusus Chromium dilewati di WebKit. Typecheck, lint, tes unit, dan build lulus. Lint melaporkan tiga peringatan di berkas acuan.

| Layar | Laptop 1280 | HP 360 |
| --- | --- | --- |
| Galat Jadwal Crew | [Lihat](qa-screenshot/p76/crew-galat-1280-terang.png) | [Lihat](qa-screenshot/p76/crew-galat-360-terang.png) |
| Periksa foto | [Lihat](qa-screenshot/p76/periksa-foto-filter-kosong-1280-terang.png) | [Lihat](qa-screenshot/p76/periksa-foto-filter-kosong-360-terang.png) |
| Rekap absen | [Lihat](qa-screenshot/p76/rekap-absen-filter-kosong-1280-terang.png) | [Lihat](qa-screenshot/p76/rekap-absen-filter-kosong-360-terang.png) |
| Verifikasi pengajuan | [Lihat](qa-screenshot/p76/banding-filter-kosong-1280-terang.png) | [Lihat](qa-screenshot/p76/banding-filter-kosong-360-terang.png) |
| Kompensasi | [Lihat](qa-screenshot/p76/kompensasi-filter-kosong-1280-terang.png) | [Lihat](qa-screenshot/p76/kompensasi-filter-kosong-360-terang.png) |

## Keputusan Owner · konfirmasi ganti jadwal

- Regresi P49/P76 lulus 72 tes di Chromium 360, Chromium 1280, dan WebKit 360. Typecheck, lint, tes unit, dan build lulus. Lint melaporkan tiga peringatan lama pada berkas acuan.
- Pada build 86164382, draf yang dipindah ke 24 Des 2026 langsung tersimpan tanpa dialog, walaupun versi lain berlaku sejak 23 Des 2026.
- Regresi browser mencakup 23 Des saat versi lain mulai, 24 Des saat versi lain masih berlaku, dan 22 Des saat versi asal masih berlaku. Kedua tujuan versi lain menampilkan tanggal mulai draf dan dua nama yang keluar. Batal mempertahankan tanggal, alasan, dan pola, mengembalikan fokus ke Simpan versi, serta tidak mengirim permintaan simpan. Ganti jadwal mengirim draf dan nomor revisi tepat sekali. Simpan pada tanggal dalam versi asal langsung berhasil. Ketiga skenario berpindah tanggal tanpa dialog.
- SQL P49 lulus 78 kasus, termasuk penolakan draf dengan nomor revisi usang. Data sisa P48 dikecualikan dalam transaksi uji jalur 4.
- Untuk uji Owner di HP, pakai Outlet uji dengan dua versi dan anggota tambahan pada versi kedua. Ubah pola versi awal, isi Alasan, pilih satu hari sesudah versi kedua berlaku, lalu ketuk Simpan versi. Cocokkan tanggal mulai draf dan nama yang akan keluar. Ketuk Batal dan cek perubahan draf masih ada.

| Layar | Laptop 1280 | HP 360 |
| --- | --- | --- |
| Ganti jadwal mulai 24 Des 2026 | [Lihat](qa-screenshot/p76/timpa-jadwal-1280-terang.png) | [Lihat](qa-screenshot/p76/timpa-jadwal-360-terang.png) |

## Belum terbukti

Kamera dan GPS HP fisik, login Google, file Majoo asli, serta pratinjau Staging. Pemeriksaan visual semua kombinasi filter dan peran di tiap layar belum dilakukan. Daftar khusus Purchase Order dan Faktur Pembelian serta tabel rincian kartu menggunakan pola yang dicatat di DEV.
