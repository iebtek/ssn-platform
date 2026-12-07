# QA P14c-5 — Label metode bayar Wallet

| Kriteria | Bukti |
| --- | --- |
| QRIS, Transfer, Tunai dikirim sebagai Pengeluaran | Tes HTTP Wallet tiruan memeriksa nominal IDR negatif, satu `labelIds` sesuai metode, dan payload lengkap tanpa `transfer` atau penerima. |
| Label hilang atau ambigu | Ketiga metode menghasilkan Gagal sebelum POST. pgTAP memeriksa pesan sesuai metode. |
| Coba lagi dan pencocokan | Tes tiruan mengganti ID label setelah gagal dan memeriksa urutan GET records → GET labels → POST records. Uji regresi membuktikan record yang tersimpan sebelum respons putus masih dikenali meskipun label telah dihapus. |
| Dialog Bayar | Playwright memeriksa posisi Label setelah Kategori dan perubahan nilainya ketika metode QRIS, Transfer, atau Tunai dipilih. |
| Database dan antrean | 1.693 pgTAP dan `uji-bersamaan.mjs` lulus di jalur 3. Reset menerapkan migrasi sampai selesai. Seed CK opsional sesudah reset masih berhenti karena fixture PO lama memakai Inventory. Tes Finance memakai fixture sendiri. |

Pengujian hanya menggunakan Wallet tiruan. CI cabang, Staging, dan transaksi Wallet asli belum diverifikasi.

Typecheck, lint, unit, dan build lulus. Playwright mencatat 21 lulus, 0 gagal, dan 12 pengulangan tes HTTP yang dilewati karena cukup dijalankan sekali. Dialog diperiksa di Chromium 360, Chromium 1280, dan WebKit 360.

Tangkapan kotak Akan dicatat dengan label Tunai tersedia di [360 px](qa-screenshot/p14c-5/label-dialog-360.png) dan [1280 px](qa-screenshot/p14c-5/label-dialog-1280.png).
