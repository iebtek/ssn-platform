# DEV P20 — Tanda cek PM dan status CI main

Panel membaca `/tmp/ssn-pantau/pm-cek.txt` pada setiap render. Isi `HH:MM` dipakai sebagai label. Umur dihitung dari waktu berkas terakhir ditulis, sehingga cek sebelum tengah malam tetap bisa dihitung. Sejak P20b, jadwal cek PM setiap 30 menit. Tanda hijau berlaku sampai 35 menit, kuning setelah 35 menit, dan merah setelah 60 menit. Umur peringatan dibulatkan ke atas ke menit. Berkas hilang, tidak terbaca, atau formatnya salah menghasilkan `PM cek —`.

Status Main pada kartu ONGOING memakai run CI terbaru dari riwayat GitHub yang mencakup commit gabungan. Run dengan hasil `skipped` dilewati. Jadi CI hijau atau masih berjalan memperbarui status yang sebelumnya merah. Jika CI terbaru yang relevan gagal, kartu tetap menunjukkan kegagalan. Kartu yang sudah Done tetap disaring seperti pada skrip lokal sebelum P20.

Skrip lokal dicadangkan sebagai `pantau-codex.py.bak-p20`. Tes ditambahkan ke `alat-pm/tes_pantau.py`. Salinan skrip di repo mengikuti skrip lokal, termasuk penyaringan Done dan hitungan To Do yang sudah ada di laptop.

P20b mencadangkan skrip sebelumnya ke `pantau-codex.py.bak-p20b`. Kompilasi dan 19 tes panel serta papan lulus, termasuk ambang 35/36 dan 60/61 menit.
