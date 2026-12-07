# QA P18 — Judul dan modul kartu papan tugas

| Kriteria | Hasil |
| --- | --- |
| Papan lokal | `python3 -m py_compile papan-tugas.py tes_papan.py` dan 10 tes `unittest` lulus. Tes baru gagal pada cadangan sebelum perbaikan karena judul hanya `BUG-1`. |
| Metadata rilis | Tes membuktikan judul dan modul dari papan diutamakan. Sesudah entri BUG-2 dihapus dari data contoh, judul dan modul kembali diambil dari brief. BUG-1 mengambil modul CK dari tautan relatif. |
| Enter, kelompok, dan judul panjang | Tes menekan Enter dua kali dari kartu kelompok dan memastikan perintah `open` menerima jalur brief yang benar. Judul BUG-2 dipotong dengan `…` pada lebar kolom 31. |
| Prod dan riwayat | Tes memeriksa modul, versi, tanggal, serta penggunaan kartu yang sama di riwayat. |
| Data lokal dan salinan | Cadangan dibuat sebelum perubahan. Skrip lokal dan salinan repo identik. Data papan dan daftar agent tidak diubah. |

## Cuplikan render 190 kolom

Cuplikan pertama berasal dari papan lokal dengan `--sekali`. Dua cuplikan berikutnya berasal dari renderer yang sama dengan data sementara untuk kelompok dan riwayat Prod. Kode warna terminal dibuang dari cuplikan.

```text
 BACKLOG (5)                   │ TO DO · minggu ini (0)        │ WIP (2)                       │ BLOCKED (0)                   │ STAG (14)                     │ PROD/DONE (4)
───────────────────────────────┼───────────────────────────────┼───────────────────────────────┼───────────────────────────────┼───────────────────────────────┼──────────────────────────────
                               │                               │                               │                               │ ▌BUG-2 Pesan error teknis di …│
                               │                               │                               │                               │ ▏Finance · OK · tunggu rilis  │

Rilis uji v1.0 (1)  Esc kembali
 ▌BUG-2 Pesan error teknis berbahasa Inggris di dialog Bayar
 ▏Finance · OK · tunggu rilis

Riwayat Prod/Done (1)  Esc kembali
 ▌BUG-5 Lihat bukti jangan buka tab baru
 ▏Finance · Prod v1.0 · 7 Des

```

Uji Enter mencegat proses `open` untuk memeriksa jalurnya. Tampilan aplikasi pembaca Markdown dan tinjauan visual di terminal Owner belum diuji. P18 adalah alat terminal, sehingga bukti tampilan berasal dari renderer Python. Supabase dan Playwright tidak dijalankan.

Typecheck, lint, tes unit repo, dan build Webpack lulus. Build Turbopack standar gagal membuka port internal di lingkungan lokal.
