# QA P11f — Inventori Stok dan Beranda

Data fiktif diuji di Supabase lokal jalur 3.

| Kriteria | Bukti |
| --- | --- |
| Saldo dan rekap induk–varian | pgTAP membuat Log, Packing, lalu Nota Final dan Void. Tes memeriksa saldo, modal, Hasil Produksi, Pakai Produksi, Terjual, dan ID serta nomor Nota dari kartu stok. |
| Beranda dari data asli | pgTAP memeriksa angka produksi hari ini, sisa kemarin, kekurangan bahan, waste, total Nota Final, dan pemulihan total setelah Void. Playwright memeriksa Log uji tampil di Beranda dan seri penjualan dimuat. |
| Akses | pgTAP memeriksa Owner dan Inventory dapat membaca harga serta akun HRD ditolak view dan RPC. Playwright memeriksa Beranda dan Inventori ditolak untuk HRD. |
| Pola P9u dan P10c | Playwright memeriksa pencarian varian dengan konteks induk, indentasi, pagination yang mengulang induk, lebar tabel, Detail Stok per produk, saldo, dan tautan Nota. Pergerakan produk tampil tanpa Riwayat Harga Beli. |

## Hasil pemeriksaan

- Seluruh pgTAP lulus setelah reset jalur 3, mencakup 772 cek dari 23 berkas. P11f menambah 22 cek.

- Typecheck, lint, unit, dan build lulus. Lint masih melaporkan satu peringatan lama pada impor tidak terpakai di spec P8g3.
- Chromium 360 dan 1280 lulus 54 kasus unik. Cakupan P11f, P5 Stok dan UI, P9r, P9u, alur-stok, keseragaman-daftar, P10c, P9d, P8e3, dan gaya. P9d memeriksa terang, gelap, kontras, dan pemulihan setelah RPC gagal. Pengukuran 4G opsional P9d tidak dijalankan.
- Fixture induk–varian P9u dan detail produk P10c dibuat lewat RPC Supabase lokal. P9u menyaring respons ke grup fixture dan menyuntikkan baris bahan uji untuk mengendalikan batas halaman.

Tangkapan terang 360 dan 1280 ada di [qa-screenshot/p11f](qa-screenshot/p11f), mencakup Inventori, Detail Stok varian, dan Beranda.

Staging, akun Google sungguhan, dan perangkat fisik belum diuji.

## Gabungan P11c, P11e, dan P11f

P11f menggabungkan `codex/p11e` pada `fa45699`, yang sudah memuat P11c. Di Chromium 360 dan 1280, klik pergerakan Terjual membuka Nota asli dengan nomor dan varian yang sesuai. Regresi Acuan, Penjualan, Inventori, Beranda, alur stok, keseragaman daftar, gaya, serta dialog P9t dan P9x lulus dalam 66 kasus. Dua kasus pengukuran 4G opsional dilewati. Seluruh 777 cek SQL serta typecheck, lint, unit, dan build lulus.

## Setelah kartu HP P10i dan P10j

Setelah menggabungkan P11e `d52bc55`, 16 kasus dari P11f, P9u, dan P9d lulus di Chromium 360 dan 1280. Klik Terjual tetap membuka Nota dengan nomor dan varian yang tepat. Dua kasus pengukuran 4G opsional dilewati. Typecheck, lint, unit, dan build lulus. Berkas migrasi P11e dan P11f tetap sama.
