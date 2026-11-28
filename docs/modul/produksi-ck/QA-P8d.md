# P8d · QA komponen bersama fase 2

## Bukti sebelum dan sesudah

Acuan sebelum perubahan adalah build `5051355`. Kedua versi ditangkap di Chromium tema terang dengan ukuran 360 × 900 dan 1280 × 900. Bahan Baku memakai kategori fiktif yang sama pada kedua versi. Perbandingan gambar terurai menunjukkan **16 dari 16 pasang identik per piksel**.

| Layar | HP 360 | Laptop 1280 |
| --- | --- | --- |
| Acuan Produksi | [Sebelum](qa-screenshot/p8d/sebelum/acuan-produksi-360.png) · [Sesudah](qa-screenshot/p8d/sesudah/acuan-produksi-360.png) | [Sebelum](qa-screenshot/p8d/sebelum/acuan-produksi-1280.png) · [Sesudah](qa-screenshot/p8d/sesudah/acuan-produksi-1280.png) |
| Acuan Packing | [Sebelum](qa-screenshot/p8d/sebelum/acuan-packing-360.png) · [Sesudah](qa-screenshot/p8d/sesudah/acuan-packing-360.png) | [Sebelum](qa-screenshot/p8d/sebelum/acuan-packing-1280.png) · [Sesudah](qa-screenshot/p8d/sesudah/acuan-packing-1280.png) |
| Rencana Produksi | [Sebelum](qa-screenshot/p8d/sebelum/rencana-360.png) · [Sesudah](qa-screenshot/p8d/sesudah/rencana-360.png) | [Sebelum](qa-screenshot/p8d/sebelum/rencana-1280.png) · [Sesudah](qa-screenshot/p8d/sesudah/rencana-1280.png) |
| Log Produksi | [Sebelum](qa-screenshot/p8d/sebelum/log-360.png) · [Sesudah](qa-screenshot/p8d/sesudah/log-360.png) | [Sebelum](qa-screenshot/p8d/sebelum/log-1280.png) · [Sesudah](qa-screenshot/p8d/sesudah/log-1280.png) |
| Bahan Baku, pilihan kategori | [Sebelum](qa-screenshot/p8d/sebelum/bahan-baku-360.png) · [Sesudah](qa-screenshot/p8d/sesudah/bahan-baku-360.png) | [Sebelum](qa-screenshot/p8d/sebelum/bahan-baku-1280.png) · [Sesudah](qa-screenshot/p8d/sesudah/bahan-baku-1280.png) |
| Acuan Produksi, pilihan kategori | [Sebelum](qa-screenshot/p8d/sebelum/pilihan-kategori-produk-360.png) · [Sesudah](qa-screenshot/p8d/sesudah/pilihan-kategori-produk-360.png) | [Sebelum](qa-screenshot/p8d/sebelum/pilihan-kategori-produk-1280.png) · [Sesudah](qa-screenshot/p8d/sesudah/pilihan-kategori-produk-1280.png) |
| Dialog Atur Kategori Bahan Baku | [Sebelum](qa-screenshot/p8d/sebelum/kategori-bahan-360.png) · [Sesudah](qa-screenshot/p8d/sesudah/kategori-bahan-360.png) | [Sebelum](qa-screenshot/p8d/sebelum/kategori-bahan-1280.png) · [Sesudah](qa-screenshot/p8d/sesudah/kategori-bahan-1280.png) |
| Dialog Atur Kategori Acuan Produksi | [Sebelum](qa-screenshot/p8d/sebelum/kategori-produk-360.png) · [Sesudah](qa-screenshot/p8d/sesudah/kategori-produk-360.png) | [Sebelum](qa-screenshot/p8d/sebelum/kategori-produk-1280.png) · [Sesudah](qa-screenshot/p8d/sesudah/kategori-produk-1280.png) |

## Cek implementasi

- Acuan Produksi, Acuan Packing, Rencana Produksi, dan Log Produksi memakai `_bersama/dua-kolom.tsx`. Grid memakai lebar area isi untuk berpindah ke dua kolom pada 1.000 px. Kartu kanan tetap menempel saat digulir, dan bilah tetap menampilkan satu angka di layar sempit.
- Bahan Baku dan Acuan Produksi memakai `_bersama/atur-kategori.tsx`. Pengujian menjalankan tambah, ubah, dan hapus pada data contoh Acuan Produksi serta pada database lokal Bahan Baku. Salinan pembungkus dan dialog yang lama sudah dihapus.
- P8a, P8b, dan P8c memakai satu helper axe yang menunggu animasi selesai. Pengecualian hanya berlaku untuk tombol penjaga fokus internal Base UI. Pemeriksaan kontras Penjualan tetap aktif.
- Typecheck, lint, tes unit, dan build lulus.
- P8a, P8b, dan P8c lulus tiga pengulangan di WebKit 360 jalur `ci`, total 27 dari 27.
- Suite Playwright penuh terakhir di jalur `ci` dengan dua proses paralel lulus di Chromium 360, Chromium 1280, dan WebKit 360. Hasilnya 217 lulus, 5 dilewati, 0 gagal. Tes tambahan “alamat kosong” lulus 3 dari 3.

## Catatan uji ulang

- Percobaan lokal awal bentrok dengan runner laptop pada port dan proyek Supabase `ci`. Pengambilan gambar dipindah ke jalur 3. Suite penuh berikutnya dimulai setelah port dan proyek `ci` bebas.
- Alur stok P5 sempat gagal di WebKit 360 setelah klik **Kembali ke Detail Stok**. Skenario yang sama lulus pada suite berikutnya. Berkas P5 tetap sama.
- Pada pengulangan dengan tiga proses paralel, `tests/alur-stok.spec.ts:33` di WebKit 360 sempat menunggu respons setelah **Kembali ke Detail Stok** sampai batas waktu. Tes dan layar alur stok berada di luar lingkup P8d.
- Satu percobaan terputus saat Mac hibernasi karena baterai 1%. Suite berikutnya memakai sambungan daya dan `caffeinate`.
- Tes Atur Kategori Bahan Baku sempat menyimpan sebelum perubahan nama satuan masuk ke form di WebKit. Tes sekarang mengetik melalui tombol dan menunggu label `Min (g)` sebelum menyimpan. Tiga pengulangan di WebKit 360 lulus.

Supabase jalur 3 dan `ci` sudah dimatikan. Tidak ada kontainer `ci` yang tersisa. Verifikasi ini dilakukan secara lokal. CI GitHub Actions dan tampilan di HP fisik belum diverifikasi.
