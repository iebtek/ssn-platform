# QA P9h · Kecepatan semua menu Central Kitchen

Pengukuran pada build `56792e3`, dengan peran Owner di Supabase lokal jalur 3. Chromium 360 × 800 px memakai CPU 4× lebih lambat, unduh 9 Mbps, unggah 1,5 Mbps, dan latensi 20 ms ditambah 150 ms per permintaan Supabase. Database direset dan jumlah fixture P6k diverifikasi sebelum mengukur. Isinya 120 bahan, 30 supplier, dan 50 dokumen per menu transaksi (satu Faktur final dan sisanya draf). Pembeli masih kosong saat rangkaian buka dan pindah, sesuai fixture P6k. Simpan Pembeli diukur sesudahnya melalui tiga entri fiktif. Tiga pengukuran simpan master dilanjutkan pada database uji yang sama setelah skenario Bahan Baku dilengkapi SKU wajib.

Angka adalah median tiga percobaan. Buka diukur dari navigasi konteks baru sampai tabel, keadaan kosong yang sah, atau isi data asli Beranda tampil. Pindah diukur dari klik tautan sidebar setelah grup dibuka. Untuk Beranda, titik berangkatnya Purchase Order. Menu lainnya berangkat dari Beranda. Pindah ulang memakai sesi yang sama. Simpan transaksi diukur dari klik konfirmasi final sampai pesan berhasil, dengan foto Terbuang telah dipilih. Simpan master diukur dari klik Simpan sampai pesan berhasil. JS menghitung berkas unik yang mulai diminta sampai isi tampil, termasuk unduhan yang masih berlangsung. API menghitung permintaan Supabase pada buka pertama, termasuk pemeriksaan akses.

## Hasil per menu

Dari 15 menu, **13 lulus target buka**, **15 lulus pindah ulang**, dan **4 dari 7 lulus simpan**. **0 dari 15 lulus pindah pertama** dan semua melewati target JS awal P6k. Tiga pindah pertama paling lambat adalah Purchase Order **1.606 ms**, Bahan Baku **1.273 ms**, dan Faktur Pembelian **1.188 ms**.

Target waktu adalah 2.000 ms untuk buka, 500 ms untuk pindah, dan 1.000 ms untuk simpan. Target pendamping dari P6k adalah ≤ 300 KiB JS gzip. Jumlah API dicatat tanpa batas lulus. Tanda — berarti tidak ada aksi simpan database pada menu itu.

| Menu | Sumber | Buka (ms) | Pindah pertama (ms) | Pindah ulang (ms) | Simpan (ms) | JS gzip (KiB) | API |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Beranda Central Kitchen | Campuran | 1.508 ✅ | 513 ❌ | 170 ✅ | — | 430,2 ❌ | 2 |
| Bahan Baku | Database | 1.678 ✅ | 1.273 ❌ | 192 ✅ | 339 ✅ | 382,7 ❌ | 6 |
| Supplier | Database | 1.569 ✅ | 666 ❌ | 193 ✅ | 332 ✅ | 383,0 ❌ | 2 |
| Pembeli | Database | 1.556 ✅ | 626 ❌ | 127 ✅ | 252 ✅ | 383,2 ❌ | 2 |
| Daftar Stok | Database | 1.709 ✅ | 880 ❌ | 225 ✅ | — | 393,8 ❌ | 7 |
| Stok Opname | Database | 1.781 ✅ | 931 ❌ | 327 ✅ | 421 ✅ | 396,6 ❌ | 7 |
| Stok Terbuang | Database | 1.961 ✅ | 971 ❌ | 321 ✅ | 1.144 ❌ | 396,6 ❌ | 7 |
| Purchase Order | Database | 2.418 ❌ | 1.606 ❌ | 386 ✅ | 1.071 ❌ | 399,1 ❌ | 7 |
| Faktur Pembelian | Database | 2.316 ❌ | 1.188 ❌ | 384 ✅ | 1.294 ❌ | 399,1 ❌ | 8 |
| Acuan Produksi | Data contoh | 1.548 ✅ | 720 ❌ | 231 ✅ | — | 373,9 ❌ | 1 |
| Acuan Packing | Data contoh | 1.412 ✅ | 597 ❌ | 217 ✅ | — | 370,9 ❌ | 1 |
| Rencana Produksi | Data contoh | 1.346 ✅ | 554 ❌ | 190 ✅ | — | 369,4 ❌ | 1 |
| Log Produksi | Data contoh | 1.506 ✅ | 668 ❌ | 289 ✅ | — | 372,6 ❌ | 1 |
| Harga Produk | Data contoh | 1.432 ✅ | 662 ❌ | 240 ✅ | — | 363,6 ❌ | 1 |
| Penjualan | Data contoh | 1.546 ✅ | 645 ❌ | 199 ✅ | — | 372,2 ❌ | 1 |

