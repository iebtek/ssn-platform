# DEV P21c — Label modul dan epic

Papan mengikuti pilihan B. Label modul biru mengawali baris kedua, diikuti rincian kartu seperti agent, usia, atau versi Prod. Label epic ungu memakai baris ketiga saat kartu punya epic. Nama Platform ditampilkan ringkas seperti di mockup. Pemotongan teks dan invers judul memakai renderer terminal yang sudah ada.

Papan membaca `epic` dari `papan.json` pada setiap penyegaran. Kode dicocokkan tanpa membedakan kapital. Entri rusak dilewati. Jika satu kode muncul di lebih dari satu epic, entri pertama yang valid dipakai untuk kartu tersebut. Jika epic yang sedang dipilih dihapus, pilihan kembali ke Semua.

Tombol `e` memutar pilihan epic mengikuti urutan data. Filter epic dan modul sama-sama diterapkan di papan, isi kelompok, dan riwayat. Skrip lokal dicadangkan ke `papan-tugas.py.bak-p21c`. Tes ditambahkan ke `alat-pm/tes_papan.py`.
