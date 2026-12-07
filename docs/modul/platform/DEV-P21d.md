# DEV P21d — Panel pantau layar penuh

Panel menampilkan susunan mockup pada terminal mulai 150 kolom. Judul, tanda cek PM, dan jam berada di atas tiga kotak agent. Antrean agent dan CI berdampingan. Giliran Owner muncul bersama ringkasan papan ketika ada uji Staging yang menunggu. Satu kolom terminal disisakan agar sisi kanan kotak tidak memicu pelipatan otomatis. Terminal sempit tetap memakai susunan lama.

- Kotak agent membaca label `chat` dari `agents.json` dan memakai sumber progres serta ETA yang sama dengan panel sempit.
- Antrean agent membaca `todo.antre_sejak` dari `papan.json`. Waktu tanpa zona dianggap WIB. Setelah tugas yang sudah dipegang atau disetujui dikeluarkan, `urgent: true` didahulukan dan waktu terlama tampil lebih dulu. Antrean ini dan antrean CI masing-masing menampilkan empat entri serta jumlah sisanya.
- Kotak CI memakai data runner yang sudah diambil oleh panel. Antrean CI menampilkan run CI cabang, CI main, dan Migrasi Staging. Kotak GitHub menunjukkan pemakaian menit saat limpahan aktif. Penampil tidak mengubah pilihan runner.
- Giliran Owner muncul untuk brief yang sudah digabung, CI main terbaru yang memuat commit gabungan lulus, dan Migrasi Staging yang memuat commit itu sukses. Brief yang sudah OK atau tercatat di Prod dikeluarkan. Tautan mengikuti alamat pratinjau cabang agent, dengan `codex/<kode>` sebagai pola cadangan. Empat giliran ditampilkan dengan hitungan sisa agar panel tetap muat.

Skrip dikerjakan di salinan lalu dipasang sekali setelah lulus tes. Cadangan ada di `pantau-codex.py.bak-p21d`. Tes lokal ada di `alat-pm/tes_pantau.py`.
