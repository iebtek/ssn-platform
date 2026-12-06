# DEV P16 — Papan tugas kanban

## Menjalankan

Buka tab terminal tersendiri, lalu jalankan `python3 ~/Documents/claude-project/alat-pm/papan-tugas.py`. Papan memakai Python standar. Panel samping tetap dijalankan dengan `python3 ~/Documents/claude-project/alat-pm/pantau-codex.py`. Salinan dua program ada di `docs/brief/referensi-papan-tugas/` untuk tinjauan PM. Cadangan panel sebelum perubahan ada di `alat-pm/pantau-codex.py.bak-20261206g`.

- ←→ memilih kolom. Di bawah 120 kolom, tiga kolom terlihat dan jendelanya bergeser saat pilihan melewati tepi.
- ↑↓ memilih kartu dan menggulir kolom. Enter membuka brief melalui `open`. Enter pada kartu kelompok membuka daftar anggotanya. Enter di Backlog membuka dokumen Backlog.
- `f` memutar filter modul. `s` membuka riwayat Prod/Done. Esc kembali dari daftar kelompok atau riwayat. `q` dan Ctrl+C mengembalikan terminal.
- `r` memperbarui CI cabang agent dan Migrasi Staging. Jam hasil terakhir ada di kepala papan. Pembaruan gagal mempertahankan tembolok sebelumnya.

## Sumber tugas

PM mengisi `todo`, `blocked`, `prod`, dan `kelompok` di `alat-pm/papan.json`. Isi awal kelompok v1.0 memuat 115 kode sesuai `tugas-ok.json` saat dibuat. P14z2, P14z3, dan P0g terlihat terpisah di Stag. Penanda `antrean` dilewati karena tidak berupa kode brief. Staging memakai teks “OK · tunggu rilis” karena `tugas-ok.json` berisi kode tanpa tanggal. Prod menampilkan tanggal hari ini sampai enam hari sebelumnya. Tanggal yang kosong atau rusak masih dapat dilihat lewat riwayat.

Papan membaca berkas dan git lokal tiap lima detik. Untuk brief yang belum masuk `main`, papan mencari salinannya di worktree agent aktif. Modul mengikuti jalur `docs/modul/…/` yang paling sering dikutip di brief, dengan Umum sebagai cadangan. Tata letak dan palet terminal diambil dari `pratinjau-papan-tugas.py`.

Papan mengimpor `status_tugas` dari panel dengan mode data lokal. Panel mengirim ringkasan status ke `status-agent-papan.json` ketika berjalan. Ringkasan berisi cabang, kode status, dan waktu mulai. Tanda otomatis “agent menunggu jawaban” dan “limit Codex” bergantung pada panel samping yang sedang berjalan. Ringkasan dianggap segar selama 30 detik. Saat belum tersedia, papan memperkirakan agent aktif dari waktu laporan progres dan menghitung durasi WIP sejak kartu terlihat.

Hasil `r` disimpan di `github-papan.json`. Papan mencocokkan SHA, yaitu identitas commit, dengan cabang lokal sebelum memakai hasil CI. Dua kegagalan berturut-turut bisa berasal dari pengulangan CI yang sama atau dua run cabang. Panel samping tetap mengambil status GitHub otomatis melalui alur yang sudah ada. Di TASKS panel, kartu aktif yang sudah OK dan rilis Prod yang menunggu tes ikut ditampilkan dalam daftar delapan kartu.

## Tes

Jalankan dari `alat-pm`.

```sh
python3 -m py_compile papan-tugas.py pantau-codex.py
python3 -m unittest -v tes_papan.py
```

Bukti terminal dan batas verifikasi ada di [QA-P16.md](QA-P16.md).
