# DEV P20 — Tanda cek PM dan status CI main

Panel membaca `/tmp/ssn-pantau/pm-cek.txt` pada setiap render. Isi `HH:MM` dipakai sebagai label. Umur dihitung dari waktu berkas terakhir ditulis, sehingga cek sebelum tengah malam tetap bisa dihitung. Tanda hijau berlaku sampai 10 menit, kuning setelah 10 menit, dan merah setelah 30 menit. Umur peringatan dibulatkan ke atas ke menit. Berkas hilang, tidak terbaca, atau formatnya salah menghasilkan `PM cek —`.

Status Main pada kartu ONGOING memakai run CI terbaru dari riwayat GitHub yang mencakup commit gabungan. Run dengan hasil `skipped` dilewati. Jadi CI hijau atau masih berjalan memperbarui status yang sebelumnya merah. Jika CI terbaru yang relevan gagal, kartu tetap menunjukkan kegagalan. Kartu yang sudah Done tetap disaring seperti pada skrip lokal sebelum P20.

Skrip lokal dicadangkan sebagai `pantau-codex.py.bak-p20`. Tes ditambahkan ke `alat-pm/tes_pantau.py`. Salinan skrip di repo mengikuti skrip lokal, termasuk penyaringan Done dan hitungan To Do yang sudah ada di laptop.
