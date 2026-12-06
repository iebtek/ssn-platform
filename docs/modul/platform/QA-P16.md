# QA P16 — Papan tugas kanban

| Kriteria | Hasil dan bukti |
|---|---|
| Python standar | Lulus. `python3 -m py_compile papan-tugas.py pantau-codex.py tes_papan.py` dan 9/9 uji `unittest`. |
| Enam kolom dan sumber data | Lulus. Data laptop menampilkan enam ide/bug Backlog, P16 di WIP, P0g/P14z2/P14z3 di Stag, dan kelompok v1.0 dengan 115 anggota. Tes contoh mencakup To Do kuning pada hari ke-8, Blocked manual, pertanyaan agent, limit Codex, dua CI gagal, serta Prod menunggu tes dan Done. |
| Berkas rusak atau hilang | Lulus. Tes mencakup `papan.json` hilang, JSON rusak, bentuk atas salah, dan bagian Blocked salah. Backlog tetap muncul dengan pesan satu baris. |
| Lebar dan navigasi | Lulus. Ukuran 80, 100, 120, dan 190 kolom dicek di tes. Terminal 100×30 bergeser dari Backlog–WIP ke WIP–Stag. Enter membuka kelompok dan meneruskan jalur brief P16 ke pengganti `open` untuk pencatatan. `f`, `s`, `q`, dan Ctrl+C diuji. Mode masukan, kursor, dan layar terminal dipulihkan. |
| Acuan warna dan bentuk | Lulus di terminal uji. Keluaran mentah memuat warna hijau kalem 108 dan garis bawah judul WIP. Rekaman teks di bawah menunjukkan jumlah kolom, garis kartu, bilah tombol, dan legenda. |
| GitHub hanya manual | Lulus. Pengganti `gh` mencatat 0 panggilan selama pengukuran dan 4 panggilan sesudah satu `r` (3 cabang + 1 Migrasi Staging). Uji ulang dengan GitHub nyata berhasil membaca 3 cabang dan 10 hasil Migrasi Staging ke tembolok uji. |
| Panel samping | Lulus pada tes status dan keluaran teks dengan data OK/git lokal dan contoh respons Migrasi Staging sukses. P14z3 menampilkan `✓OK ○Prod`. P15g dipakai sebagai contoh yang masih menunggu uji Owner. Tes juga memeriksa `◐Prod` sebelum tes dan `✓Prod` sesudah tes. |

Pengukuran selama 120,93 detik menggunakan 25 sampel `ps -p PID -o %cpu=,rss=` setiap lima detik. CPU rata-rata 5,2%, memori fisik rata-rata 22,07 MiB, puncak 27,98 MiB. Angka berasal dari proses Python papan di terminal 190×42.

Pemeriksaan repo lulus untuk `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build`. Build awal macet di sandbox. Build ulang berhasil setelah proses pemegang kunci dihentikan dan akses proses lokal diberikan. Uji browser cepat dan Supabase lokal tidak dijalankan karena P16 tidak mengubah layar web, tes layar, atau database.

Belum diuji langsung: membuka aplikasi penampil Markdown dari `open`, pengujian visual oleh Owner di terminalnya, serta membaca sesi Codex nyata untuk memicu Blocked. Uji Blocked memakai ringkasan status contoh dari panel. CI cabang ditangani PM.

## Terminal 190×42

```text
PAPAN TUGAS · ssn-platform                                        Laptop 23.06 (otomatis 5 dtk) · GitHub — · r=perbarui GitHub

 BACKLOG (6)                   │ TO DO · minggu ini (0)        │ WIP (1)                       │ BLOCKED (0)                   │ STAG (4)                      │ PROD/DONE (0)
───────────────────────────────┼───────────────────────────────┼───────────────────────────────┼───────────────────────────────┼───────────────────────────────┼──────────────────────────────
 ▌Audit & rekam kinerja tim    │                               │ ▌P16 Papan tugas kanban       │                               │ ▌Menunggu rilis v1.0          │ ▌(belum ada rilis Prod)
 ▏Semua · 29 Nov               │                               │ ▏Platform/Alat PM · C#2       │                               │ ▏115 tugas · Enter=lihat      │
                               │                               │ ▏◐Agt ○Psh ○CI ○Main ○Stg     │                               │                               │
 ▌Riwayat Harga Jual           │                               │ ▏Giliran: Agent · 8 mnt       │                               │ ▌P0g Stabilkan dua tes WebKit…│
 ▏CK · 30 Nov                  │                               │                               │                               │ ▏OK · tunggu rilis            │
                               │                               │                               │                               │                               │
 ▌Teks muncul sebelum dialog W…│                               │                               │                               │ ▌P14z2 Cek harga revisi uji 6…│
 ▏CK · 6 Des · bug             │                               │                               │                               │ ▏OK · tunggu rilis            │
                               │                               │                               │                               │                               │
 ▌Tulisan login Google "to con…│                               │                               │                               │ ▌P14z3 Satuan beda antara PO,…│
 ▏Platform · 29 Nov            │                               │                               │                               │ ▏OK · tunggu rilis            │
                               │                               │                               │                               │                               │
 ▌Daftar Acuan Packing ±241 pe…│                               │                               │                               │                               │
 ▏CK · 2 Des                   │                               │                               │                               │                               │
                               │                               │                               │                               │                               │
 ▌HRD M2 Pengajuan             │                               │                               │                               │                               │
 ▏HRD · 6 Des                  │                               │                               │                               │                               │
                               │                               │                               │                               │                               │
──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
←→ kolom  ↑↓ gulir  Enter buka brief  f filter modul  s riwayat Done  r perbarui GitHub  q keluar

Warna garis kartu:  ▌Owner  ▌PM  ▌Agent  ▌Blocked  ▌OK/selesai  ▌lewat 1 minggu  ▌ide
```

