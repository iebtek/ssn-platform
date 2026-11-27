# Langkah 15b · Inventaris tes layar CK

| Berkas atau tes sebelumnya | Keputusan | Cakupan setelah pemangkasan |
| --- | --- | --- |
| `akses-peran-ck.spec.ts` | Tetap | Matriks kelima peran, respons API dan harga, SKU unik, ukuran 360/768/1280, serta pulih dari putus koneksi. Matriks mengatur perangkatnya sendiri dan didaftarkan sekali. |
| `akses.spec.ts` | Tetap | Undangan, pencabutan sesi, Google belum aktif, dan gangguan layanan. Satu variasi tema untuk pengujian alur. |
| `alur-pembelian.spec.ts` | Tetap | PO → Faktur → stok/modal → Void, termasuk cetak A4 dan penolakan Void yang akan membuat stok minus. |
| `alur-stok.spec.ts` | Tetap | Tiga jenis transaksi bertemu di buku stok, dengan hitung per satuan, foto wajib, dan riwayat mutasi. |
| `area.spec.ts` | Tetap | Privasi, halaman masuk, tautan aplikasi lama, semua peran dan build alamat kosong. Satu variasi tema untuk pengujian alur. |
| `bersama-komponen.spec.ts` | Tetap | Pilihan cepat, rentang manual, Batal/Terapkan/Hapus, jumlah kalender sesuai layar, Catatan baca saja, pengelompokan aksi dan aksesibilitas. |
| `bukti-putaran-b.ts` | Hapus | Pembuat tangkapan revisi. Filter dokumen tetap di `p4-ui` dan `p5-ui`, perilaku kalender di `bersama-komponen`. |
| `cek-jarak-tabel.ts` | Tetap | Ukuran bantalan tepi dan antarkolom di P3/P4/P5. Bagian yang membuat tangkapan dihapus. |
| `faktur.spec.ts` | Tetap | Ringkasan melekat, gulir ke baris terakhir, fokus setelah simpan dan alur enam item prototipe. Satu variasi tema. |
| `gaya.spec.ts` | Gabung ke tes navigasi di berkas yang sama | Pemilih tiga area, menu keyboard/pencarian, tema tersimpan dan breadcrumb. Alur Faktur/Stok produksi dijaga oleh `alur-pembelian`, `alur-stok`, `p4-pembelian`, dan `p5-stok`. |
| `kerangka-putaran-c.spec.ts` | Gabung ke `akses-peran-ck` dan `p3-ui` | Grup, tautan aktif dan menu tersembunyi diperiksa matriks. Pemilihan breadcrumb lewat keyboard dan keadaan sidebar diperiksa `p3-ui`. |
| `logo.spec.ts` | Tetap | Transparansi logo dan pemeriksaan piksel aset identitas. |
| `memuat-ck.spec.ts` | Tetap | Batas waktu, tampilan kerangka, retry, sesi tab, galat database dan cadangan Web Locks. Tema gelap diuji oleh `ck-tema-gelap`. |
| `p1d.spec.ts` | Tetap | Callback, 404 publik, dan pengembalian peran ke area yang diizinkan. |
| `p3-data-induk.spec.ts` | Tetap, gabung duplikat akses ke matriks | Buat/ubah/hapus, impor/ulang, batas nama dan tautan pemakaian tetap. Satu skenario Inventory mensimulasikan izin harga ditolak dan memeriksa permintaan, respons, dan isian. Peran nyata diuji di `akses-peran-ck`. |
| `p3-jarak-tabel.spec.ts` | Tetap | Ukur jarak tabel Data Utama dan peraga serta periksa limpahan halaman. |
| `p3-kepala-detail.spec.ts` | Tetap | Ukur posisi Kembali, judul, status berikon dan nomor PO serta Opname. |
| `p3-peraga.spec.ts` | Gabung ke `bersama-komponen`, `p3-ui` dan `p4-ui` | Rentang dan penghapusan filter, pilihan 25/50/75/100, keyboard dan tanggal tunggal diperiksa lewat komponen atau layar produksi. Peraga tetap tersedia untuk owner. |
| `p3-putaran-c.spec.ts` | Gabung ke `p4-ui` dan `p5-ui` | Tinggi 36 px, elipsis, judul teks utuh, paging 10, dan cadangan AbortSignal di PO. Jam WIB dan status berikon di Opname. |
| `p3-ui.spec.ts` | Tetap, pangkas pembanding | Paging, label Aktif di kanan, pembulatan Rupiah, kepala/sel uang rata kanan, serta breadcrumb dan sidebar. |
| `p3a-fondasi.spec.ts` | Tetap untuk penyamaran harga, gabung duplikat akses/komponen | Penyamaran harga pada FormDokumen tetap. Lima peran berpindah ke `akses-peran-ck`. Aksi, filter, aritmetika dan Void dijaga komponen bersama, `p4-ui`, dan alur pembelian produksi. |
| `p3a-galat.spec.ts` | Tetap | Pemetaan rincian stok minus langsung dan per baris. |
| `p4-pembelian.spec.ts` | Tetap | Operasi dokumen, penerimaan bertahap, cetak, input nomor Supplier, tautan langsung dan respons harga. Satu variasi tema. |
| `p4-ui.spec.ts` | Tetap, pangkas pembanding | Filter/rentang, tabel rata kanan, isian, SKU tersembunyi, satuan, pemilih barang, baris lengkap, dan keadaan tanpa izin harga. Menerima tes paging PO dari `p3-putaran-c`. |
| `p5-stok.spec.ts` | Tetap | Draf/final/Void, mutasi, rincian satuan, foto dan penolakan stok minus, serta buku stok dan harga. Satu variasi tema. |
| `p5-ui.spec.ts` | Tetap, gabung label aksi dan riwayat | Daftar Stok, periode, elipsis, nilai rata kanan, aksi detail, dan ukuran isian dua jenis dokumen. Menerima jam WIB dari `p3-putaran-c`. |
| `satuan-bahan.spec.ts` | Tetap | Tambah, ubah, simpan, hapus satuan, kunci satuan dasar serta ukuran/isian tabel. Satu variasi tema. |
| `ck-tema-gelap.spec.ts` | Gabung variasi tema ke tiga cek | Chromium 1280 membuka satu layar per grup. Axe memeriksa kontras konten setiap layar. |

