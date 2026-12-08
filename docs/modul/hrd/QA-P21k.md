# QA P21k — Resign dan akses karyawan

## Database lokal jalur 3

Reset lokal tanpa seed, lalu terapkan revisi akhir migrasi pada database lokal. Seluruh 1.901 pemeriksaan SQL lulus dari 47 berkas.

| Skenario | Bukti |
| --- | --- |
| Resign hari ini atau nanti | RPC menerima keduanya dan menolak tanggal lampau. Hari-H masih berstatus Aktif, mempertahankan peran, menyegarkan sesi, dan menerima pengumuman baru. |
| Resign efektif | Tanggal dimundurkan satu hari di fixture untuk mewakili hari berikutnya. Token ditolak, peran kosong, detail diri dan lonceng ditutup. Undangan, peran, Gmail, dan tautan profil tetap tersimpan. |
| Batalkan atau pulihkan | Aktivasi ulang dengan alasan wajib membatalkan jadwal sebelum akses terputus atau memulihkan akses sesudahnya. Crew yang mencoba masuk pertama setelah resign tetap dapat memakai undangan yang sama saat kembali. |
| Pintu akses | Aksi RPC Cabut lama dan penonaktifan undangan langsung untuk karyawan terhubung ditolak. Perubahan peran dan kirim ulang tertutup sesudah efektif. Owner terakhir terlindungi, termasuk saat menjadwalkan resign. |
| Komunikasi dan Onboarding | Regresi penerima pengumuman lulus. Daftar pengganti memberi label Segera keluar pada hari-H dan Sudah keluar setelah lewat. |

## Cek kode

`pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm jalur build` dijalankan di jalur 3. Hasil unit domain 330 lulus dan 2 dilewati oleh konfigurasi tes.

## Browser

48 lulus di Chromium 360, Chromium 1280, dan WebKit 360, satu worker. Cakupan: detail dan daftar karyawan, alur daftar baru serta persetujuan, login Crew, Onboarding/Komunikasi, dan lonceng. Detail memeriksa hilangnya Cabut akses, status Aktif beserta tanggal efektif, banner sesudah efektif, aksi yang terkunci, dan hasil Aktifkan kembali tanpa pesan hijau tambahan.

| Detail Karyawan | HP 360 | Laptop 1280 |
| --- | --- | --- |
| Resign terjadwal | [HP](qa-screenshot/p21k/terjadwal-360.png) | [Laptop](qa-screenshot/p21k/terjadwal-1280.png) |
| Resign efektif | [HP](qa-screenshot/p21k/efektif-360.png) | [Laptop](qa-screenshot/p21k/efektif-1280.png) |

CI dan Staging belum diuji. Pergantian hari WIB disimulasikan dengan fixture. Keputusan pemulihan akun lama tercakup di bagian tambahan di bawah.

## Revisi pencocokan Gmail non-Crew

Tes baru di `supabase/tests/p21b_hrd.test.sql` mereproduksi celah sebelum migrasi revisi. Sesi Finance tanpa tautan masih mendapat peran, refresh tetap lolos setelah tanggal keluar, dan Owner terakhir tanpa tautan bisa dijadwalkan resign. Hasil sebelum perbaikan: 9 pemeriksaan gagal, termasuk efek berantai setelah operasi yang seharusnya ditolak.

Cakupan revisi: refresh hari-H, penolakan refresh Finance/HRD/Manager/Owner setelah hari-H, pencabutan peran pada sesi Finance yang sudah ada, pemulihan Finance dengan undangan yang sama, penolakan penonaktifan undangan langsung, dan Owner cadangan dengan jadwal keluar. Tes memastikan undangan nonaktif tanpa jejak Cabut akses tetap ditolak setelah status kerja dipulihkan.

Setelah perbaikan, 1.918 pemeriksaan SQL di 47 berkas lulus. Tambahan tes arsip memastikan refresh dan sesi Owner tetap aktif bila profilnya sudah tertaut ke baris karyawan aktif. Typecheck, lint, unit, build, dan 7 tes regresi Chromium 360 (P15a/P21b) lulus. Revisi ini menyentuh database dan tes; acuan tampilan di atas tetap berlaku. CI dan Staging belum diperiksa untuk revisi ini.

## Tambahan butir 10–11

Tes awal menemukan lima pemeriksaan gagal pada keadaan lama. Kedua akun dengan jejak Cabut akses tetap nonaktif, konflik kepemilikan lolos, dan pemulihan belum tercatat di Riwayat.

Tes SQL memakai alur Resign lalu Aktifkan kembali untuk Crew dan Manager yang tertaut. Keduanya memperoleh akses dengan peran dan akun yang sama, serta Tampil di Web kembali menyala. Jika undangan tertaut ke karyawan lain, pemulihan ditolak dan tanggal keluar tetap tersimpan. Undangan nonaktif tanpa jejak Cabut akses tetap nonaktif. Hal yang sama berlaku untuk undangan pengelola tanpa tautan yang pernah dimatikan secara terpisah.

