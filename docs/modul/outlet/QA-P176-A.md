# QA P176-A · Supplier Outlet

Semua bukti memakai data sintetis di Supabase lokal jalur 1. Lebar 360 dan 1280 diukur di Playwright. Peramban HP asli dan login Google sungguhan belum diuji.

| Kriteria brief | Hasil dan bukti |
| --- | --- |
| Navigasi dan data bersama | Playwright membuka Supplier dari Inventori Stok dengan outlet masih dipilih, memeriksa navbar, lalu mengubah pemasok sintetis dari Outlet dan CK. pgTAP memeriksa UUID yang sama dan perubahan status dari CK terbaca di Outlet. |
| Finance dan peran terlarang | Finance dapat membuka detail umum dan indikator metode, tanpa panggilan rincian metode atau aksi tulis. Inventory ditolak pada tautan Outlet dan tetap membaca/menulis sesuai hak CK. pgTAP menguji aksi yang ditolak untuk Crew, Inventory, Logistik, HRD, Freelance, sesi nonaktif dan tanpa sesi. Playwright mengganti akun Owner menjadi Finance tanpa memuat ulang halaman saat rincian lama terbuka. |
| Penghapusan | Purchasing dan identitas sistem ditolak. Manager mendapat nomor PO/Faktur CK Draf di pgTAP. Playwright membuka dialog Manager dengan PO Draf nyata, memeriksa nomor dan tautan CK. Owner dapat menghapus lunak setelah Draf dilepas dan rujukan PO historis tetap sama. |
| Validasi, stok dan Wallet | pgTAP memeriksa nama ganda, nama/telepon kosong, kategori tak sah, metode ganda dan revisi lama. Perubahan yang ditolak tidak masuk audit. Isi dua tabel stok Outlet, dua tabel stok CK, pembayaran dan catatan Wallet dibandingkan sebelum/sesudah. |
| Tampilan dan keadaan tepi | Playwright memeriksa keadaan memuat, kosong, galat dan coba ulang, Cari, Status, filter metode kosong dan Kolom. Pagination diukur pada 25, 26 dan 117 baris, termasuk ganti ukuran dan halaman terakhir. Pada HP nama dan Aksi tetap pada posisi semula saat digeser. |

## Banding dengan acuan

- Judul, keterangan dan tombol Buat mengikuti susunan mockup. Tepi kiri judul, Cari, tabel dan pagination sejajar dengan Supplier CK di kedua lebar. Posisi vertikal judul berbeda 4 px di HP. Posisi pagination dan lebar Cari sama.
- Mockup menampilkan dua ikon ubah/hapus. Aplikasi mengikuti LOCK untuk identitas Central Kitchen dan aturan AksiBaris untuk peran lain. Di laptop kolom merenggang mengikuti lebar tabel bersama. Di HP kolom pertama dan Aksi membeku agar kolom lain dapat digeser.
- Mockup mengisi atribut contoh pada Central Kitchen. Aplikasi menampilkan atribut yang tidak disediakan server sebagai tanda pisah. Ikon Cari dan bayangan tombol mengikuti komponen tema aktif.

## Tangkapan

- Daftar 360 [terang](qa-screenshot/p176-a/daftar-terang-360.png) dan [gelap](qa-screenshot/p176-a/daftar-gelap-360.png).
- Daftar 1280 [terang](qa-screenshot/p176-a/daftar-terang-1280.png) dan [gelap](qa-screenshot/p176-a/daftar-gelap-1280.png).
- Detail Finance [360](qa-screenshot/p176-a/detail-finance-terang-360.png) dan [1280](qa-screenshot/p176-a/detail-finance-terang-1280.png).
- Hapus ditolak karena PO Draf [360](qa-screenshot/p176-a/hapus-ditolak-terang-360.png) dan [1280](qa-screenshot/p176-a/hapus-ditolak-terang-1280.png).

- Form pemasok [360 terang](qa-screenshot/p176-a/form-terang-360.png), [360 gelap](qa-screenshot/p176-a/form-gelap-360.png), [1280 terang](qa-screenshot/p176-a/form-terang-1280.png), [1280 gelap](qa-screenshot/p176-a/form-gelap-1280.png).
- Bukti gelap detail Finance [360](qa-screenshot/p176-a/detail-finance-gelap-360.png) dan [1280](qa-screenshot/p176-a/detail-finance-gelap-1280.png).
- Bukti gelap penahanan Hapus [360](qa-screenshot/p176-a/hapus-ditolak-gelap-360.png) dan [1280](qa-screenshot/p176-a/hapus-ditolak-gelap-1280.png).

## Hasil perintah

- Lulus typecheck, lint, unit dan build jalur 1. Lint mencatat tiga peringatan lama pada arsip dokumentasi. Vitest meluluskan 440 pemeriksaan dengan dua dilewati. Rangkaian Node paket DB, Web, dan akar meluluskan 96 pemeriksaan.
- Lulus 164 pemeriksaan pgTAP pada lima berkas P176-A, P14c2 Supplier, P120 metode unik, P14c-1 pembayaran dan P3 data induk.
- Lulus 15 skenario Playwright P176-A dan 18 regresi Supplier CK/Finance pada Chromium 360, Chromium 1280, dan WebKit 360. Regresi QRIS perlu layanan penyimpanan foto Supabase lokal. Lulus saat diulang dengan layanan aktif. Tes menu P137 meluluskan 35 kasus pada tiga proyek, dengan 10 kasus laptop dilewati sesuai seleksi proyek.
- CI 52090323904 gagal pada label pembuka form Produk Ekstra di P14z dan pemeriksaan petunjuk gulir P137. Setelah label diselaraskan dengan P171-A dan pemeriksaan menunggu posisi gulir atas, P14z penjaga bilah, P137, dan P176-A meluluskan 150 kasus di tiga proyek lokal. Sebanyak 54 kasus dilewati sesuai profil.
- Hasil CI untuk perbaikan ini dan Staging belum diverifikasi.