## Jejak yang terkait dengan hasil di atas target

Untuk membaca jejak, waktu di bawah dihitung relatif sejak tindakan yang diukur. Angka per rentang berasal dari sampel dengan waktu tindakan tengah. Jejak menunjukkan urutan dan tumpang-tindih, sehingga permintaan yang kebetulan berjalan bersamaan belum membuktikan ketergantungan.

**JS awal.** Dua chunk React/Next berukuran 70,0 dan 44,6 KiB gzip serta klien Supabase 58,9 KiB terlihat di semua kelompok menu. Beranda juga sudah meminta Recharts 121,1 KiB pada ketiga sampel. Pada banyak daftar, chunk bersama tabel CK 13,9 KiB dan modul form ikut diminta. Ukuran ini merupakan penjumlahan berkas yang diminta, termasuk yang belum selesai saat isi muncul. Pembaca XLSX tidak muncul sebagai chunk besar awal pada Bahan Baku.

**Usulan bersama untuk JS awal (sedang).** Pisahkan kode daftar dari form dan fitur tambahan di rute yang sama. Ukur lagi bagian shell dan tabel yang masih ikut ke semua menu setelah pemisahan.

| Menu | Bukti dan dugaan penyebab | Usulan dan besarnya |
| --- | --- | --- |
| Beranda | Saat pindah pertama, RPC Beranda mulai pada 172 ms dan selesai pada 355 ms. Isi siap pada 513 ms. Buka dingin menambah Recharts 121,1 KiB di atas muatan bersama. | **Kecil** · Tunda mulai unduh grafik hingga isi tugas sudah tampil. |
| Bahan Baku | Pada pindah pertama, pembacaan izin harga mulai pada 446 ms, selesai 626 ms, lalu pembacaan saldo mulai pada 629 ms. Ada 120 bahan dan enam panggilan saat buka. | **Sedang** · Tampilkan daftar dasar sambil memuat saldo dan harga yang dilindungi izin. |
| Supplier | Hanya dua panggilan saat buka. Pada pindah pertama, permintaan satuan yang dipicu Beranda masih berjalan 180–423 ms dan daftar supplier mulai pada 406 ms. Chunk tabel yang dibagi dengan daftar lain ikut diminta. | **Kecil** · Batasi pemanasan data satuan dari Beranda pada rute yang memerlukannya. |
| Pembeli | Dua panggilan saat buka dengan tabel kosong. Pindah pertama masih meminta beberapa chunk daftar dan pemanasan satuan 182–442 ms, sementara daftar pembeli mulai pada 427 ms. | **Kecil** · Batasi pemanasan satuan dan coba muat chunk daftar saat grup Data Utama dibuka. |
| Daftar Stok | Pindah pertama memicu data induk, daftar stok, dan rekap mulai sekitar 472 ms. Rekap selesai pada 720 ms dan isi siap pada 880 ms. | **Sedang** · Tampilkan daftar pertama tanpa menunggu rekap semua barang, lalu isi rekap sesuai tampilan. |
| Stok Opname | Daftar dokumen selesai pada 788 ms saat pindah, tetapi pembacaan bahan selesai pada 859 ms. Daftar meminta tujuh API saat buka. | **Sedang** · Pisahkan pengambilan barang untuk form dari pemuatan daftar dokumen. |
| Stok Terbuang | Saat pindah, daftar dokumen selesai 823 ms, data bahan 910 ms, dan tabel siap 971 ms. Satu dari tiga sampel buka melewati 2.000 ms. | **Sedang** · Muat daftar dulu, lalu data barang dan foto sesuai tindakan pengguna. |
| Purchase Order | Buka dingin memerlukan tujuh panggilan. Pada pindah, izin harga selesai 940 ms, satuan baru mulai 944 ms dan selesai 1.168 ms, sedangkan isi tampil 1.606 ms. | **Sedang** · Pisahkan kode dan data form dari daftar, terutama pembacaan harga dan konversi satuan. |
| Faktur Pembelian | Buka dingin memerlukan delapan panggilan, termasuk membaca PO sebelum daftar tampil. Saat pindah, daftar mulai sekitar 778 ms, selesai 1.043 ms, dan tabel siap 1.188 ms. | **Sedang** · Baca data PO hanya saat pengguna memilih Faktur dari PO dan muat form terpisah. |
| Acuan Produksi | Buka hanya memanggil cek peran. Pindah meminta chunk tabel dan kode Acuan Produksi 11,9 KiB, sementara pemanasan satuan Beranda masih selesai pada 719 ms. | **Kecil** · Hindari pemanasan satuan di navigasi prototipe dan ukur ulang. |
| Acuan Packing | Buka hanya memanggil cek peran. Pindah meminta chunk tabel dan kode yang juga dipakai Rencana (13,6 KiB), serta satuan Beranda pada 207–572 ms. | **Kecil** · Muat bagian daftar saat grup Produksi dibuka dan hindari pemanasan satuan. |
| Rencana Produksi | Pindah pertama meminta chunk tabel dan modul 13,6 KiB yang juga terlihat pada Acuan Packing. Hanya pemanasan satuan yang terlihat dari Supabase saat pindah. | **Sedang** · Pisahkan kode editor Rencana dari daftar. |
| Log Produksi | Pindah meminta chunk khusus terbesar 16,9 KiB dan chunk tabel bersama 13,9 KiB. Satu permintaan satuan dari Beranda masih berjalan saat daftar siap. | **Sedang** · Tunda kode editor Log dan penanganan foto sampai dibutuhkan. |
| Harga Produk | Pindah ikut meminta chunk 16,4 KiB yang memuat teks form dokumen `Atur Barang`, walaupun layar ini hanya menata harga. | **Sedang** · Pisahkan kode sesi penjualan dari form Nota agar daftar harga memuat bagian minimum. |
| Penjualan | Data Nota masih dari prototipe. Jejak buka mencatat cek peran, dan pindah meminta kode layar dan tabel bersama. | **Sedang** · Pisahkan form, cetak, dan Kirim ke WA dari bagian daftar yang pertama tampil. |

