# DEV P17b — Runner 3 dan progres CI main

Panel aktif ada di `alat-pm/pantau-codex.py`. Salinannya untuk tinjauan PM ada di [referensi papan tugas](../../brief/referensi-papan-tugas/pantau-codex.py). Cadangan sebelum P17b ada di `alat-pm/pantau-codex.py.bak-p17b`. Cadangan PM `.bak-20261207` masih identik dengan sebelum perubahan.

## Runner 3

Baris CI menaruh status Runner 3 di kiri dan pemakaian GitHub di kanan. Saat sakelar mati, tampil `– off` dan `GH`. Saat aktif, panel menampilkan standby, job yang berjalan, atau limit. Untuk job berjalan, panel memakai data job CI yang sudah diambil setiap 15 detik dan hanya memilih job dengan label `ubuntu-24.04`. Pemilih runner singkat dilewati. Bila beberapa job berjalan paralel, panel mendahulukan `check`, lalu job aktif tertua. Nama memakai kode di `agents.json` jika cabang cocok, atau cabang pendek dengan elipsis. Bilah dan langkah mengikuti Runner 1/2.

Panel membaca `CI_LIMPAH` lewat GitHub dan, jika aktif, menjumlahkan pemakaian Actions dalam menit bulan berjalan UTC. Kedua pembacaan berbagi cache 10 menit. Pembaruan reguler berjalan di latar, dengan batas 5 detik per permintaan. Data terakhir bisa tetap digambar saat permintaan masih berjalan.

**Hasil akses langsung 7 Des:** `CI_LIMPAH` mengembalikan 404, sehingga panel membaca sakelar sebagai off. Billing juga mengembalikan 404 dan GitHub menyebut izin `user` dibutuhkan. **Angka menit asli belum terbaca.** Dengan sakelar aktif dan billing gagal, panel menampilkan `GH ?/1500m`. Keadaan itu dan angka 1.500 sudah dibuktikan memakai data uji. Tidak ada perubahan izin atau variabel repo dari sesi ini.

## CI main pada kartu

Panel memakai satu daftar 100 run CI `main` terakhir untuk kepala CI dan semua kartu, dengan cache 30 detik. Setelah menemukan commit gabungan tugas, panel memilih run pertama dalam riwayat yang memuat commit itu. Progress job dicocokkan dengan ID run, sehingga dua kartu dalam satu push berbagi bilah dan perkiraan waktu yang sama. Commit dokumen `[skip ci]` di atas gabungan tidak menggeser run yang sudah dipilih. Jika run gabungan tidak ditemukan pada jendela riwayat tersebut, panel belum punya bukti lulus dan menampilkan antre.

`◐Main` menunjukkan antre atau sedang diuji. `✗Main` menampilkan gagal. `✓Main` baru muncul setelah CI yang dipilih lulus, lalu tahap Staging mengikuti migrasi. Perubahan ini berlaku di panel samping. Papan kanban tetap memakai snapshot lokal yang sudah ada.

Judul mendukung `:` dan `—`, dengan aturan potongan judul sebelumnya. Panel mempertahankan judul **ONGOING TASK**, batas tiga kartu WIP, hitungan **To Do · Blocked**, dan kode `BUG-n` dari perubahan PM. Brief bug dapat dibuka dari folder `docs/brief/bug/` saat menjadi kartu aktif. Sesuai arahan terbaru, baris tampungan bug tidak dibuat.
