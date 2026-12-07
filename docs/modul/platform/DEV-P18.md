# DEV P18 — Judul dan modul kartu papan tugas

Kartu OK, anggota kelompok, serta Prod dan riwayat mengambil judul dan modul dari `papan.json`. Jika kode yang sama ada di beberapa bagian, masing-masing isian memakai nilai pertama yang terisi dengan urutan Prod, Blocked, lalu To Do. Jika isian kosong, papan memakai metadata brief. Enter membuka brief yang ditemukan, dengan jalur di entri papan sebagai cadangan.

Pemindai brief memakai cache yang sama untuk `docs/brief/P*.md` dan `docs/brief/bug/BUG-*.md`. Khusus brief bug, modul bisa berasal dari kalimat `Modul Finance.` atau tautan relatif ke folder modul. Papan memakai pemotong judul lama, sehingga judul panjang tetap berakhir dengan `…`.

Alat lokal dicadangkan ke `papan-tugas.py.bak-p18` sebelum pemasangan. Tes regresi ada di `alat-pm/tes_papan.py` dan salinan skrip papan ada di `docs/brief/referensi-papan-tugas/`.
