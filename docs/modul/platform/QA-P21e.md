# QA P21e — ONGOING TASK

- Mockup P21e dibuka di Chromium. Render ramai memakai **48 dari 49 baris** dan lebar maksimum **187 dari 188 kolom**. Skenarionya memuat tiga agent bekerja, tiga runner, empat baris per antrean dan masing-masing satu sisanya, serta delapan baris ONGOING dan satu sisanya.
- Tes memeriksa urutan Owner → berjalan → gagal, tugas tanpa agent, pengecualian tugas OK/Done/belum mulai, lama tampil di kanan, chip modul, tautan brief hanya di judul, tautan Staging, dan ringkasan PAPAN satu baris.
- Render 37 kolom tetap memakai panel sempit. Data CI kosong dan ONGOING kosong juga diuji.
- `py_compile`, 23 tes Python panel/papan, typecheck, lint, tes unit repo, dan build Webpack lulus. Data papan dan daftar agent tidak diubah.

## Render asli pada 188 × 49

Keluaran skrip yang terpasang dengan data uji. Kode warna dan penanda tautan terminal dibuang dari cuplikan ini.

```text
SSN PLATFORM · PANTAU                                                                                                                                             PM cek 01:45 ✓   01:46:12

┌─ C#1 ─────────────────────────────────────── gpt-6.2-sol·M ┐ ┌─ C#2 ─────────────────────────────────────── gpt-6.2-sol·M ┐ ┌─ C#3 ────────────────────────────────────── gpt-6.2-sol·M ┐
│ ● working                                             HRD  │ │ ● working                                             HRD  │ │ ● working                                                 │
│ P21a Revisi layar alat PM untuk Owner dan tim operasional  │ │ P21b Revisi layar alat PM untuk Owner dan tim operasional  │ │ P21d Revisi layar alat PM untuk Owner dan tim operasional │
│                                                            │ │                                                            │ │                                                           │
│ ◐Agt  ○Psh  ○CI  ○Main  ○Stg  ○OK  ○Prod                   │ │ ◐Agt  ○Psh  ○CI  ○Main  ○Stg  ○OK  ○Prod                   │ │ ◐Agt  ○Psh  ○CI  ○Main  ○Stg  ○OK  ○Prod                  │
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

┌─ ONGOING TASK ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────── 9 berjalan ┐
│ Tugas                                                    Modul        Agent  Tahap                                 Keterangan                                                      Lama │
│ P221       Uji alur lengkap di HP                         HRD         —      ✓Agt ✓Psh ✓CI ✓Main ✓Stg ◐OK ○Prod    ▸ waiting owner test on Staging stag link                        15m │
│ P222       Uji alur lengkap di HP                         —           —      ✓Agt ✓Psh ✓CI ✓Main ✓Stg ◐OK ○Prod    ▸ waiting owner test on Staging stag link                        15m │
│ P21a       Revisi layar alat PM untuk Owner dan tim ope…  HRD         C#1    ◐Agt ○Psh ○CI ○Main ○Stg ○OK ○Prod    ▸ C#1 Running screen tests (Playwright)  71%                     15m │
│ P21b       Revisi layar alat PM untuk Owner dan tim ope…  HRD         C#2    ◐Agt ○Psh ○CI ○Main ○Stg ○OK ○Prod    ▸ C#2 Running screen tests (Playwright)  71%                     15m │
│ P21d       Revisi layar alat PM untuk Owner dan tim ope…  Platform    C#3    ◐Agt ○Psh ○CI ○Main ○Stg ○OK ○Prod    ▸ C#3 Running screen tests (Playwright)  71%                     15m │
│ P241       Periksa regresi stabilitas                     —           —      ✓Agt ✓Psh ✗CI ○Main ○Stg ○OK ○Prod    ▸ CI failed                                                      15m │
│ P242       Periksa regresi stabilitas                     —           —      ✓Agt ✓Psh ✗CI ○Main ○Stg ○OK ○Prod    ▸ CI failed                                                      15m │
│ P243       Periksa regresi stabilitas                     —           —      ✓Agt ✓Psh ✗CI ○Main ○Stg ○OK ○Prod    ▸ CI failed                                                      15m │
│ +1 more                                                                                                                                                                                 │
└─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┘
┌─ PAPAN ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ To Do 7    Blocked 1    Staging 1  menunggu rilis Prod                                                                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┘

✓ done  ◐ running  ◐ you  ✗ failed  ○ not yet                                                                                                            Every 5s · Cmd+click judul = brief
```

Terminal interaktif Owner, pembukaan tautan, dan data GitHub nyata belum diuji. Supabase dan Playwright aplikasi tidak dijalankan karena ini perubahan panel terminal.
