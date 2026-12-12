# DEV P77 · Enam agent

Daftar agent operasional dibaca dari `agents.json`. Nama harus berbentuk `C#<angka>`. Kolom `worktree` yang kosong memakai `.worktrees/p<angka+2>`. Perintah alat PM hanya menerima agent terdaftar. Panel web dan terminal menampilkan enam slot dasar sehingga slot yang belum punya entri tetap tampil Siaga. Agent terdaftar berikutnya ikut tampil secara otomatis. Berkas progres dan laporan memakai nomor yang sama, misalnya `C7.json` dan `laporan-C7.txt`.

Panel memakai kartu Runner CI dan kotak terminal P71. Web memakai 3 kolom mulai 1280 px, 2 kolom pada 661–1279 px, serta 1 kolom hingga 660 px. Batang dan persen progres menempati baris yang dipakai bersama oleh kartu sebaris. Terminal memakai 3 kolom mulai lebar terminal 150 karakter, 2 mulai 61, dan 1 di bawahnya.

| Jalur | Project lokal | API / Postgres | Pratinjau | Playwright |
| --- | --- | --- | --- | --- |
| 5 | `ssn-ck-jalur-5` | 60701 / 60702 | 4270 | 4271 |
| 6 | `ssn-ck-jalur-6` | 60801 / 60802 | 4280 | 4281 |

`jalur.mjs` memakai hasil `port.mjs` untuk konfigurasi lokal. Empat belas berkas berikut hanya memperluas daftar port Supabase lokal yang diterima ke 60701 dan 60801.

- `tests/fixture-produksi-db.ts`, `tests/p11f-fixture.ts`, `tests/p14b-nota-fixture.ts`
- `tests/p10a-kolom-barang.spec.ts`, `tests/p10b-kolom-barang-pembelian.spec.ts`, `tests/p10c-detail-stok.spec.ts`, `tests/p10f-jarak-kolom-angka.spec.ts`
- `tests/p11c-acuan.spec.ts`, `tests/p11e-penjualan.spec.ts`, `tests/p4-pembelian.spec.ts`, `tests/p5-stok.spec.ts`
- `tests/p7f-galat-stok.spec.ts`, `tests/p9t-konfirmasi-di-daftar-a.spec.ts`, `tests/p9x-dialog-seragam.spec.ts`

## Pemasangan oleh PM setelah gabung

1. Dari akar repo utama setelah P77 masuk `main`, salin skrip dan aset. Pembersihan memakai Python 3.11 atau lebih baru.

   ```sh
   sumber=docs/brief/referensi-papan-tugas
   cp "$sumber"/{pantau_agent.py,pantau-codex.py,papan-tugas.py,ringkas_pm.py,web-runner-ci.py} ../alat-pm/
   cp "$sumber"/runner-ci/{panel.html,panel.js,contoh.json} ../alat-pm/runner-ci/
   ```

2. Bersihkan cache agent yang sudah Siaga sebelum menambah worktree. Contoh untuk C#4 saat sudah Siaga.

   ```sh
   python3 ../alat-pm/pantau_agent.py bersih-cache 'C#4'
   ```

   Pelepasan melalui `lepas-agent.sh` otomatis membersihkan `.turbo` dan `apps/web/.next` milik agent yang dilepas. Ukuran yang tercetak adalah perkiraan byte yang dibebaskan. Jika ada kegagalan hapus, satu peringatan muncul setelah status Siaga tersimpan.

3. Buat worktree dan tambahkan dua entri berikut ke array `../alat-pm/agents.json`. Alat PM membuat sesi saat tugas pertama diberikan.

   ```sh
   git worktree add --detach .worktrees/p7 main
   git worktree add --detach .worktrees/p8 main
   ```

   ```json
   [
     {"agent": "C#5", "judul": "Siaga", "brief": "", "cabang": "", "worktree": ".worktrees/p7"},
     {"agent": "C#6", "judul": "Siaga", "brief": "", "cabang": "", "worktree": ".worktrees/p8"}
   ]
   ```

4. Muat ulang panel terminal. Jalankan `bash ../alat-pm/web-runner-ci.sh berhenti`, lalu `bash ../alat-pm/web-runner-ci.sh mulai`. Cek C#5 dan C#6 tampil Siaga pada panel dan `bash ../alat-pm/cek-pm.sh`.
