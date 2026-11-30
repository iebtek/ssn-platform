# QA P10a — Daftar Stok dan Rencana

Jalur lokal `ssn-ck-jalur-1`. Mockup disetujui dibuka di Chromium 360 dan 1280, tab Stok Opname dan Rencana Produksi, dengan pencarian “kencur”. Warna merah muda pada kolom dan bingkai merah pada aksi di mockup menandai area perubahan.

| Kriteria | Bukti |
| --- | --- |
| Migrasi lokal | Lulus. `p10a_daftar_barang.test.sql` 8/8, meliputi urutan, dokumen kosong, barang nonaktif/terhapus, penghalang keamanan, dan akses Inventory/HRD. |
| Cek kode dan build | Lulus. `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `SSN_JALUR=1 pnpm jalur build`. Lint mencatat satu peringatan impor tak terpakai yang sudah ada di `tests/p8g3-kelompok-wa.spec.ts`. |
| Daftar Stok Opname dan Stok Terbuang | Lulus di Chromium 360 dan 1280. Kolom Barang dan Total barang tampil. Pencarian nama tidak peka kapital, menyingkirkan dokumen yang tidak cocok, dan menyorot nama cocok di depan. Tooltip memuat daftar asli. Nomor Void berupa teks, ikon mata membuka dokumen Void yang tepat, dan baris Draf tetap memiliki menu. |
| Daftar Rencana Produksi | Lulus di Chromium 360 dan 1280. Tanggal berupa teks, hasil “kencur” memindahkan Bumbu Kencur ke depan, nama panjang terpotong satu baris, Total produk berisi 3 dan rata kanan, serta tombol lihat tetap ada. |
| Sebelum migrasi | Lulus di kedua ukuran. Simulasi respons SQL `42703` tetap menampilkan dokumen dan “—” di kedua kolom baru. |
| Regresi | 24/24 di Chromium 360 untuk P5-stok, alur-stok, P9t A/B, P8b, P9y dan P9x. Tes angka prototipe P8b 3/3. Penjaga 14 menu CK, termasuk tepi dan kaki kartu dibanding Supplier, lulus di 360 dan 1280. |
| Tangkapan layar | [Sembilan tangkapan tema terang](qa-screenshot/p10a/) untuk tiga daftar di 360 dan 1280. Pada 360 ada tangkapan kedua setelah menggeser tabel untuk melihat kolom total. Halaman tetap selebar viewport. |

Pratinjau Staging, CI, dan perangkat iPhone asli belum diperiksa.

## Revisi PM sebelum CI

- SQL 8/8 lulus lagi dengan migrasi yang dikoreksi. Kedua view mempertahankan urutan dan nama bahan nonaktif, bahan yang dihapus lunak, serta produk nonaktif. Hanya baris tanpa master menghasilkan NULL.
- Typecheck, lint, unit, dan build lulus. Chromium 360 dan 1280 meluluskan P10a 8/8 dan regresi Penjualan 2/2. Regresi membuka nota Void yang baru dibatalkan lewat ikon mata dan memeriksa nomor serta status di detailnya. Bukti [360](qa-screenshot/p10a/penjualan-360.png) dan [1280](qa-screenshot/p10a/penjualan-1280.png).
- Penjaga langsung gagal di Purchase Order pada kedua lebar. Baris Void hanya memiliki tombol Aksi pada daftar campuran lokal. Faktur berbagi kondisi yang sama di komponen daftar, dan belum tercapai dalam run karena pemeriksaan berhenti di Purchase Order. Perbaikannya masuk wilayah P10b.

## Regresi galat database

Empat spec lulus 43 skenario di Chromium 360, Chromium 1280, dan WebKit 360. Skenario batas waktu nyata tetap dijalankan satu kali di Chromium 1280. Ketiga proyek membuktikan galat `AKSES_DITOLAK` muncul apa adanya setelah satu permintaan dan tanpa tombol Coba lagi. Skenario kompatibilitas kolom Barang juga lulus di ketiga proyek. Typecheck, lint, unit, dan build lulus.
