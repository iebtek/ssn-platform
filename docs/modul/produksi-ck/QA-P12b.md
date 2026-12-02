# QA P12b · Cetak dan Rupiah

| Kriteria | Bukti |
| --- | --- |
| Warna cetak tetap pada tema gelap | P12b, P10h, P4, dan P8b mengukur latar kertas putih, kepala tabel `#F2F2F2`, teks `#111111`, serta garis kop 2 px pada Nota, Acuan Produksi, Acuan Packing, PO, Faktur, Rencana, Log, dan Opname. |
| Nota dari daftar dan detail | P12b membandingkan struktur cetak dokumen yang sama saat kedua aksi menjalankan perintah cetak. Waktu cetak dikeluarkan dari perbandingan. |
| PDF berbagi WhatsApp | Regresi P8b dan P8g3 memeriksa PDF A4, jumlah halaman, nama berkas, dan alur unduh/bagikan. P10h memeriksa jarak angka dan lebar A4 dengan toleransi posisi di bawah satu piksel CSS untuk pembulatan WebKit. |
| Rupiah | P12b memeriksa pembulatan nominal dan modal per satuan dasar, termasuk angka negatif dan nol di belakang. |
| Pesan Atur Produk | P12b memeriksa keadaan katalog kosong dan pencarian tanpa hasil. Teks muat pada lebar 360 px dan tautan membuka Acuan Produksi. |

Tangkapan Atur Produk terang tersedia untuk [360 px](qa-screenshot/p12b/atur-produk-360.png) dan [1280 px](qa-screenshot/p12b/atur-produk-1280.png).

Pratinjau cetak diperiksa lewat media cetak Chromium dan WebKit. Printer fisik, hasil cetak asli Safari di iPhone, dan pengiriman ke WhatsApp sungguhan belum diuji.

- Regresi cetak dan Rupiah lulus 45/45 pada Chromium 360, Chromium 1280, dan WebKit 360.
- Regresi terarah tambahan isian harga, Beranda, dan Faktur lulus 18/18. Dua kasus khusus HP dilewati oleh konfigurasi pada 1280.
- Typecheck, lint, unit, dan build produksi lulus.
