# QA P21f — Revisi uji HRD 2

Mockup gabungan, detail, resign, dan lonceng dibuka di Chromium sebelum perubahan. Pengujian memakai data fiktif dan Supabase lokal jalur 3.

| Layar yang diperiksa | Hasil pemeriksaan |
| --- | --- |
| Data Karyawan, detail, dan Riwayat | Daftar dan Riwayat memakai TabelCK. Riwayat menampilkan Waktu, Aksi, Perubahan, Catatan dan mengelompokkan akses rahasia. Pagination muncul mulai baris keenam. |
| Resign, Aktifkan kembali, Cabut akses, Simpan data, Ganti peran | Status yang diperbarui menggantikan pesan hijau untuk tiga aksi akses. Pesan Simpan data dan Ganti peran tetap tersedia. |
| Lonceng di Head Office, Central Kitchen, Team Outlet | Semua peran aktif dapat membuka panel. Akun terhubung mendapat pesan sasaran. Akun baca-saja dapat membuka terbitan dan lampiran tanpa menulis atau menghitung konfirmasi. |
| Team Outlet › Pengumuman, Panduan, Data diri | Pengumuman dan Panduan memakai tabel bersama dengan pencarian serta filter. Konfirmasi hanya tampil sekali di detail Pengumuman. Data diri tetap berupa kartu baca/form. |
| Broadcast, Dokumen | Daftar sudah memakai tabel bersama. Broadcast memakai status baris sebagai hasil kirim dan tetap menampilkan jumlah penerima pengingat. Pesan sinkron Dokumen tetap memberi hasil aksi. |
| Supplier, Bahan Baku, Pembeli, Stok Opname, Stok Terbuang, Acuan Produksi, Acuan Packing, Rencana Produksi, Log Produksi, Harga Produk, Penjualan | Tabel bersama dan pagination bersyarat. Pemeriksaan keseragaman mencakup posisi daftar, filter, dan hasil kosong. |
| Purchase Order, Faktur Pembelian | Pindah ke tabel bersama. Filter, pengurutan, kolom harga berdasarkan izin, serta Aksi dokumen tersedia. |
| Inventori Stok, Pembayaran Supplier | Pengecualian PM untuk tabel bertingkat dan pilihan pembayaran per supplier. Pagination bersyarat tetap berlaku. Pembayaran Supplier menampilkan satu peringatan Wallet terputus. |
| Laporan Pembayaran, Pengaturan Wallet | Laporan memakai tabel bersama. Pengaturan Wallet berupa form. Pemeriksaan memakai Wallet tiruan. |
| Beranda CK, Dashboard Head Office, Beranda Team Outlet | Ringkasan dan pintu navigasi. Lonceng mengikuti sesi aktif. |
| Absensi HRD, Logistik & Maintenance, Request jemput barang | Tautan ke aplikasi lama. Pemeriksaan terbatas pada navigasi dan tampilan workspace lokal. |

## Bukti uji

- Typecheck, lint, unit, dan build lokal lulus. Reset dari database kosong memasang migrasi P21f setelah P22. Seluruh 1.874 tes SQL lulus, termasuk aturan akses per peran, lampiran, terbitan mendatang, dan penolakan konfirmasi akun baca-saja.
- Chromium 360 dan 1280 lulus untuk 114 kombinasi kasus dan profil pada putaran terarah. Cakupan meliputi keseragaman 14 daftar CK, batas 25/26 di Supplier dan Bahan Baku, batas 5/6 di Riwayat, Pembelian, Pembayaran, HRD, Produksi, dan Penjualan. Batas Riwayat dihitung setelah pengelompokan.
- Putaran awal menemukan asersi lama yang masih mencari status di dalam tautan Panduan dan pengirim di dalam tautan Pengumuman. Pemeriksaan yang sama kini memakai baris tabel. Judul di Panduan dan Pengumuman dipendekkan di sel supaya aksi tetap bisa dijangkau di HP. Putaran ulang Komunikasi dan lonceng lulus 20/20.
- Tangkapan terang tersedia untuk [Riwayat 360](qa-screenshot/p21f/riwayat-360.png), [Riwayat 1280](qa-screenshot/p21f/riwayat-1280.png), [lonceng 360](qa-screenshot/p21f/lonceng-360.png), [lonceng 1280](qa-screenshot/p21f/lonceng-1280.png), [Pengumuman 360](qa-screenshot/p21f/pengumuman-360.png), dan [Pengumuman 1280](qa-screenshot/p21f/pengumuman-1280.png).

CI, WebKit, Staging, login Google asli, dan aplikasi lama belum diuji pada putaran ini.
