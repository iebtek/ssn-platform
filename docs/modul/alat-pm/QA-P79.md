# QA-P79 · Monitoring Dashboard

| Butir | Hasil | Bukti |
| --- | --- | --- |
| 1–2 · Nama dan Geist | Lulus | Python memeriksa judul HTML dan respons WOFF2. Chrome memeriksa judul, H1, serta font Geist benar-benar dimuat. |
| 3 · Enam slot | Lulus | Chrome memeriksa jumlah kolom pada 1280, 1100, 1099, 900, dan 360 px, tinggi kartu sebaris, posisi bar progres, serta ikon dan teks Idle. |
| 4 · Perlu Anda | Lulus | Chrome memeriksa keadaan awal terbuka, lipat/buka, ringkasan per peran, chip Lock, serta perbedaan tinggi baris di 1500 dan 390 px. |
| 5 · Status | Lulus | Python menguji urutan kelompok, tanggal Locked, prioritas mendesak, syarat masuk `main`, dan blokir manual. Chrome memeriksa Menunggu dan Terhambat sebagai dua pilihan penyaring. |
| 6 · Tabel | Lulus | Chrome memeriksa hanya kode yang berupa tautan. Sesuai keputusan Owner, pada 390 px kepala kolom dan sel Kode tetap di kiri pada dua posisi geser, sementara kolom Tugas bergerak. Di 1500 px Kode memakai posisi biasa sesuai mockup. |
| 7 · C#6 | Lulus | Python memeriksa konfigurasi lama dan `prioritas` opsional. Chrome memeriksa label saat C#6 aktif dan Idle, serta pesan antrean untuk keduanya. |
| 8 · Bukti | Lulus lokal | 140 tes Python alat PM, 28 tes server setelah perbaikan font, dan 10 tes browser melalui Node. |

## Tangkapan Chrome dengan data contoh

| Keadaan | 1500 px | 390 px · tabel digeser, Kode beku |
| --- | --- | --- |
| Empat aktif, dua Idle | [1500](qa-screenshot/p79/kondisi-sekarang-1500.png) | [390](qa-screenshot/p79/kondisi-sekarang-390.png) |
| Enam aktif | [1500](qa-screenshot/p79/enam-aktif-1500.png) | [390](qa-screenshot/p79/enam-aktif-390.png) |
| Semua Idle | [1500](qa-screenshot/p79/semua-idle-1500.png) | [390](qa-screenshot/p79/semua-idle-390.png) |
| Tugas Alat PM, C#6 Idle | [1500](qa-screenshot/p79/alat-pm-c6-idle-1500.png) | [390](qa-screenshot/p79/alat-pm-c6-idle-390.png) |

```sh
python3 -B -m unittest discover -s docs/brief/referensi-papan-tugas -p 'tes_*.py'
P79_QA_DIR=docs/modul/alat-pm/qa-screenshot/p79 node --test docs/brief/referensi-papan-tugas/tes_p*.mjs
```

Belum diuji pada data aktif PM atau perangkat HP fisik. Suite aplikasi lewat pnpm belum dijalankan karena pnpm tidak tersedia di lingkungan ini. CI cabang diperiksa oleh PM setelah push.
