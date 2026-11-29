# P8e3 · Uji angka dan grafik Pembelian

## Beranda CK

Pemuatan pertama di Staging dicoba lewat Chromium dengan cache kosong. Sesi diarahkan ke **Masuk ke SSN Platform**, sehingga waktu grafik Staging memerlukan sesi yang sudah diizinkan. Pengukuran berikut menggunakan build lokal jalur 3 dan autentikasi uji Inventory.

Setiap kolom menunjukkan median tiga navigasi Chromium 360 dari konteks baru, cache browser dimatikan, CPU diperlambat 4×, dan jaringan disimulasikan pada unduh 9 Mbps, unggah 1,5 Mbps, latensi 20 ms. Waktu dihitung sejak mulai navigasi hingga kartu atau jalur grafik terpasang di halaman.

| Peristiwa | Sebelum | Sesudah |
| --- | ---: | ---: |
| Kartu awal | 623 ms | 648 ms |
| Grafik Pembelian | 2.622 ms | 1.030 ms |
| Jeda grafik setelah kartu pada setiap percobaan | 1.999 ms | 385 ms |

Grafik muncul sekitar 1,59 detik lebih awal secara lokal. Saat permintaan modul grafik sengaja ditahan, kartu Pembelian dan Faktur terakhir sudah terlihat. Selisih tinggi kerangka dan kartu selesai paling banyak 1 px di kedua lebar.

## QA lain

- Typecheck, lint, tes unit proyek, build, dan tiga unit test pemformat angka lulus.
- Chromium 360 dan 1280 memeriksa hapus dan sisip digit di tengah, posisi kursor, dan koma pada Bahan Baku, PO, Faktur, Opname, Terbuang, Penjualan ke Outlet, serta Contoh Komponen CK. Kedua ukuran juga memeriksa waktu tampil kerangka, tinggi kartu, dan lebar dokumen yang sama dengan lebar viewport.
- Pemanggil angka untuk PM setelah penggabungan C#1/C#2 ada di `acuan-produksi/form.tsx` (dipakai `acuan-packing/page.tsx`), `rencana-produksi/tampilan.tsx` (dipakai `log-produksi/form-log.tsx`), serta pemformat `log-produksi/sesi.ts`.
- Tes pagination lulus pada Bahan Baku, Supplier, PO, Faktur, Daftar Stok, Opname, Terbuang, Acuan Produksi, Acuan Packing, Rencana, Log, Penjualan, dan Contoh Komponen CK. Pada 360 px tinggi bilah dan setiap tombol sama dengan toleransi 1 px, dan halaman tidak bergeser mendatar. Pada 1280 px bilah berada di bawah baris terakhir tabel. Semua daftar tetap mulai dengan 25 baris per halaman.
- Kedua spec P8e3 lulus 21/21 di Chromium 360, Chromium 1280, dan WebKit 360. Regresi Data Utama, Pembelian, Stok, dan Penjualan lulus 15/15 di Chromium 360.
- Pengukuran grafik dengan sesi masuk Staging, CI cabang, dan HP fisik belum diverifikasi.

## Tangkapan terang

| Layar | 360 | 1280 |
| --- | --- | --- |
| Beranda saat memuat | [360](qa-screenshot/p8e3/beranda-memuat-360.png) | [1280](qa-screenshot/p8e3/beranda-memuat-1280.png) |
| Beranda setelah grafik tampil | [360](qa-screenshot/p8e3/beranda-360.png) | [1280](qa-screenshot/p8e3/beranda-1280.png) |
| Isian angka | [360](qa-screenshot/p8e3/isian-angka-360.png) | [1280](qa-screenshot/p8e3/isian-angka-1280.png) |
| Pagination Opname | [360](qa-screenshot/p8e3/pagination-stok-opname-360.png) | [1280](qa-screenshot/p8e3/pagination-stok-opname-1280.png) |
| Pagination Acuan Produksi | [360](qa-screenshot/p8e3/pagination-acuan-produksi-360.png) | [1280](qa-screenshot/p8e3/pagination-acuan-produksi-1280.png) |
| Pagination Log Produksi | [360](qa-screenshot/p8e3/pagination-log-produksi-360.png) | [1280](qa-screenshot/p8e3/pagination-log-produksi-1280.png) |

Pasangan tangkapan untuk setiap menu dan form ada di [folder tangkapan P8e3](qa-screenshot/p8e3/).

## P8e3b · Posisi kursor saat edit angka

- Versi awal meletakkan kursor di `onChange`, sebelum React menyelesaikan penulisan nilai input. Versi baru memulihkannya setelah nilai terpasang, sebelum layar digambar. Penghapusan titik tetap memindahkan kursor meski angka hasil format sama.
- Tes menunggu daftar siap dan dialog Atur Barang selesai menutup sebelum mulai mengetik. Setelah Backspace pada titik, tes mengecek posisi kursor langsung dan bahwa digit berikutnya masuk di tengah angka. Cek kursor tetap tanpa polling.
- Gejala kursor ke posisi 0 dari CI belum terulang di Mac lokal. Ulangan versi awal untuk PO dan Faktur lulus 8/8. Rangkaian awal pada katalog lokal dengan 3.771 bahan tertahan membaca halaman satuan dan saldo sebelum formulir terbuka. Tes isian kini memakai satu bahan aktif beserta satuan dan saldonya dari Supabase. Batas waktu tes tetap.
- Typecheck, lint, unit, dan build lulus. Kelima putaran `p8e3-isian-beranda` lulus 24/24, total 120/120 di Chromium 360, Chromium 1280, dan WebKit 360. Setiap putaran memakai `SSN_JALUR=1`, `--workers=3 --retries=0`, dan empat proses beban CPU.
