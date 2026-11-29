# QA P8g3 — Kelompok varian dan Kirim ke WA

| Kriteria | Bukti |
| --- | --- |
| Harga Produk | Judul kelompok abu menampilkan jenis, kategori, dan jumlah varian di laptop. Nama pendek dan margin persentase tampil di HP. Bahan Baku berada di kelompok terakhir. |
| Pencarian dan pagination | Pencarian “minyak bawang” memuat ketiga varian, “refill” hanya memuat varian yang cocok beserta judul kelompoknya. Tes pemotongan kelompok memeriksa “(lanjutan)” di batas halaman. Pagination satu baris, tanpa gulir samping halaman pada 360 px. |
| Atur Barang | Kelompok tanpa kotak centang, varian bisa dipilih, pilihan bertahan saat pencarian berubah. Form dan Nota menampilkan nama barang lengkap. Label **Terapkan** mengikuti keputusan PM. |
| Tindakan Kirim ke WA | Setelah Cetak, tersedia di detail PO dan Nota yang bisa dicetak. PO draf dan Penjualan baru tidak menampilkan tindakan. Dialog mengisi penerima dan pesan bawaan. |
| Berbagi dan unduh | Berbagi sistem menerima satu berkas PDF dan pesan yang sudah diubah. Jalur cadangan mengunduh berkas dan membuka `wa.me` dengan nomor berawalan 62 dan pesan sebagai parameter. Kedua berkas dibuka ulang untuk memeriksa ukuran A4 tegak dan jumlah halaman pada data uji. |
| Visual PDF | Kop, posisi tabel, total, dan tanda tangan Nota dibandingkan pada PDF A4. [PO dari Cetak](qa-screenshot/p8g3/pdf-po-cetak.png) · [PO dari WA](qa-screenshot/p8g3/pdf-po.png) · [Nota dari Cetak](qa-screenshot/p8g3/pdf-nota-cetak.png) · [Nota dari WA](qa-screenshot/p8g3/pdf-nota.png). |
| Muatan awal | Pustaka PDF hanya berada pada potongan dinamis. Ukuran total skrip awal dan potongan PDF dicatat di [DEV](DEV-P8g3.md). |
| Pemeriksaan lokal | `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan build lokal lulus. `test:e2e:cepat` lulus 18 tes P8g3, P8c, P8f, dan P8e3. Chromium 1280 dan WebKit 360 lulus 20 tes tambahan. |

## Tangkapan

| Layar | HP | Laptop |
| --- | --- | --- |
| Harga Produk | [360 px](qa-screenshot/p8g3/harga-kelompok-360.png) | [1280 px](qa-screenshot/p8g3/harga-kelompok-1280.png) |
| Atur Barang | [360 px](qa-screenshot/p8g3/atur-barang-360.png) | [1280 px](qa-screenshot/p8g3/atur-barang-1280.png) |
| Menu Tindakan | [360 px](qa-screenshot/p8g3/menu-nota-360.png) | [1280 px](qa-screenshot/p8g3/menu-nota-1280.png) |
| Kirim Nota | [360 px](qa-screenshot/p8g3/wa-nota-360.png) | [1280 px](qa-screenshot/p8g3/wa-nota-1280.png) |
| Kirim PO | [360 px](qa-screenshot/p8g3/wa-po-360.png) | [1280 px](qa-screenshot/p8g3/wa-po-1280.png) |

Menu bagikan perangkat dan `wa.me` disadap di tes. Aplikasi WhatsApp, pencetak fisik, dan Staging belum diuji.
