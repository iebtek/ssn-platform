# QA P8a · Revisi prototipe fase 2

| Pemeriksaan | Hasil |
| --- | --- |
| Pemeriksaan kode | Typecheck, lint, tes unit, dan build lokal lulus. Tes unit repo mencatat 88 lulus dan 2 dilewati. |
| Playwright | `tests/p8a-acuan.spec.ts` lulus 3/3 di Chromium 360 dan 3/3 di Chromium 1280, tanpa retry. |
| Rumus dan batas sumber | Contoh Minyak Bawang Rp198.000/batch, Rp4.400/100 g, dan Rp9.600/Rp14.500/Rp12.000 per kemasan. Tes murni memeriksa resep berputar dan batas tiga tingkat. |
| Alur Owner | Menambah Packing, melihat pilihan Packing baru di Acuan Produksi, menyimpan dan membuka draf, mengecek syarat alasan serta harga, mengaktifkan resep, melihat versi yang diganti, mencetak kartu, dan menolak nama produk kembar. |
| Alur Inventory | Melihat modal dan menyimpan draf. Aksi Aktifkan, Acuan Baru, serta tambah atau ubah Packing tidak tersedia. |
| Tata letak dan aksesibilitas | Posisi ringkasan dan angka bilah diukur pada kedua form. Tes juga mengubah 1280 dari sidebar tertutup ke terbuka pada viewport yang sama dan menurunkan viewport ke 820. Axe serta lebar halaman diperiksa dalam tema terang dan gelap. |
| Cetak | Media cetak menampilkan kartu resep saja. Angka takaran untuk 1–3 batch, bahan kemasan, tanda susut, dan catatan tampil tanpa harga. |
| Catatan dan riwayat harga | Catatan Draf tetap ada saat dibuka kembali, ikut tampil setelah aktivasi dan pada media cetak. Versi Diganti tetap menampilkan catatannya sendiri. Tes murni mengganti harga bahan dan jumlah bahan packing untuk membuktikan perbedaan harga beku dan harga terkini. |
| Tombol dan tautan | Bilah aksi produksi dan tombol Cetak tanpa ikon. Hapus memakai gaya teks merah fase 1. Tautan kembali menyebut Acuan Produksi atau Acuan Packing. |

## Tangkapan terang

| Layar | Bukti | Yang perlu Owner nilai |
| --- | --- | --- |
| Daftar Packing | [360](qa-screenshot/p8a/360-packing-daftar.png) · [1280](qa-screenshot/p8a/1280-packing-daftar.png) | Nama, satuan, jumlah bahan, dan modal di daftar. |
| Form Packing | [360](qa-screenshot/p8a/360-packing-form.png) · [1280](qa-screenshot/p8a/1280-packing-form.png) | Komposisi satu kemasan dan posisi modal packing. |
| Daftar Produksi | [360](qa-screenshot/p8a/360-daftar.png) · [1280](qa-screenshot/p8a/1280-daftar.png) | Penanda Sub Produk dan versi Aktif/Draf. |
| Detail Produksi | [360](qa-screenshot/p8a/360-detail.png) · [1280](qa-screenshot/p8a/1280-detail.png) | Resep aktif dan ringkasan modal baca saja. |
| Draf Produksi | [360](qa-screenshot/p8a/360-draf.png) · [1280](qa-screenshot/p8a/1280-draf.png) | Susunan dua kolom, biaya tambahan, dan urutan aksi pada bilah bawah. |
| Atur Bahan | [360](qa-screenshot/p8a/360-atur-bahan.png) · [1280](qa-screenshot/p8a/1280-atur-bahan.png) | Memilih sumber dari bahan dan produk. |
| Atur Kemasan | [360](qa-screenshot/p8a/360-atur-kemasan.png) · [1280](qa-screenshot/p8a/1280-atur-kemasan.png) | Memilih dari daftar Acuan Packing. |
| Aktivasi | [360](qa-screenshot/p8a/360-aktivasi.png) · [1280](qa-screenshot/p8a/1280-aktivasi.png) | Dialog alasan sebelum resep menjadi aktif. |
| Riwayat | [360](qa-screenshot/p8a/360-riwayat.png) · [1280](qa-screenshot/p8a/1280-riwayat.png) | Masa berlaku dan status setelah pergantian versi. |
| Catatan | [360](qa-screenshot/p8a/360-catatan.png) · [1280](qa-screenshot/p8a/1280-catatan.png) | Kartu paling bawah dengan isian yang mengikuti versi resep. |
| Kartu resep | [360](qa-screenshot/p8a/360-cetak.png) · [1280](qa-screenshot/p8a/1280-cetak.png) | Keterbacaan takaran, komposisi kemasan, dan ruang tanda tangan. |
| Acuan Baru | [360](qa-screenshot/p8a/360-acuan-baru.png) · [1280](qa-screenshot/p8a/1280-acuan-baru.png) | Nama, satuan, dan hasil standar untuk Draf versi 1. |

Acuan Packing lewat menu diverifikasi dari build salinan lokal yang memuat perubahan menu dan U29 milik C#3. Staging, iPhone fisik, cetak dengan printer fisik, login Google sungguhan, dan catatan dari impor asli belum diuji.
