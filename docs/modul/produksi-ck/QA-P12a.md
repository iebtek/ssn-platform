# QA P12a — Batch produksi dan hasil layak

| Kriteria | Bukti |
| --- | --- |
| Progres Rencana | 5 dari 10 batch dapat menyelesaikan satu Log. Rencana tetap Aktif. SQL membuktikan Log kedua dapat menutup 10 batch dan sisa 5 batch juga dapat di-Void dengan alasan. |
| Packing | Dari hasil 950 g, 8 layak + 2 tidak layak × 100 g memakai 1.000 g dan ditolak sebelum simpan. 7 + 2 memakai 900 g, menyisakan 50 g, dan menambah saldo 7 kemasan. SQL juga menguji Terbuang sebelum dikemas ikut memakai sisa. |
| Masak | Standar 1.000 g, real 950 g, tidak layak 100 g. Selisih −50 g, total tidak terpakai 150 g, saldo Sub Produk 850 g, dan dokumen Terbuang 100 g bertanggal masak dengan rujukan Log. Catatan, foto, koreksi, Void, dan modal setelah bercampur stok lama ikut diperiksa. |
| Beranda | Batch Log hari ini tetap terhitung walau tanggal Rencana besok atau kemarin. Target hanya menjumlahkan Rencana hari ini. Cek browser membandingkan teks kartu dengan data RPC. |

Mockup Masak Laptop, Packing Laptop, dan Packing HP dibuka di Chromium pada 1280 dan 360. Tangkapan layar terang ada di [qa-screenshot/p12a](qa-screenshot/p12a).

- Typecheck, lint, unit, dan build lulus.
- Seluruh pgTAP lulus setelah reset (832 cek di 26 berkas). Pengulangan berkas P12a setelah penambahan kasus batas lulus 29/29.
- Playwright P12a dan P8b lulus 12/12 di Chromium 360/1280 dan WebKit 360. Regresi P11d, P11l/P11o, P9i, P9v dan P9y juga lulus pada ketiga proyek yang berlaku. Enam cek isian packing di Chromium lulus.

Staging dan iPhone fisik belum diuji.
