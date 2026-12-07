# QA P21c — Label modul dan epic

- Mockup pilihan B dibuka di Chromium sebelum perubahan. Render terminal menguji label modul di baris kedua dan epic di baris ketiga. Tes memeriksa bahwa kartu tanpa epic tetap memakai tinggi lama dan label panjang dipotong dengan elipsis tanpa melampaui lebar 24 kolom. Warna label tetap sama saat judul diinvers.
- Tes mencakup putaran filter `e`, bantuan tombol, epic aktif, gabungan dengan `f`, isi kelompok, riwayat Prod, serta kunci epic yang hilang atau rusak.
- `py_compile` dan 21 tes Python panel dan papan lulus. Typecheck, lint, tes unit repo, serta build Webpack lulus. Salinan repo identik dengan skrip lokal. Data papan tidak diubah.

## Cuplikan render 190 kolom

Cuplikan diambil dari renderer papan lokal setelah memilih epic Alat PM & CI. Kode warna ANSI dibuang dari cuplikan. Keberadaan warna biru, ungu, dan invers judul diperiksa pada keluaran asli.

```text
Epic Alat PM & CI
 BACKLOG (0)                   │ TO DO · minggu ini (0)        │ WIP (1)                       │ BLOCKED (0)                   │ STAG (0)                      │ PROD/DONE (6)
───────────────────────────────┼───────────────────────────────┼───────────────────────────────┼───────────────────────────────┼───────────────────────────────┼──────────────────────────────
                               │                               │ ▌P21c Label modul dan epic di…│                               │                               │ ▌P16 Papan tugas kanban di t…
                               │                               │ ▏ Platform  C#1               │                               │                               │ ▏ Platform  Prod alat · 7 Des
                               │                               │ ▏ Alat PM & CI                │                               │                               │ ▏ Alat PM & CI
←→ kolom  ↑↓ gulir  Enter buka brief  f filter modul  e filter epic  s riwayat Done  r perbarui GitHub  q keluar
```

Render dan penekanan tombol diuji lewat kode papan. Tampilan di terminal interaktif Owner belum diuji. Aplikasi web dan Supabase berada di luar uji fitur ini.
