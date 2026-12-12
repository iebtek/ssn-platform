# DEV P71 · Agent C#4

C#4 memakai worktree `.worktrees/p6`, progres `/tmp/ssn-pantau/C4.json`, dan laporan `/tmp/ssn-pantau/laporan-C4.txt`. Panel terminal dan web menampilkan C#4 sebagai Siaga saat entri penugasan belum ada. Terminal tetap memakai kotak agent yang ada, berjajar empat mulai 150 kolom terminal dan dua per baris di bawahnya. Panel web memakai kartu Runner CI yang ada, dengan satu kolom sampai 660 px, dua kolom pada 661–1279 px, dan empat mulai 1280 px. Peluncur tetap memakai kolom `chat` untuk mencatat penugasan.

| Jalur | Project lokal | API / Postgres | Pratinjau | Playwright |
| --- | --- | --- | --- | --- |
| `SSN_JALUR=4` | `ssn-ck-jalur-4` | 60601 / 60602 | 4260 | 4261 |

`jalur.mjs` sudah membaca ID dan port dari `port.mjs`. Empat belas berkas tes yang berisi daftar port lokal menambahkan `60601` sesuai perluasan lingkup PM. Tes menggunakan fixture yang menyiapkan datanya sendiri. Untuk tes yang mengunggah foto, jalankan `NOTA_AI_MODE=contoh pnpm jalur start` agar Storage ikut menyala.

## Pemasangan oleh PM setelah gabung

1. Dari akar repo utama setelah `main` memuat P71, salin skrip serta aset yang diperbarui dan buat worktree siaga untuk C#4.

   ```sh
   sumber=docs/brief/referensi-papan-tugas
   cp "$sumber"/{pantau_agent.py,ringkas_pm.py,papan-tugas.py,pantau-codex.py,web-runner-ci.py} ../alat-pm/
   cp "$sumber"/runner-ci/{panel.html,contoh.json} ../alat-pm/runner-ci/
   git worktree add --detach .worktrees/p6 main
   ```

2. Tambahkan satu entri seperti contoh berikut ke array `../alat-pm/agents.json`. Peluncur akan membuat sesi saat PM memberikan tugas pertama.

   ```json
   {
     "agent": "C#4",
     "judul": "Siaga",
     "brief": "",
     "cabang": "",
     "worktree": ".worktrees/p6"
   }
   ```

3. Muat ulang papan tugas terminal dan mulai ulang panel web melalui `web-runner-ci.sh berhenti` lalu `web-runner-ci.sh mulai` dari alat PM. Cek C#4 tampil Siaga di panel dan di `bash ../alat-pm/cek-pm.sh`.
