# QA P45 — Konsistensi tabel aplikasi

## Uji lokal

Supabase direset di jalur C#2. Data uji fiktif. Pengujian browser memakai Chromium 360, Chromium 1280, dan WebKit 360 dengan dua worker dan tanpa retry.

**Hasil akhir 87/87 lulus** di tiga profil. Pada putaran awal, 78 kasus lulus. Sembilan kasus CheckPoint, Atur Rute, dan grafik gagal karena locator masih mencari radio lama atau mengukur sel saat menu modal menyembunyikan tabel dari pohon aksesibilitas. Kesembilan kasus lulus setelah locator diselaraskan. Typecheck, lint, unit, dan build lulus. Lint melaporkan dua peringatan lama di referensi mockup HRD.

| Pemeriksaan | Bukti |
| --- | --- |
| Satu pola aksi per tabel, aksi sesuai status dan peran | P9t, P10a, P5, P36, P37, P38. Baris Void tetap bisa dibuka. Aksi dokumen dan aksi massal tetap mengikuti alurnya. |
| Satu tabel aktif, bilah di atas tab, serta pilihan Kolom sesuai tab | P38 memeriksa Hari rute, Pengecualian rute, urutan bilah, isi Kolom dan penyimpanan pengecualian. |
| Rentang grafik memakai tab garis bawah | P9d memeriksa 7 hari, 30 hari, dan 3 bulan, seri grafik, pemotongan nol, serta kontras tema terang dan gelap. |
| Toggle on/off dan nilai tersimpan | P15b mengirim pengumuman wajib, P9z menyimpan tanda bahan dijual, P8a memeriksa Menyusut dari keadaan aktif ke nonaktif dan kembali aktif. |
| Daftar tetap berbentuk tabel di HP | P9t mengukur gulir mendatar. P37 memeriksa pagination tidak muncul untuk contoh satu baris. P36 dan P38 memeriksa centang massal dan pesan hasil. |

## Tangkapan

| Layar | HP 360 | Laptop 1280 |
| --- | --- | --- |
| Purchase Order | [HP](qa-screenshot/p45/purchase-order-360.png) | [Laptop](qa-screenshot/p45/purchase-order-1280.png) |
| Faktur Pembelian | [HP](qa-screenshot/p45/faktur-pembelian-360.png) | [Laptop](qa-screenshot/p45/faktur-pembelian-1280.png) |
| Penjualan ke Outlet | [HP](qa-screenshot/p45/penjualan-ke-outlet-360.png) | [Laptop](qa-screenshot/p45/penjualan-ke-outlet-1280.png) |
| Stok Opname | [HP](qa-screenshot/p45/stok-opname-360.png) | [Laptop](qa-screenshot/p45/stok-opname-1280.png) |
| Stok Terbuang | [HP](qa-screenshot/p45/stok-terbuang-360.png) | [Laptop](qa-screenshot/p45/stok-terbuang-1280.png) |
| Maintenance | [HP](qa-screenshot/p45/maintenance-360.png) | [Laptop](qa-screenshot/p45/maintenance-1280.png) |
| Verifikasi Pengajuan | [HP](qa-screenshot/p45/verifikasi-pengajuan-360.png) | [Laptop](qa-screenshot/p45/verifikasi-pengajuan-1280.png) |
| Laporan CheckPoint | [HP](qa-screenshot/p45/laporan-checkpoint-360.png) | [Laptop](qa-screenshot/p45/laporan-checkpoint-1280.png) |
| Hari rute | [HP](qa-screenshot/p45/atur-rute-hari-360.png) | [Laptop](qa-screenshot/p45/atur-rute-hari-1280.png) |
| Pengecualian rute | [HP](qa-screenshot/p45/atur-rute-pengecualian-360.png) | [Laptop](qa-screenshot/p45/atur-rute-pengecualian-1280.png) |
| Beranda CK | [HP](qa-screenshot/p45/beranda-grafik-360.png) | [Laptop](qa-screenshot/p45/beranda-grafik-1280.png) |
| Broadcast | [HP](qa-screenshot/p45/broadcast-360.png) | [Laptop](qa-screenshot/p45/broadcast-1280.png) |
| Bahan Baku | [HP](qa-screenshot/p45/bahan-baku-360.png) | [Laptop](qa-screenshot/p45/bahan-baku-1280.png) |
| Acuan Produksi | [HP](qa-screenshot/p45/acuan-produksi-menyusut-360.png) | [Laptop](qa-screenshot/p45/acuan-produksi-menyusut-1280.png) |

## Langkah uji Owner di Staging

1. Buka [pratinjau P45](https://codex-p45-stag.sngroup.workers.dev) di HP dan laptop. Pilih data uji fiktif yang memiliki baris dengan jumlah aksi berbeda. Pada Purchase Order, Faktur, Penjualan, Opname, Terbuang, Maintenance, Laporan CheckPoint, dan Verifikasi Pengajuan, buka ⋯ di baris dengan tiga aksi dan di baris dengan satu aksi. Pastikan aksi yang tidak berlaku tidak ada. Di PO Void, **Lihat detail**, **Cetak**, dan **Kirim ke WA** berada di satu menu bila tersedia.
2. Geser daftar ke samping di HP. Coba pilihan baris pada Maintenance dan CheckPoint. Pastikan aksi massal masih tersedia, tanggal CheckPoint terbaca sebagai teks, dan **Lihat** membuka detail dari kolom Aksi.
3. Di Head Office → Atur Rute, pindah dari **Hari rute** ke **Pengecualian rute**. Lihat bahwa satu tabel tampil, bilah ada di atas tab, tombol Tambah dan isi Kolom mengikuti tab aktif.
4. Di Beranda Central Kitchen, pindah di antara **7 hari**, **30 hari**, dan **3 bulan**. Pastikan garis bawah mengikuti pilihan dan grafik serta angka ikut berubah.
5. Buka form Broadcast, Bahan Baku, dan Acuan Produksi dengan data fiktif. Uji masing-masing toggle dan cek nilai setelah simpan/buka ulang pada data uji. Pastikan kotak centang untuk pilihan baris, hari, serta penerima tetap dipakai.

HP fisik, login Google Staging, dan CI cabang menunggu verifikasi.

## Uji ulang CI 48675400624

Sebelas tes terkait lulus tanpa retry di Chromium 360, Chromium 1280, dan WebKit 360. Tes keseragaman daftar lulus di kedua profil Chromium dan tetap khusus Chromium. Uji revisi Acuan lulus di ketiga profil, termasuk pemeriksaan posisi Menyusut di HP dan urutan fokus di Chromium. Typecheck, lint, unit, dan build lulus.

## Tinjauan kedua

- P5, P36, dan P38 lulus di Chromium 360, Chromium 1280, dan WebKit 360 dengan satu bentuk aksi yang diharapkan pada setiap kondisi. Percobaan awal P5 masih membaca daftar dari cache. Ketiga profil lulus setelah daftar terkendali dimuat ulang.
- P5 UI memeriksa `title` tombol ⋯, `aria-label` tautan menu, dan tujuan tautan di Stok Opname serta Stok Terbuang.
- Tes kecil P45 memeriksa bawaan ketika tab kedua dikunjungi dan pilihan tab pertama saat dibuka kembali. P38 tetap menguji perpindahan tab Atur Rute. P9z menjaga bawaan kolom pada daftar tanpa tab.
- Hasil akhir 18 kasus lulus di tiga profil tanpa retry. Typecheck, lint, unit, dan build juga lulus.
