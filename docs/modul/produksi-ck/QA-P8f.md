# QA P8f — Penjualan dan Harga Produk

| Kriteria | Hasil dan bukti |
| --- | --- |
| Grup Penjualan dan breadcrumb | Lolos. Dropdown berisi Harga Produk dan Penjualan. Form mengikuti mockup layar 4 dan 8. Nomor Penjualan tampil utuh pada 360 px. Form Pembeli baru berakhir dengan “Data baru”. Nama menu di jejak dapat diklik untuk kembali ke daftar. |
| Harga Jual tersimpan dan dipakai di dokumen baru | Lolos. Harga contoh Rp18.000 diubah menjadi Rp19.000, disimpan, lalu muncul di Penjualan baru. Pemilih memuat varian kemasan dan barang dagang. Adonan Wonton dan Wonton per pcs tidak bisa dipilih. |
| Harga wajib saat Final dan konfirmasi stok kurang | Lolos. Baris tanpa harga menampilkan pesan. Konfirmasi menunjukkan 10 tersedia, 15 dijual, dan sisa −5. Setelah Tetap Final, stok menjadi −5. Void mengembalikannya ke 10. |
| Daftar pada 360 px dan 1280 px | Lolos. Harga Produk, Penjualan dan Pembeli selebar viewport dan tinggi pagination sama dengan tinggi tombolnya (maksimal selisih 1 px). Tabel konfirmasi stok juga muat pada 360 px. |
| Nota dan kop cetak | Lolos. PDF Chromium satu halaman A4 dengan logo, harga dan tanda tangan Diserahkan · Diterima. PO menggunakan kop yang sama. |
| Pembeli | Lolos. Inventory bisa membuat Pembeli dan membacanya setelah muat ulang, bisa mencari berdasarkan telepon, dan tidak mendapat tombol Hapus. Tes SQL memeriksa baca/simpan/hapus per peran dan validasi data. |
| Pemeriksaan kode dan database | Lolos. `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, dan seluruh suite SQL jalur 3 (401 pemeriksaan, 13 berkas). |
| Playwright lokal | Lolos. Spec P8f dan regresi P8c dijalankan bersama di Chromium 360, Chromium 1280, dan WebKit 360 (18 tes). Setelah penyesuaian lebar Harga Jual, tes alur harga diulang dan lulus di ketiga proyek. |
| Tinjauan PM · jejak form | Lolos. Kedua tes P8f diulang di Chromium 360, Chromium 1280, dan WebKit 360 (6 tes). |
| Tinjauan PM · suite lengkap | `SSN_JALUR=3 pnpm test:e2e:cepat` dengan Storage lokal aktif. 102 lulus, 0 gagal, 3 dilewati sesuai kondisi tes untuk alamat aplikasi lama, Chromium 1280, dan DSN palsu. Matriks akses memeriksa menu baru dan alur PO memeriksa nama logo Snara Food. |

## Tangkapan layar

| Layar mockup | Implementasi |
| --- | --- |
| 1–2 · Harga Produk | [1280 px](qa-screenshot/p8f/1-1280.png) · [360 px](qa-screenshot/p8f/2-360.png) |
| 3 · Daftar Penjualan | [1280 px](qa-screenshot/p8f/3-1280.png) · [360 px](qa-screenshot/p8f/3-360.png) |
| 4 · Form Penjualan | [1280 px](qa-screenshot/p8f/4-1280.png) · [360 px](qa-screenshot/p8f/4-360.png) |
| 5 · Stok kurang | [1280 px](qa-screenshot/p8f/5-1280.png) · [360 px](qa-screenshot/p8f/5-360.png) |
| 6 · Nota A4 | [Dari laptop](qa-screenshot/p8f/6-1280.png) · [Dari HP](qa-screenshot/p8f/6-360.png) |
| 7 · Daftar Pembeli | [1280 px](qa-screenshot/p8f/7-1280.png) · [360 px](qa-screenshot/p8f/7-360.png) |
| 8 · Form Pembeli | [1280 px](qa-screenshot/p8f/8-1280.png) · [360 px](qa-screenshot/p8f/8-360.png) |

## Batas verifikasi

- Delapan layar dibandingkan dengan mockup di Chromium.
- Hubungan Penjualan dengan tabel Pembeli dan pencegahan hapus Pembeli yang sudah dipakai baru dapat diuji saat Penjualan tersimpan di database.
- Staging, perangkat HP asli, dan printer fisik belum diuji.
