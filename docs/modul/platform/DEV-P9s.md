# DEV P9s — Ulang tes CI sekali saat browser crash

`scripts/ci/playwright.mjs` menambahkan reporter JSON ketika `CI=true` atau `GITHUB_ACTIONS=true`. Reporter menyimpan setiap ID proyek dan tes dari Playwright. Reporter JSON bawaan menggabungkan tes dengan judul dan lokasi sama lintas proyek, sehingga ID yang tersisa di satu entri belum tentu ID milik proyek yang crash.

Jika run gagal, skrip memeriksa setiap galat pada tes yang gagal dan mencocokkan ID-nya dengan daftar `--last-failed`. Galat tingkat runner, interupsi, timeout, kegagalan `expect`, laporan yang hilang/rusak, atau daftar ID yang berbeda menutup jalur ulangan. Bila semua cocok, Playwright menjalankan ulang daftar tersebut satu kali. Hasil ulang menentukan status langkah CI. Tes yang pulih dicatat di log dan GitHub job summary bersama proyek, nama tes, dan pesan crash. Laporan sementara dibersihkan setelah langkah selesai. Jumlah worker, konfigurasi `retries`, dan perintah tes lokal tetap sama.

| Pola crash | Alasan |
| --- | --- |
| `Cannot find parent object browser` | Galat protokol WebKit yang dilaporkan di run 46296328669 dan 46297351447. |
| `Target page, context or browser has been closed` | Playwright sudah kehilangan target. Dipakai hanya bila tak ada kegagalan biasa lain. Pesan ini muncul di simulasi WebKit lokal. |
| `browser has disconnected` | Pola dari brief untuk koneksi ke proses browser yang putus. |
| `Browser closed` | Pola dari brief untuk browser yang sudah berhenti. |

Pencocokan memakai baris pertama tiap galat setelah nama API, misalnya `page.title:`. Pesan crash yang hanya dikutip di detail kegagalan `expect` atau timeout tidak memicu ulangan. Unit test penggolong ikut dijalankan di job CI setelah Node tersedia.

## Sisa untuk PM

Verifikasi satu run cabang di GitHub Actions. Simulasi lokal mencakup jalur ulang dan ringkasan, sedangkan hasil runner GitHub dicatat PM setelah push.
