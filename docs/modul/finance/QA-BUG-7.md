# QA BUG-7 — Barang di nota pada HP

| Kriteria | Bukti uji |
| --- | --- |
| HP 360 px mengikuti mockup A | Tes mengukur pemilih bahan dan tombol agar berada di dalam kartu dan memenuhi lebarnya. Bagian kartu tidak memiliki gulir horizontal. Nama, harga nota, jumlah, dan tujuan tautan diperiksa. |
| Barang di PO lain | Tes memeriksa lencana biru, teks pembayaran, dan ketiadaan kontrol tambah. |
| Alur Tambahkan | Bahan dipilih melalui pemilih yang sudah ada. Tes memeriksa ID bahan, indeks barang, serta Alasan pada permintaan dan memastikan kartu menghilang setelah berhasil. |
| Laptop 1280 px | Tes memeriksa kelima judul kolom dan menjalankan penambahan lewat tabel. |

Typecheck, lint, tes unit, dan build lulus. Tiga spec terkait lulus 27 kasus Playwright di Chromium 360 px, Chromium 1280 px, dan WebKit 360 px.

## Perbandingan HP

- [Mockup A dan aplikasi terang](qa-screenshot/bug-7/banding-360-light.png)
- [Mockup A dan aplikasi gelap](qa-screenshot/bug-7/banding-360-dark.png)

Tombol pada tangkapan aplikasi redup sebelum bahan dipilih, sesuai syarat tindakan. Pengujian memakai data fiktif lokal. CI, Staging, Wallet asli, dan HP fisik belum diverifikasi.