Peninjau kedua memeriksa batas bukti Riwayat. Format lama tanpa kolom peran masih bisa memulihkan Crew yang memenuhi syarat. Riwayat yang mencatat peran kosong berarti saat itu tidak ada undangan yang cocok, sehingga tidak memulihkan undangan yang dibuat kemudian.

Hasil akhir jalur 3: 1.929 pemeriksaan SQL dari 47 berkas dan 2 tes regresi Chromium 360 lulus. Typecheck, lint, unit, dan build lulus. Tidak ada perubahan tampilan. CI dan Staging belum diuji untuk tambahan ini.

## CI 48030093966 percobaan 1

Log WebKit 3/3 berhenti sebelum Playwright berjalan. Supabase CLI masih mengunduh image Edge Runtime ketika pemeriksaan kesiapan `nota-baca` dan `dokumen-sinkron` berakhir. Log tidak menunjukkan transfer image selesai. Langkah simpan laporan gagal sesudahnya karena Playwright belum membuat ZIP.

Pembungkus jalur membaca versi image dari Supabase CLI yang terpasang. Image yang sudah tersedia dipakai langsung. Jika belum tersedia, Docker mengunduhnya sebelum waktu pemeriksaan endpoint dimulai, dengan satu kesempatan ulang bila unduhan gagal. Batas pemeriksaan endpoint, pemeriksaan fungsi, dan syarat laporan CI tetap berlaku.

Di jalur 3, 11 tes skrip lulus, termasuk simulasi image tersedia, unduhan ulang, dan dua kegagalan unduhan. Typecheck, lint, unit, serta build lulus. WebKit 360 menjalankan P14b, P15b, dan P21b dengan Edge contoh: 9 lulus dan 1 dilewati karena skenarionya memakai mode tanpa Edge contoh. Kedua fungsi menerima permintaan, dan `unzip -tq` memvalidasi laporan ZIP. Integrasi lokal memakai image yang sudah tersedia; unduhan pada runner GitHub yang masih kosong belum diverifikasi.

## Tambahan butir 12–13

Sebelum revisi, tes membuktikan Owner dan Finance tanpa tautan kehilangan peran meski masih ada baris aktif dengan Gmail yang sama. Tes pemulihan juga gagal karena arsip tanpa tautan dan karena konflik Gmail diperiksa sebelum kelayakan peran undangan.

Setelah migrasi, 1.934 pemeriksaan SQL lulus di 47 berkas. Tes mencakup akses hari-H, penutupan setelah semua baris keluar, pemulihan, dan Owner cadangan dengan arsip ber-Gmail sama. Putaran terarah P21b mengulang 90 asersi setelah memperkuat fixture pemilik undangan yang sudah resign tetapi tetap tertaut. Arsip itu tetap memblokir pemulihan pihak lain. Akun yang peran undangannya tidak memenuhi syarat bisa memulihkan status kerja tanpa mengaktifkan undangannya.

Typecheck, lint, unit, build, dan 14 tes browser HRD di Chromium 360/1280 lulus di jalur 3. Peninjau kedua memeriksa prioritas pencocokan profil, aturan Owner terakhir, dan pemeriksaan kepemilikan undangan. Revisi ini tidak mengubah kewenangan pemulihan non-Crew, dan belum diverifikasi di CI atau Staging.

## CI 48035225690 percobaan 1

WebKit 1/3 menyelesaikan 103 tes dan melewati 34 sesuai konfigurasi. Satu tes gagal pada dua percobaan, yaitu pencabutan sesi di `tests/akses.spec.ts`. Hook refresh Auth menolak sesi yang dicabut. Cuplikan kegagalan memperlihatkan halaman Masuk terbuka tanpa pesan pencabutan.

Reproduksi lokal menahan respons navigasi pertama sambil memicu fokus kedua. WebKit meminta halaman Masuk dua kali: pertama membawa alasan pencabutan, lalu tanpa alasan. Permintaan kedua menimpa pengalihan pertama. Perbaikan menutup pemeriksaan sesi sebelum panggilan keluar dapat memicu `SIGNED_OUT` atau fokus. Tes tetap memeriksa hook refresh, akses halaman yang dicabut, pesan Masuk, dan kemampuan Owner mengaktifkan lagi undangan pengelola.

Build lama gagal saat fokus disimulasikan selama navigasi tertahan. Build perbaikan lulus 15 tes WebKit 360 dari spes Akses, P15a, dan P21b. Kasus pencabutan lulus tiga pengulangan per profil di WebKit 360, Chromium 360, dan Chromium 1280. Regresi menegaskan hanya satu permintaan navigasi ke Masuk. Fokus selama respons tertahan disimulasikan di WebKit karena Chromium menangguhkan dokumen lama saat navigasi. Typecheck, lint, unit, dan build lulus. Peninjau kedua tidak menemukan penghalang. CI belum diulang untuk perbaikan ini.
