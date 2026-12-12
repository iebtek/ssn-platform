# QA-P80 · Monitoring Dashboard

| Butir | Hasil | Bukti |
| --- | --- | --- |
| 1 · Keterangan di bawah | Lulus | Chrome 1500, 640, 390, dan 360 px memeriksa posisi terakhir, keadaan awal tertutup, buka dan tutup, semua tab, serta kartu tetap terbuka setelah hitungan agent berubah lewat pembaruan data. Tes juga memeriksa tiga kotak, tata letak bertumpuk pada ≤640 px, titik akhir, dan lebar konten. |
| 2 · Tabel Tugas | Lulus | Chrome memeriksa judul sebagai teks biasa berwarna `--strong`, kode tanpa brief, serta warna, garis bawah, dan tujuan ketiga tautan. Chromium dan WebKit 360 px membuka tiga dokumen fiktif, menguji gulir tabel dan memastikan ketukan membuka teks judul yang terpotong. |
| 3 · Tes dan bukti | Lulus | 140 tes Python alat PM dan 14 tes browser lulus. Enam tangkapan Chrome memakai data contoh. |

| Tangkapan Chrome | 1500 px | 390 px |
| --- | --- | --- |
| Keterangan tertutup | [1500](qa-screenshot/p80/keterangan-tertutup-1500.png) | [390](qa-screenshot/p80/keterangan-tertutup-390.png) |
| Keterangan terbuka | [1500](qa-screenshot/p80/keterangan-terbuka-1500.png) | [390](qa-screenshot/p80/keterangan-terbuka-390.png) |
| Tabel Tugas | [1500](qa-screenshot/p80/tabel-tugas-1500.png) | [390](qa-screenshot/p80/tabel-tugas-390.png) |

```sh
python3 -B -m unittest discover -s docs/brief/referensi-papan-tugas -p 'tes_*.py'
P80_QA_DIR=docs/modul/alat-pm/qa-screenshot/p80 node --test docs/brief/referensi-papan-tugas/tes_p*.mjs
```

Pemeriksaan umum `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus. Lint mencatat tiga peringatan yang sudah ada. Tes browser di atas memakai server lokal alat PM. `test:e2e:cepat` dipakai untuk layar aplikasi.

Pemasangan PM, data aktif, tautan GitHub sungguhan, dan HP fisik belum diuji.
