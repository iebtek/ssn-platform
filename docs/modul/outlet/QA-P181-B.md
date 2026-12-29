# QA · P181-B · Popup pemilih barang Outlet

Diuji headless di jalur 1 dengan Chromium 360 dan 1280 px serta WebKit 360 px.

| Pemeriksaan | Hasil |
|---|---|
| PO, Opname, Faktur, Paket, Kelompok Ekstra, dan pemilih resep di tiga formulir | Lulus. Kolom Pilih di kiri, cari nama/SKU/kode, hitungan pada Terapkan, dan Batal membuang draf. |
| Faktur | Lulus. Hitungan terpisah tetap ada, tanpa pilih semua, dan baris yang dipilih ulang tetap tertaut ke PO. |
| Produk Paket | Lulus. Filter kategori menyaring daftar dan menjaga pilihan di luar hasil. |
| Kelompok Ekstra dan pemilih resep | Lulus. Hasil kosong khusus, aturan layar HP, pilihan terkunci, dan kolom harga modal sesuai pemakai. Tabel resep dapat digeser di dalam popup HP. |
| Kerangka bersama | Lulus. Pencarian sebelum pagination, pilihan lintas halaman, kepala kelompok, kolom tersembunyi di HP, dan Coba lagi saat gagal muat. |
| Playwright `p181-b`, `p181-komponen`, `p176b`, `p176c`, `p176d`, dan `p146` | 168 skenario lulus, 3 dilewati menurut ukuran layar. Satu pencari tombol Faktur sempat ambigu di WebKit, lalu 24 skenario spesifikasi P181-B lulus saat diulang. |
| Typecheck, unit, build | Lulus. Lint 0 error dengan 3 peringatan lama di berkas referensi. |
| pgTAP `p146_produk` | 94/94 lulus. |

## Tangkapan mode terang

| Popup | 1280 px | 360 px |
|---|---|---|
| PO | [Sebelum](qa-screenshot/p181-b/po-sebelum-1280.png) · [Sesudah](qa-screenshot/p181-b/po-sesudah-1280.png) | [Sebelum](qa-screenshot/p181-b/po-sebelum-360.png) · [Sesudah](qa-screenshot/p181-b/po-sesudah-360.png) |
| Stok Opname | [Sebelum](qa-screenshot/p181-b/opname-sebelum-1280.png) · [Sesudah](qa-screenshot/p181-b/opname-sesudah-1280.png) | [Sebelum](qa-screenshot/p181-b/opname-sebelum-360.png) · [Sesudah](qa-screenshot/p181-b/opname-sesudah-360.png) |
| Faktur Pembelian | [Sebelum](qa-screenshot/p181-b/faktur-sebelum-1280.png) · [Sesudah](qa-screenshot/p181-b/faktur-sesudah-1280.png) | [Sebelum](qa-screenshot/p181-b/faktur-sebelum-360.png) · [Sesudah](qa-screenshot/p181-b/faktur-sesudah-360.png) |
| Produk Paket | [Sebelum](qa-screenshot/p181-b/paket-sebelum-1280.png) · [Sesudah](qa-screenshot/p181-b/paket-sesudah-1280.png) | [Sebelum](qa-screenshot/p181-b/paket-sebelum-360.png) · [Sesudah](qa-screenshot/p181-b/paket-sesudah-360.png) |
| Kelompok Ekstra | [Sebelum](qa-screenshot/p181-b/ekstra-sebelum-1280.png) · [Sesudah](qa-screenshot/p181-b/ekstra-sesudah-1280.png) | [Sebelum](qa-screenshot/p181-b/ekstra-sebelum-360.png) · [Sesudah](qa-screenshot/p181-b/ekstra-sesudah-360.png) |
| Tambah bahan | [Sebelum](qa-screenshot/p181-b/resep-bahan-sebelum-1280.png) · [Sesudah](qa-screenshot/p181-b/resep-bahan-sesudah-1280.png) | [Sebelum](qa-screenshot/p181-b/resep-bahan-sebelum-360.png) · [Sesudah](qa-screenshot/p181-b/resep-bahan-sesudah-360.png) |
| Pilih master resep | [Sebelum](qa-screenshot/p181-b/resep-master-sebelum-1280.png) · [Sesudah](qa-screenshot/p181-b/resep-master-sesudah-1280.png) | [Sebelum](qa-screenshot/p181-b/resep-master-sebelum-360.png) · [Sesudah](qa-screenshot/p181-b/resep-master-sesudah-360.png) |

## Belum diuji

Data Staging, iPhone fisik, dan login Google sungguhan. Data kategori hanya tersedia di pemilih Produk Paket.
