# QA P21d — Panel pantau layar penuh

| Kriteria | Hasil lokal |
| --- | --- |
| Mockup dan ukuran | Mockup dibuka di Chromium sebelum perubahan. Render ramai 188 × 49 memakai 43 baris dan setiap baris muat. Ketiga agent bekerja, tiga runner aktif, dan kedua antrean melebihi empat entri. |
| Label dan antrean agent | Label kosong tidak merender label. Tes memeriksa tugas urgent didahulukan, umur antre, tugas aktif/OK dan entri tanpa waktu dikeluarkan, serta batas empat. |
| CI dan giliran Owner | Ketiga jenis kerja CI, status runner, progres, pemakaian GitHub, hasil terakhir, batas antrean, dan tautan pratinjau diperiksa. CI tanpa data dan giliran kosong tetap bisa dirender. |
| Tampilan sempit | Uji 37 kolom masih menampilkan AGENTS dan ONGOING TASK. Uji 150 kolom beralih ke susunan layar penuh. |
| Pemasangan | `py_compile` dan 23 tes panel/papan lulus. Typecheck, lint, tes unit repo, dan build Webpack lulus. Skrip sudah dicadangkan dan pemasangan dilakukan sekali. |

## Render asli 188 × 49

Keluaran renderer panel yang terpasang menggunakan jam, status GitHub, tugas, dan sesi contoh. Kode warna dan penanda tautan terminal dibuang dari cuplikan.

```text
SSN PLATFORM · PANTAU                                                                                                                                             PM cek 01:45 ✓   01:46:12

┌─ C#1 ─────────────────────────────────────── gpt-6.2-sol·M ┐ ┌─ C#2 ─────────────────────────────────────── gpt-6.2-sol·M ┐ ┌─ C#3 ────────────────────────────────────── gpt-6.2-sol·M ┐
│ ● working                                             HRD  │ │ ● working                                             HRD  │ │ ● working                                                 │
│                                                            │ │                                                            │ │                                                           │
│ P21a Revisi layar alat PM untuk Owner dan tim operasional  │ │ P21b Revisi layar alat PM untuk Owner dan tim operasional  │ │ P21d Revisi layar alat PM untuk Owner dan tim operasional │
│                                                            │ │                                                            │ │                                                           │
│                                                            │ │                                                            │ │                                                           │
│ ◐Agt  ○Psh  ○CI  ○Main  ○Stg  ○OK  ○Prod                   │ │ ◐Agt  ○Psh  ○CI  ○Main  ○Stg  ○OK  ○Prod                   │ │ ◐Agt  ○Psh  ○CI  ○Main  ○Stg  ○OK  ○Prod                  │
│                                                            │ │                                                            │ │                                                           │
│ ▸ C#1 Running screen tests (Playwright)                71% │ │ ▸ C#2 Running screen tests (Playwright)                71% │ │ ▸ C#3 Running screen tests (Playwright)               71% │
│ █████████████████████████████████████████░░░░░░░░░░░░░░░░░ │ │ █████████████████████████████████████████░░░░░░░░░░░░░░░░░ │ │ ████████████████████████████████████████░░░░░░░░░░░░░░░░░ │
│ ETA 01:58 WIB · ~12m left                                  │ │ ETA 01:58 WIB · ~12m left                                  │ │ ETA 01:58 WIB · ~12m left                                 │
└────────────────────────────────────────────────────────────┘ └────────────────────────────────────────────────────────────┘ └───────────────────────────────────────────────────────────┘

┌─ AGENT QUEUE ────────────────────────────────────────────────────────────────── 5 waiting ┐ ┌─ CI (automated tests) ────────────────────────────────────────────────────────────────────┐
│ 1! P231        Tugas antre 1                                           Broadcast   11 mnt │ │ main      ✓ passed sha-mai                                                                │
│ 2  P235        Tugas antre 5                                           Broadcast   15 mnt │ │ Runner 1  ● p21a           ████████████████████░░░░░░░░░░░░░░░░░░░░  50%                  │
│ 3  P234        Tugas antre 4                                           Broadcast   14 mnt │ │           Step 11/28 · Supabase                                                           │
│ 4  P233        Tugas antre 3                                           Broadcast   13 mnt │ │ Runner 2  ● p21b           ████████████████████░░░░░░░░░░░░░░░░░░░░  50%                  │
│ +1 more                                                                                   │ │           Step 11/28 · Supabase                                                           │
│                                                                                           │ │ Runner 3  ● p21d           ████████████████████░░░░░░░░░░░░░░░░░░░░  50%                  │
│ Nomor 1 jalan begitu ada agent kosong.                                                    │ │           Step 11/28 · Supabase                          GitHub, 640/1500 menit bulan ini │
│                                                                                           │ │ ───────────────────────────────────────────────────────────────────────────────────────── │
│                                                                                           │ │ CI QUEUE                                                                        5 waiting │
│                                                                                           │ │ 1  tes                     tes cabang                                              15 mnt │
│                                                                                           │ │ 2  main                    tes sesudah gabung                                      15 mnt │
│                                                                                           │ │ 3  main                    migrasi Staging                                         15 mnt │
│                                                                                           │ │ 4  tes-2                   tes cabang                                              15 mnt │
│                                                                                           │ │ +1 more                                                                                   │
│                                                                                           │ │ ───────────────────────────────────────────────────────────────────────────────────────── │
│                                                                                           │ │ Terakhir  ✓ main                                                                          │
└───────────────────────────────────────────────────────────────────────────────────────────┘ └───────────────────────────────────────────────────────────────────────────────────────────┘

┌─ GILIRAN KAMU ────────────────────────────────────────────────────────────────────────────┐ ┌─ PAPAN ───────────────────────────────────────────────────────────────────────────────────┐
│ ◐ P221        Coba pratinjau di HP            https://codex-p221-stag.sngroup.workers.dev │ │ To Do      7                                                                              │
│ ◐ P222        Coba pratinjau di HP            https://codex-p222-stag.sngroup.workers.dev │ │ Blocked    0                                                                              │
│ ◐ P223        Coba pratinjau di HP            https://codex-p223-stag.sngroup.workers.dev │ │ Staging    1  menunggu rilis Prod                                                         │
│ ◐ P224        Coba pratinjau di HP            https://codex-p224-stag.sngroup.workers.dev │ │                                                                                           │
│ +2 more                                                                                   │ │                                                                                           │
└───────────────────────────────────────────────────────────────────────────────────────────┘ └───────────────────────────────────────────────────────────────────────────────────────────┘

✓ done  ◐ running  ◐ you  ✗ failed  ○ not yet                                                                                                            Every 5s · Cmd+click judul = brief
```

Terminal interaktif Owner, pembukaan tautan pratinjau, dan pembaruan data GitHub nyata belum diuji. Playwright aplikasi dan Supabase tidak dijalankan karena perubahan ada pada alat terminal.
