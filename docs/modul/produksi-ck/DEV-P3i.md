# P3i · Impor awal CK

## Kontrak dialog untuk C#1

Impor `siapkanImpor` dari `@ssn/domain/impor`. Ekspor ini ditambahkan di manifest domain agar dialog dapat memakainya langsung. Tidak ada dependensi baru.

1. Baca dua tab workbook dan CSV di browser. Panggil `siapkanImpor({ bahan, produk, supplier })` dengan baris sel dalam urutan asli. Pertahankan judul, baris kosong di tengah, posisi kolom, dan nilai hasil perhitungan sel. Judul workbook di baris 2, CSV di baris 1. Satuan hasil produk memakai kolom N karena judul Satuan berulang. Pakai string untuk SKU. Parser menerima sel string, angka, null atau undefined.
2. Hasilnya `{ data, laporan }`. `data` berisi tiga larik. Bahan membawa nama, SKU sumber atau null, kategori, harga modal awal per satuan dasar, dan daftar satuan berurutan dengan faktor langsung ke dasar. Produk membawa nama, kategori, jenis, nama induk bila dikemas ulang, satuan hasil, kemasan, konversi dan penanda stok sub-resep. Supplier membawa nama dan keterangan.
3. Tampilkan laporan sebelum konfirmasi. Setiap catatan memuat `sumber`, `baris` (mulai 1), `jenis`, `alasan`, dan `nilai` untuk koreksi. Untuk menampilkan nama, ambil dari baris sumber di memori browser. Duplikat nama menggunakan baris pertama. Baris resep lanjutan dilaporkan tersendiri. Satuan tambahan yang belum dapat dikonversi perlu dilengkapi Inventory. Harga kosong tetap null.
4. Setelah Owner mengonfirmasi, panggil `supabase.rpc("ck_impor_awal", { data })` melalui paket db. Ketiga larik wajib ada, larik kosong sah. RPC mengembalikan jumlah master `dibuat`, `diperbarui`, dan `dilewati` dalam satu transaksi. Jumlah itu terpisah dari jumlah baris sumber di laporan parser. Galat seperti `SKU_KEMBAR` membatalkan seluruh pengiriman.
5. C#1 memasang pembaca xlsx/csv browser dan memperbarui tipe Supabase di gelombang 1. Form supplier manual mengirim telepon saat membuat maupun mengedit, termasuk saat mengedit hasil impor. Tampilkan `TELEPON_WAJIB` pada isian telepon.

## Penyimpanan

Nama dicocokkan tanpa spasi tepi dan tanpa membedakan kapitalisasi. Urutan input anak/induk bebas. Bahan tanpa SKU sumber mendapat kode bahan sebagai SKU sesuai keputusan 143. Satuan baru mendapat SKU unik buatan sistem dan mempertahankannya saat impor diulang. SKU bahan atau satuan yang bentrok ditolak oleh pemeriksaan P2b.

Impor identik dilewati. Impor menjaga telepon, alamat, kota, dan status supplier yang sudah ada. Supplier terhapus dilewati. Saldo awal nol. Harga modal awal bahan disimpan tanpa gerakan stok. Perubahan master bahan/produk setelah muncul peristiwa stok ditolak agar riwayat tidak berubah saat dihitung ulang. Operasi ini ditujukan untuk pengisian sebelum transaksi.

## Pemeriksaan sumber

Jalankan `python3 scripts/ck/cek-impor.py` dari worktree dengan Node 26. Skrip membaca workbook dan CSV lokal dalam memori, meneruskan larik ke parser yang sama, dan mencetak angka per alasan. Kode keluar 1 menandakan selisih terhadap acuan PRD.