**Simpan di atas 1.000 ms**

| Menu | Bukti dan dugaan penyebab | Usulan dan besarnya |
| --- | --- | --- |
| Purchase Order | RPC simpan selesai 388 ms. Sesudahnya layar meminta delapan pembacaan tambahan, termasuk daftar PO, sisa PO, dan satuan. Pesan tampil pada 1.071 ms. | **Sedang** · Tampilkan konfirmasi setelah dokumen tersimpan, lalu segarkan katalog di latar. |
| Faktur Pembelian | RPC simpan selesai 613 ms. Delapan pembacaan menyusul, termasuk daftar PO, Faktur, baris Faktur dan satuan. Pesan tampil pada 1.294 ms. | **Sedang** · Kembalikan ringkasan faktur tersimpan dan segarkan daftar terkait di latar. |
| Stok Terbuang | Tiga langkah jaringan berurutan sebelum berhasil: simpan draf 324–506 ms, unggah foto 514–758 ms, simpan final 764–955 ms. | **Sedang** · Uji mulai unggah setelah foto dipilih, dengan aturan foto wajib dan pembersihan unggahan batal tetap terjaga. |

## Perbandingan dengan P6k

Selisih P9h dikurangi hasil sesudah optimasi dari [QA P6k](QA-P6k.md). Angka positif berarti bertambah. Dua putaran memakai build, jalur lokal, dan isi Beranda yang berbeda.

| Menu | Δ buka (ms) | Δ pindah pertama (ms) | Δ pindah ulang (ms) | Δ simpan (ms) | Δ JS gzip (KiB) | Δ API |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Beranda Central Kitchen | +641 | +384 | +69 | — | +144,0 | +1 |
| Bahan Baku | +239 | +711 | +80 | — | +31,8 | 0 |
| Supplier | +110 | +281 | +72 | — | +31,9 | 0 |
| Daftar Stok | +246 | +219 | +109 | — | +13,1 | −1 |
| Purchase Order | +961 | +946 | +282 | +134 | +31,2 | 0 |
| Faktur Pembelian | +838 | +524 | +275 | +371 | +31,2 | 0 |
| Stok Opname | +351 | +300 | +209 | +76 | +30,7 | −1 |
| Stok Terbuang | +510 | +340 | +197 | +295 | +30,7 | −1 |

Waktu buka dan waktu pindah pada kedelapan menu yang sebanding meningkat. Kenaikan terbesar untuk buka ada di Purchase Order (+961 ms) dan Faktur Pembelian (+838 ms). Kenaikan pindah pertama terbesar ada di Purchase Order (+946 ms), Bahan Baku (+711 ms), dan Faktur Pembelian (+524 ms). Jumlah API buka justru turun satu pada Daftar Stok, Stok Opname, dan Stok Terbuang. Ini memberi alasan untuk memeriksa urutan mulai permintaan dan biaya pemuatan layar selain jumlah panggilan. Seluruh simpan transaksi lebih lambat dibanding P6k.

## Batas verifikasi

Hasil berlaku untuk profil simulasi di laptop dan database fiktif. HP fisik, Staging, beban jam sibuk, data produksi, serta waktu simpan prototipe fase 2 yang kelak terhubung database belum diukur. Kinerja Pembeli dengan daftar terisi lebih banyak belum diukur. Cara mengulang tercatat di [DEV P9h](DEV-P9h.md).
