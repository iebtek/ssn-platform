# DEV P10j · Pencarian Bahan Baku di WebKit

[CI P11e](https://github.com/iebtek/ssn-platform/actions/runs/46381738100) dan [CI P10g](https://github.com/iebtek/ssn-platform/actions/runs/46374590015) berhenti saat mencari tombol Hapus setelah mengisi Cari. Log hanya menunjukkan locator menunggu tombol. `gh run download` tidak menemukan artefak pada kedua run, sehingga snapshot DOM dan jejak jaringan kejadian CI tidak tersedia.

Celah yang terlihat ada pada tes. P9x dan P9t mengisi Cari begitu input tersedia, meski Bahan Baku masih dapat memuat daftar. Tes kemudian langsung mencari aksi tanpa membuktikan nilai pencarian diproses dan baris sasaran tampil. Dalam uji terkontrol WebKit, respons `ck_bahan` ditahan sampai Cari selesai diisi. Tabel masih `aria-busy` dan tombol belum ada. Setelah respons dilepas, alur lama berhasil. P9w sudah memakai helper untuk kondisi serupa. Kedua tes sekarang menunggu daftar siap, mengetik lewat peristiwa tombol, memastikan nilai dan baris sasaran, lalu mencari Hapus di dalam baris itu. P9t memakai helper yang sama untuk Supplier dan Pembeli. Cek dialog, pembatalan, penghapusan, dan tautan Detail Stok tetap berjalan.

Baseline lokal lulus 20/20. Uji diagnostik dengan lima worker, yang memeriksa nilai Cari dan tombol Reset selepas `fill`, lulus 40/40. Timeout historis belum terulang di laptop dan penyebab internal WebKit dari kejadian CI tetap belum terkonfirmasi. Perubahan ini memperbaiki urutan kesiapan tes tanpa perubahan aplikasi, jeda tetap, retry, atau penambahan timeout.

Sesudah perubahan, WebKit 360 lulus 10/10 untuk tiap kasus. Regresi kedua spec lulus 36/36 di Chromium 360, Chromium 1280, dan WebKit 360. Typecheck, lint, unit, dan build lulus pada jalur 1.