## Terminal 100×30 saat dibuka

```text
PAPAN TUGAS · ssn-platform              Laptop 23.06 (otomatis 5 dtk) · GitHub — · r=perbarui GitHub

 BACKLOG (6)                     │ TO DO · minggu ini (0)          │ WIP (1)
─────────────────────────────────┼─────────────────────────────────┼────────────────────────────────
 ▌Audit & rekam kinerja tim      │                                 │ ▌P16 Papan tugas kanban
 ▏Semua · 29 Nov                 │                                 │ ▏Platform/Alat PM · C#2
                                 │                                 │ ▏◐Agt ○Psh ○CI ○Main ○Stg
 ▌Riwayat Harga Jual             │                                 │ ▏Giliran: Agent · 8 mnt
 ▏CK · 30 Nov                    │                                 │
                                 │                                 │
 ▌Teks muncul sebelum dialog WA …│                                 │
 ▏CK · 6 Des · bug               │                                 │
                                 │                                 │
 ▌Tulisan login Google "to conti…│                                 │
 ▏Platform · 29 Nov              │                                 │
                                 │                                 │
 ▌Daftar Acuan Packing ±241 perm…│                                 │
 ▏CK · 2 Des                     │                                 │
                                 │                                 │
 ▌HRD M2 Pengajuan               │                                 │
 ▏HRD · 6 Des                    │                                 │
                                 │                                 │
────────────────────────────────────────────────────────────────────────────────────────────────────
←→ kolom  ↑↓ gulir  Enter buka brief  f filter modul  s riwayat Done  r perbarui GitHub  q keluar

Warna garis kartu:  ▌Owner  ▌PM  ▌Agent  ▌Blocked  ▌OK/selesai  ▌lewat 1 minggu  ▌ide
```

## Terminal 100×30 setelah dua kali →

```text
PAPAN TUGAS · ssn-platform              Laptop 23.06 (otomatis 5 dtk) · GitHub — · r=perbarui GitHub

 WIP (1)                         │ BLOCKED (0)                     │ STAG (4)
─────────────────────────────────┼─────────────────────────────────┼────────────────────────────────
 ▌P16 Papan tugas kanban         │                                 │ ▌Menunggu rilis v1.0
 ▏Platform/Alat PM · C#2         │                                 │ ▏115 tugas · Enter=lihat
 ▏◐Agt ○Psh ○CI ○Main ○Stg       │                                 │
 ▏Giliran: Agent · 8 mnt         │                                 │ ▌P0g Stabilkan dua tes WebKit …
                                 │                                 │ ▏OK · tunggu rilis
                                 │                                 │
                                 │                                 │ ▌P14z2 Cek harga revisi uji 6 …
                                 │                                 │ ▏OK · tunggu rilis
                                 │                                 │
                                 │                                 │ ▌P14z3 Satuan beda antara PO, …
                                 │                                 │ ▏OK · tunggu rilis
                                 │                                 │
────────────────────────────────────────────────────────────────────────────────────────────────────
←→ kolom  ↑↓ gulir  Enter buka brief  f filter modul  s riwayat Done  r perbarui GitHub  q keluar

Warna garis kartu:  ▌Owner  ▌PM  ▌Agent  ▌Blocked  ▌OK/selesai  ▌lewat 1 minggu  ▌ide
```

## Panel samping pada 42 kolom

```text
┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄
P14z3 Satuan & harga beli
✓Agt ✓Psh ✓CI ✓Main ✓Stg ✓OK ○Prod
▸ OK on Staging, waiting Prod release
┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄
P15g Outlet HO dan wilayah
✓Agt ✓Psh ✓CI ✓Main ✓Stg ◐OK ○Prod
▸ waiting owner test on Staging
─────────────────────────────────────────
✓ done · ◐ running · ◐ you
✗ failed · ○ not yet
Every 5s · Cmd+click title = brief
```
