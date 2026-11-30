# QA P11e · Harga Produk dan Penjualan

| Cek | Bukti |
| --- | --- |
| Harga Produk tersimpan | Owner mengubah harga dan membacanya kembali setelah muat ulang. Manager dan Inventory melihat nilai yang sama tanpa isian ubah, dan RPC menolak perubahan dari kedua peran. HRD ditolak di layar dan view mengembalikan daftar kosong. |
| Draf, Final, Void, Hapus Draf | Draf tidak mengubah saldo 5 pcs. Final 7 pcs menghasilkan saldo −2 dan peringatan. Void mengembalikan saldo 5. Hapus Draf tidak mengubah saldo. |
| Harga otomatis dan manual | Harga otomatis berubah dari Rp12.000 menjadi Rp15.000 saat Final dan pesannya terlihat. Harga manual Manager Rp13.000 tetap tampil saat Inventory membuka dan memfinalkan Draf, walaupun master sudah Rp16.000. |
| Snapshot Nota dan Pembeli | Setelah nama dan telepon Pembeli berubah, cetak menunjukkan nama lama dan dialog WhatsApp memakai telepon snapshot. Hapus Pembeli terpakai menampilkan alasan dari database. |
| Tampilan | Posisi bilah cari dan pagination tetap mengikuti tes keseragaman daftar. Tes PDF A4, WhatsApp, konfirmasi dari daftar, serta format angka tetap dijalankan. |

### Tangkapan lokal terang

| Layar | 360 px | 1280 px |
| --- | --- | --- |
| Harga Produk | [360](qa-screenshot/p11e/harga-produk-360.png) | [1280](qa-screenshot/p11e/harga-produk-1280.png) |
| Nota Final dengan pesan harga dan stok | [360](qa-screenshot/p11e/pesan-final-360.png) | [1280](qa-screenshot/p11e/pesan-final-1280.png) |
| Pembeli terpakai | [360](qa-screenshot/p11e/hapus-pembeli-360.png) | [1280](qa-screenshot/p11e/hapus-pembeli-1280.png) |

Supabase lokal jalur 3 di-reset dan diberi data uji setelah perbaikan STOK_MINUS P11b. Tes fokus P11e dan P9z lulus **10/10** di Chromium 360 dan 1280. Regresi sebelumnya lulus 42/44. Dua kegagalan P9z memakai ID Pembeli contoh yang ditolak RPC, lalu lulus di kedua proyek setelah tes membuat Pembeli di database. Typecheck, lint, tes unit, dan build lulus. Lint mencatat satu peringatan lama di spec P8g3.

### Tinjauan cetak

Migrasi `20261201001400` lulus di jalur 3. Seluruh pgTAP lulus dengan **755 pemeriksaan**, termasuk lima cek peran pembuat dan akses view. Tes browser memeriksa bahwa Nota yang dibuat Manager dan difinalkan Inventory tetap mencetak “Dibuat oleh Manager”. [Bukti dari Chromium 360](qa-screenshot/p11e/cetak-nota-360.png) · [Bukti dari Chromium 1280](qa-screenshot/p11e/cetak-nota-1280.png)

P11e dan P10h lulus **18/18** di Chromium 360, Chromium 1280, dan WebKit 360. Tes P10h memeriksa jarak kolom angka ke teks minimal 24 px dan lebar cetak A4. Typecheck, lint, unit test, dan build lulus setelah penggabungan P10h.

Perangkat fisik dan Staging belum diuji. Pengiriman WhatsApp asli di luar pengujian.

## Gabungan fixture P11c dan P11e

Setelah merge main `6cd2348`, seluruh 112 kasus dari `isian-angka-semua-menu`, `p10h-jarak-cetak`, `p8h1-filter-cetak`, `p9t-konfirmasi-di-daftar-a`, `p9x-dialog-seragam`, dan `p11e-penjualan` lulus di Chromium 360 dan 1280 dengan Supabase lokal jalur 3. Typecheck, lint, unit, dan build lulus. Peringatan lint lama P8g3 masih tercatat.

## Gabungan kartu HP P10i

Setelah menggabungkan main `76d8fcf`, cek `p8f-penjualan`, `p11e-penjualan`, `p5-ui`, dan `p10f-jarak-kolom-angka` lulus 19 kasus di Chromium 360 dan 1280. Tes kartu stok P10g hanya berlaku di 360. Asersi harga manual sekarang memeriksa sel bernama persis Rp13.000 karena kartu HP menambahkan label visual Harga Jual. Typecheck, lint, unit, dan build lulus.