CI tetap memakai tiga proyek. `SSN_JALUR=1 pnpm test:e2e:cepat <berkas tes>` memakai Chromium 360 dan port jalur lokal. Siapkan ekspor web lewat `pnpm jalur build`. Atur alamat aplikasi lama yang sama untuk build dan tes bila skenario menyentuh kartu area.

Tes baca saja Stok menargetkan kotak teks bernama persis “Catatan”. Sel Catatan per barang dan label tabel punya nama yang mirip. Tes tetap mengharuskan isian Catatan dokumen nonaktif.

Tes alur Void Faktur menunggu respons pemuatan ulang baris sebelum memeriksa pesan sukses. Pemeriksaan pesan, status PO, saldo, dan harga modal tetap dijalankan.

Tes master menunggu aksi Buat bahan baku aktif setelah data terbaca. Tes perpindahan dari PO ke Faktur menunggu alamat Faktur dengan ID PO yang sama dan memeriksa PO yang dipilih di formulir tujuan.

## Penilaian owner di Staging

- Kesesuaian dengan acuan terang/gelap untuk bentuk kartu, toolbar, ikon, garis, bayangan, palet dan tipografi.
- Polesan kalender peraga dan produksi, termasuk bulatan tanggal dan pita rentang, jarak pilihan cepat, serta kenyamanan gulir di HP. Pengujian otomatis tetap memeriksa pilihan, rentang dan hasil filter.
- Kerapian meja transaksi dan master, seperti proporsi nama/harga, bayangan kolom beku, letak catatan kecil, keterbacaan nama satuan, ikon destruktif dan warna lencana status. Ukuran pokok, perataan, satu baris, judul lengkap dan aksi tetap terukur di tes terkait.
- Polesan menu dan judul, termasuk ketebalan penanda aktif, garis bawah breadcrumb, hover, ruang antarbagian, serta tampilan footer dan tombol konfirmasi.
- Keterbacaan menyeluruh tema gelap di setiap layar dan keadaan formulir, daftar, galat, atau dialog. Tes otomatis memeriksa kontras satu layar per grup.

Sebanyak 404 PNG yang sudah tidak dihasilkan dihapus dari folder QA P3, P3a, P4, dan P5, termasuk 150 tangkapan perbandingan. Tangkapan alur P4 yang masih dihasilkan tetap tersedia. Acuan owner di `referensi-*/` tetap tersedia.
