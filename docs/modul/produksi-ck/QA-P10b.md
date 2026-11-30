# QA P10b · Barang pembelian dan filter Acuan Produksi

| Kriteria | Bukti |
| --- | --- |
| Purchase Order dan Faktur Pembelian mengikuti urutan kolom mockup | Spec P10b memeriksa urutan kepala tabel, jumlah baris barang, perataan kanan, dan pilihan sembunyi di menu Kolom. |
| Cari barang dan sorot hasil | Spec mencari nama dengan huruf besar dan spasi, memeriksa dokumen lain tersaring, nama cocok berpindah ke depan dan diberi `mark`, serta daftar lengkap tetap ada pada judul sel. |
| Database sebelum migrasi | Spec menyimulasikan `42703` untuk PO dan `PGRST204` untuk Faktur. Dokumen tetap terbaca dan kedua sel baru menampilkan “—”. |
| Acuan Produksi | Spec memeriksa Jenis, Status, Draf, gabungan filter, dan pemulihan daftar setelah pilihan dihapus. Kolom Acuan tetap mengikuti mockup. |
| Migrasi lokal | 433 cek SQL lulus di Supabase jalur 2, termasuk delapan cek baru untuk urutan, draf kosong, nomor supplier, dan batas akses. |
| Pemeriksaan kode dan build | Typecheck, lint, tes unit, dan build lulus. Lint mencatat satu peringatan lama di spec P8g3. |

Seluruh 80 hasil tes browser lulus di jalur 2, masing-masing 40 pada Chromium 360 dan 1280 px. Di tiap lebar, lima skenario P10b dan 35 regresi P4, P9t, P8a, P8h1, P9x, dan keseragaman daftar lulus.

Setelah menyalin `SelBarang` dari P10a, kelima skenario P10b lulus ulang pada kedua lebar. Dua skenario P4 UI dan satu skenario keseragaman daftar lulus ulang pada 360 px. Tes P10b memeriksa token sorotan `warning` di PO dan Faktur. Typecheck, lint, tes unit, dan build kembali lulus.

Setelah revisi tombol Void, P10b, P4, dan P9t Pembelian lulus 12/12 pada tiap lebar. Tes penjaga P10a yang disalin utuh berhenti di Stok Opname pada kedua lebar karena nomor Void masih berupa tautan di cabang P10b. Pemeriksaan penjaga yang difokuskan pada PO dan Faktur lulus pada kedua lebar, dengan minimal satu baris Void di setiap daftar. Typecheck, lint, tes unit, dan build lulus.

Setelah asersi nama barang dibatasi ke baris form Faktur, 34/34 tes P4 Pembelian, P10b, dan kedua spec P9t lulus di Chromium 360 dan 1280 px. Typecheck, lint, tes unit, dan build lulus.

Mockup HTML dibuka di Chromium pada tab Purchase Order dan Acuan Produksi (filter). Tangkapan aplikasi memakai Chromium tema terang. Pada 360 px, kolom Barang ditunjukkan setelah tabel digeser secara horizontal. Tes P10b memeriksa lebar halaman dan tes keseragaman membandingkan posisi daftar dengan Supplier.

| Layar | 360 px | 1280 px |
| --- | --- | --- |
| Purchase Order | [Gambar](qa-screenshot/p10b/purchase-order-360.png) | [Gambar](qa-screenshot/p10b/purchase-order-1280.png) |
| Faktur Pembelian | [Gambar](qa-screenshot/p10b/faktur-pembelian-360.png) | [Gambar](qa-screenshot/p10b/faktur-pembelian-1280.png) |
| Purchase Order Void | [Gambar](qa-screenshot/p10b/void-purchase-order-360.png) | [Gambar](qa-screenshot/p10b/void-purchase-order-1280.png) |
| Faktur Pembelian Void | [Gambar](qa-screenshot/p10b/void-faktur-pembelian-360.png) | [Gambar](qa-screenshot/p10b/void-faktur-pembelian-1280.png) |
| Acuan Produksi | [Gambar](qa-screenshot/p10b/acuan-produksi-360.png) | [Gambar](qa-screenshot/p10b/acuan-produksi-1280.png) |

WebKit, HP fisik, login Google, dan pratinjau cabang belum diuji.
