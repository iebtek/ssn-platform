# QA P176-B · Purchase Order Outlet

Pengujian memakai Supabase lokal jalur 1 dan data sintetis. Browser memakai data uji terkontrol untuk layar, serta RPC asli untuk simpan paralel dan revisi. pgTAP menguji aturan database dan peran melalui sesi uji.

| Skenario | Hasil dan bukti |
|---|---|
| Outlet dan peran | Lulus. Tes navigasi memeriksa menu menurut peran. Chromium dan WebKit memeriksa penolakan tautan langsung Crew dan Logistik. pgTAP memeriksa akses database, termasuk Inventory CK, HRD, sesi nonaktif, dan tanpa sesi. Semua Outlet menambah kolom Outlet. Mengubah filter navbar mempertahankan tujuan form. |
| Validasi dan nomor | Lulus. Outlet kosong/Tutup/sistem, bahan ganda, satuan milik bahan lain, harga CK tanpa tautan dan revisi usang ditolak. Harga CK dikonversi dari master. Uji dua permintaan RPC bersamaan membuktikan pengulangan simpan menghasilkan satu Draf, nomor unik untuk permintaan lain, dan satu dari dua revisi bersamaan ditolak. |
| Draf dan penahan hapus | Lulus. Tiga jalur RPC penahan Supplier CK, Supplier Outlet dan Bahan Baku Outlet menampilkan nomor PO. Browser memeriksa dua dialog yang berbagi alur itu, tautan ke PO Outlet, pembatalan perubahan, detail baca saja dan larangan cetak Draf. Draf kosong dapat dihapus. Final terkunci dan Void membutuhkan alasan. |
| Pengambilan | Lulus. Draf dan Final tanpa rencana tidak memiliki tugas. Rencana membuat tugas versi 2 saat Final. pgTAP menguji Otomatis dan Manual, rute berubah, hak pembuat untuk jadwal ulang, laporan gagal, penolakan konfirmasi sendiri, konfirmasi Manager, notifikasi ke Outlet, bukti ambil/serah, Checkpoint, hak foto Finance, dan penolakan laporan setelah Void. Browser memeriksa kartu dengan status Logistik terpisah dan tombol menuju rincian tugas. Regresi CK, Faktur lama, Titipan dan Nota CK lulus. |
| Stok, uang dan sambungan D | Lulus untuk lingkup B. Isi saldo, kartu, nilai modal, harga dan riwayat harga CK, Wallet dan pembayaran sama sebelum dan sesudah alur PO/Logistik. PO terbuka memberi sisa per ID baris. Penerimaan sebagian/penuh, hitung ulang setelah Void Faktur dan penahan Void lintas dokumen diuji pada P176-D. |
| Tampilan, cetak dan WhatsApp | Lulus. Judul, tinggi bilah cari, posisi tabel dan kaki pagination dibandingkan dengan Supplier di 360/1280. Ambang 25/26, kolom beku, Status sebelum Aksi, gulir HP dan bilah aksi diuji. Finance membuka dialog WhatsApp PO final pemasok luar. PDF Chromium memeriksa lembar A4 dengan kop Seblak Ngambek, termasuk Void, dan Draf tidak menghasilkan lembar cetak. |

## Verifikasi

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan build melalui `pnpm jalur build` lulus. Lint mencatat tiga peringatan pada dokumen lama.
- 371 pemeriksaan pgTAP di tujuh berkas. P176-B 85, P176-A 80, P13e 12, P98 60, P139 48, P149 CK 26, P149 Titipan 60.
- Rangkaian Chromium 360 untuk penjaga tabel/bilah, PO lama, Pengantaran barang, Nota CK dan Titipan lulus 77 tes. Putaran cepat terakhir dengan PO Outlet, Supplier, penjaga tabel dan penjaga bilah lulus 64 tes.
- 30 tes PO Outlet lulus di Chromium 360/1280 dan WebKit 360, termasuk tiga uji klik konfirmasi Final dan Void.

## Tangkapan dan acuan

Tangkapan [360 dan 1280 px](qa-screenshot/p176-b/) mencakup daftar terang/gelap, formulir, panel Pengambilan dan Void. Layar mengikuti mockup yang disetujui dengan tambahan Pengambilan, Kirim WhatsApp, dan pembatasan cetak Draf sesuai keputusan Owner. Bukti lokal memakai pola Supplier Outlet dan komponen CK yang tercatat di Hub Design System.

Belum diuji di iPhone fisik, printer fisik, login Google sungguhan, atau pengiriman WhatsApp ke penerima sungguhan. CI dan pratinjau Staging diperiksa PM sesudah push.

## Perbaikan CI 52161127607 · percobaan 1

- Chromium 1280 menemukan jarak 16 px di bawah bilah PO. Form kini memakai `formHalaman`, pola yang dipakai PO CK dan Supplier Outlet. Sepuluh pemeriksaan bilah dan alur Owner lulus di Chromium 360/1280. Matriks PO Outlet lulus 30 tes di Chromium 360/1280 dan WebKit 360. Dua tangkapan formulir diperbarui.
- Setelah izin PM, P137 mengharapkan Purchase Order setelah Supplier untuk Owner, Manager, Finance dan Purchasing. Seluruh asersi lain tetap berlaku. P137 lulus 35 tes di Chromium 360, Chromium 1280 dan WebKit 360. Sepuluh tes dilewati sesuai pengaturan profil yang sudah ada.
- P90 lulus satu tes saat dijalankan sendiri di Chromium 1280. CI gagal memperoleh kunci pada `public.undangan` dan `hrd.kerusakan`. Uji lokal dengan kunci pesaing pada `hrd.kerusakan` menghasilkan SQLSTATE `55P03` sebelum fixture menulis data. P90 dibiarkan sesuai keputusan PM dan ditangani pemantau CI.
