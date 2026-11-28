# P8c · Hasil uji prototipe

## Pemeriksaan lokal

| Kriteria | Bukti |
| --- | --- |
| Typecheck, lint, tes unit, build | Lulus dengan build ekspor statis. |
| Daftar Log | Dari menu samping Inventory. Rentang tanggal, pencarian nomor/catatan, paging, Void yang tersembunyi secara bawaan, dan detail baca-saja diperiksa. QC gagal sebagian tampil dengan jumlah. |
| Penjualan | Dari menu samping Inventory. Pilih outlet dan produk, cek harga awal, simpan draf, ubah harga, final, cetak, dan Void dengan alasan. Jumlah 300 pcs ditolak karena penjualan contoh besok menyisakan 280 pcs. Penjualan 280 pcs bisa difinalkan. Area nota cetak berlogo, menampilkan total, dan ekspor cetak berukuran A4. |
| Akses angka biaya | Sesi Inventory tidak melihat HPP, harga bahan, atau margin dalam layar prototipe. Harga jual tetap ditampilkan pada Penjualan. Peran mengikuti pengaman akses CK yang sudah dipakai. |
| Tampilan dan aksesibilitas | Playwright Chromium 360 dan 1280 menjalankan pemeriksaan axe dan lebar halaman. Tema terang dan gelap diperiksa pada layar prototipe. Profil diperiksa di HP, laptop terbuka, dan laptop ciut. |
| Antrean minor | Subjudul Stok hanya “Pergerakan barang” dan tombol “Buka faktur” tidak muncul. Profil memiliki satu aksi Keluar dan, ketika di atas tombol, lebarnya sama dengan tombol. |

## Tangkapan terang untuk Owner

| Layar | Bukti | Apa yang perlu Owner nilai |
| --- | --- | --- |
| Daftar Log | [HP](qa-screenshot/p8c/daftar-log-360.png) · [Laptop](qa-screenshot/p8c/daftar-log-1280.png) | Apakah nama produk yang tetap terlihat, filter, dan ikon mata membantu mencari log? |
| Detail Log | [HP](qa-screenshot/p8c/detail-log-360.png) · [Laptop](qa-screenshot/p8c/detail-log-1280.png) | Apakah hasil, QC, dan riwayat packing mudah dibaca? |
| Daftar Penjualan | [HP](qa-screenshot/p8c/daftar-penjualan-360.png) · [Laptop](qa-screenshot/p8c/daftar-penjualan-1280.png) | Apakah outlet, nomor dan status mudah ditemukan? |
| Form Penjualan | [HP](qa-screenshot/p8c/form-penjualan-360.png) · [Laptop](qa-screenshot/p8c/form-penjualan-1280.png) | Apakah pemilihan barang serta letak jumlah dan harga per baris mudah dipakai? |
| Detail Penjualan | [HP](qa-screenshot/p8c/detail-penjualan-360.png) · [Laptop](qa-screenshot/p8c/detail-penjualan-1280.png) | Apakah tombol Cetak, Void, dan ringkasan total berada di tempat yang pas? |
| Daftar Stok | [HP](qa-screenshot/p8c/daftar-stok-360.png) · [Laptop](qa-screenshot/p8c/daftar-stok-1280.png) | Apakah subjudul yang lebih singkat terasa cukup? |
| Menu profil | [HP](qa-screenshot/p8c/menu-profil-360.png) · [Laptop](qa-screenshot/p8c/menu-profil-1280.png) · [Laptop ciut](qa-screenshot/p8c/menu-profil-tertutup-1280.png) | Apakah profil sesuai mockup dan aksi Keluar mudah ditemukan saat sidebar ciut? |

## Belum diuji

Cetak fisik, HP asli, login Google nyata, dan integrasi transaksi dengan database. Tautan Lanjutkan dari Draf Daftar Log menuju menu Log Produksi. Draf per dokumen belum berbagi keadaan dengan prototipe P8b, sebagaimana dicatat di DEV P8c. CI cabang dan penilaian Owner dilakukan setelah push.
