# QA P9n — Pagination seragam

Supabase lokal `ssn-ck-jalur-2`. Supplier menjadi acuan pada Chromium 360 dan 1280.

| Kriteria | Bukti |
| --- | --- |
| Pagination di dasar kartu | Lulus di 14 menu pada kedua lebar. Tes membuka daftar awal, lalu memasukkan pencarian tanpa hasil. Jarak dari dasar pagination ke dasar isi kartu berbeda paling banyak 2 px dari Supplier. |
| Pagination satu baris | Lulus di dua lebar. Kontrol pagination tidak turun baris atau menambah lebar area pagination. |
| Tepi kiri judul, cari, dan tabel sejajar | Lulus di dua lebar. Judul, isian cari, dan tabel di tiap kartu mulai dari tepi kiri yang sama dengan toleransi 2 px. Posisi vertikal bilah cari dan tabel mengikuti tinggi kepala serta jumlah filter setiap menu. |
| Pembeli mengikuti kepala Supplier | Lulus secara visual. Subjudul Pembeli, bilah cari, tabel, dan pagination diperiksa bersebelahan dengan Supplier, Penjualan, dan Harga Produk. |

Tangkapan tema terang dengan hasil pencarian kosong, urut kiri ke kanan Supplier, Pembeli, Penjualan, Harga Produk. [360 px](qa-screenshot/p9n/banding-daftar-360.png) · [1280 px](qa-screenshot/p9n/banding-daftar-1280.png)

Menu yang diambil dari sidebar: Bahan Baku, Supplier, Pembeli, Daftar Stok, Stok Opname, Stok Terbuang, Purchase Order, Faktur Pembelian, Acuan Produksi, Acuan Packing, Rencana Produksi, Log Produksi, Harga Produk, dan Penjualan. Beranda dikecualikan karena tidak punya tabel daftar.

Typecheck, lint, tes unit, dan build lulus. Lint melaporkan satu peringatan lama untuk impor tes yang tidak dipakai di P8g3. Tes keseragaman lulus 2/2 proyek. Regresi P8e3 pagination, P8f, P8g3, P8h1, P8h4, dan P9i lulus 66/66, masing-masing 33 di tiap lebar.

WebKit, tema gelap, HP fisik, dan Staging belum diuji.
