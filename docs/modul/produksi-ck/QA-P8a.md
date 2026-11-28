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
| Tinjauan Owner P8r A | Daftar punya Jenis dan Draf satu baris. Kartu memakai gaya fase 1. Pesan simpan tampil di bawah kepala halaman. Tes membuka Acuan Baru tanpa popup, memeriksa duplikat, menyimpan satuan bebas, kategori baru dan takaran nol, lalu membuka lagi draf tersimpan setelah pindah menu. Pemilih bahan dua layar menguji cari dan centang semua hasil. Detail Packing punya Ubah untuk Owner. Nama stok panjang diukur agar terbaca tanpa elipsis. |
| Tinjauan Owner P8r B | Tes mengukur jarak minimal 18 px antara teks Hasil standar dan Draf di judul dan baris contoh. Acuan Baru menampilkan Simpan Draf dan Aktifkan. Tes mengaktifkan langsung versi 1 dan memeriksa alasan bawaan, perubahan alasan, serta hasilnya di riwayat. |
| U33 | Tes memeriksa kartu selebar 300 px di 1280 dan di atas form di layar sempit. Tiap angka berada di dalam kotak, termasuk nominal sangat panjang di Packing. Jarak kolom 12 px dan tinggi tiap label 1280 satu baris. |
| Atur Kategori | Tes membuka pilihan terakhir, menambah kategori, mengubah nama yang sedang dipakai dan memeriksa nama baru di dua resep, menolak hapus kategori yang dipakai, membatalkan hapus, lalu menghapus kategori yang belum dipakai setelah konfirmasi. |

## Tangkapan terang

| Layar | Bukti | Yang perlu Owner nilai |
| --- | --- | --- |
| Daftar Packing | [360](qa-screenshot/p8a/360-packing-daftar.png) · [1280](qa-screenshot/p8a/1280-packing-daftar.png) | Nama, satuan, jumlah bahan, dan modal di daftar. |
| Form Packing | [360](qa-screenshot/p8a/360-packing-form.png) · [1280](qa-screenshot/p8a/1280-packing-form.png) | Komposisi satu kemasan dan posisi modal packing. |
| Detail dan pemilih bahan Packing | [Detail 360](qa-screenshot/p8a/360-packing-detail.png) · [Detail 1280](qa-screenshot/p8a/1280-packing-detail.png) · [Pemilih 360](qa-screenshot/p8a/360-packing-atur.png) · [Pemilih 1280](qa-screenshot/p8a/1280-packing-atur.png) | Tombol Ubah di detail dan tabel yang bisa dicari serta dicentang sekaligus. |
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
| Aktivasi pertama | [360](qa-screenshot/p8a/360-aktivasi-pertama.png) · [1280](qa-screenshot/p8a/1280-aktivasi-pertama.png) | Aktivasi dari Acuan Baru dan alasan bawaan yang bisa diubah. |
| Pilihan kategori | [360](qa-screenshot/p8a/360-pilihan-kategori.png) · [1280](qa-screenshot/p8a/1280-pilihan-kategori.png) | Atur kategori di paling bawah daftar. |
| Atur Kategori | [360](qa-screenshot/p8a/360-atur-kategori.png) · [1280](qa-screenshot/p8a/1280-atur-kategori.png) | Isian tambah, tabel kategori, dan jumlah produk pemakai. |
| Ubah kategori | [360](qa-screenshot/p8a/360-ubah-kategori.png) · [1280](qa-screenshot/p8a/1280-ubah-kategori.png) | Isian nama dan Simpan pada baris yang sedang diubah. |
| Kategori dipakai | [360](qa-screenshot/p8a/360-kategori-dipakai.png) · [1280](qa-screenshot/p8a/1280-kategori-dipakai.png) | Ikon hapus pudar dan keterangan jumlah pemakai. |
| Konfirmasi hapus | [360](qa-screenshot/p8a/360-hapus-kategori.png) · [1280](qa-screenshot/p8a/1280-hapus-kategori.png) | Batal atau hapus kategori yang belum dipakai. |
| Simpan Draf | [360](qa-screenshot/p8a/360-simpan-draf.png) · [1280](qa-screenshot/p8a/1280-simpan-draf.png) | Pesan berhasil di bawah kepala halaman dan detail tersimpan baca saja. |
| Nama di Daftar Stok | [360](qa-screenshot/p8a/360-kemasan-jual.png) · [1280](qa-screenshot/p8a/1280-kemasan-jual.png) | Nama acuan packing dan produk stok terbaca utuh. |

Acuan Packing lewat menu diverifikasi dari build cabang setelah menyusul perubahan menu dan U29 di main. Axe lulus pada form dan dialog kategori. Saat daftar Select terbuka, audit penuh menandai penjaga fokus dan portal bawaan Base UI. Daftar tersebut diuji dengan keyboard sampai dialog terbuka. Perbandingan langsung dengan implementasi C#3, Staging, iPhone fisik, cetak fisik, login Google sungguhan, dan catatan dari impor asli belum diuji.

## Pengulangan lokal WebKit setelah P7k dan P8b

- Pada kode tes awal, WebKit macOS menandai penjaga fokus internal Base UI untuk VoiceOver sebelum sampai ke dialog Ubah kategori. Tes sekarang mengecualikan hanya elemen internal tersebut. Pemeriksaan kontras tetap aktif di tema terang dan gelap. Sebelum audit, tes menunggu transisi dan animasi terbatas selesai serta dua bingkai stabil. Pembukaan daftar kategori dengan keyboard menunggu fokus masuk ke pilihan sebelum menekan End.
- Setelah perubahan, skenario Owner P8a lulus 3/3 di WebKit 360. Kontras rendah dari CI tidak muncul pada tampilan stabil sehingga warna aplikasi tidak diubah. Pemicu persis kegagalan CI belum terkonfirmasi.
- Alur stok lulus 0/3 di WebKit 360 setelah Storage lokal diaktifkan. Pada ketiganya, detail Opname masih menampilkan “Memuat dokumen…” ketika cek baris habis waktu. Percobaan diagnostik terpisah juga masih memuat setelah 15 detik. Timeout `browserContext.close` dari CI tidak terulang. Jalur uji lokal berisi 3.688 bahan saat diperiksa. Tes stok dan batas waktunya tetap.
- Typecheck, lint, unit, dan build lulus. Seluruh spec P8a lulus 3/3 di Chromium 360 dan 3/3 di Chromium 1280. CI GitHub tidak dijalankan.
