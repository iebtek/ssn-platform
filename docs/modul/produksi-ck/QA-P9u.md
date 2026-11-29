# QA P9u — Kelompok Inventori Stok

Diuji di Supabase lokal jalur 2 dan Chromium 360 serta 1280.

| Kriteria | Bukti |
| --- | --- |
| Kelompok meniru Harga Produk | Tes mengukur posisi varian di bawah dan di kanan nama induk, serta memeriksa ikon indentasi. Tangkapan membandingkan kedua layar. |
| Saldo dan Detail Stok terpisah | Induk menampilkan 1.200 g dan Botol 150 ml menampilkan 18 botol. Aksi Lihat membuka dua alamat `?stok=` yang berbeda, masing-masing dengan saldo dan judul Detail Stok. |
| Pencarian mempertahankan konteks | Pencarian Botol 150 ml menyisakan induk dan satu varian. Pencarian Minyak Bawang menampilkan dua varian. |
| Baris biasa dan pagination | Bahan contoh dari respons API fase 1 tetap satu baris Bahan tanpa indentasi. Fixture 24 bahan memotong kelompok di batas halaman. Halaman berikutnya mengulang induk dengan “(lanjutan)”, sesuai pola Harga Produk. |
| Keseragaman 14 menu | Lulus pada kedua lebar, termasuk jarak pagination ke dasar kartu dan tepi kiri judul, isian cari, serta tabel. |
| Kolom Status dan Aksi setelah revisi PM | Spec P9u mengukur bahwa judul Status dan Aksi serta lencana Status terlihat utuh di 1280, tanpa gulir horizontal tabel pada data uji. Di 360, tabel masih bisa digulir ke kanan dan lebar halaman tetap 360 px. |

Tangkapan berdampingan, Inventori Stok di kiri dan Harga Produk di kanan. [360 px](qa-screenshot/p9u/banding-360.png) · [1280 px](qa-screenshot/p9u/banding-1280.png)

Typecheck, lint, unit, dan build lulus. Sebanyak 14 tes regresi dan empat tes P9u lulus di kedua lebar. Pengujian ulang dibatasi ke spec baru karena pemilih tangkapan Harga Produk awalnya menemukan dua varian bernama Botol 150 ml. Tangkapan kini memakai hasil pencarian Minyak Bawang.

Relasi induk–varian di database, saldo per periode, mutasi fase 2, WebKit, dan HP fisik belum diuji.
