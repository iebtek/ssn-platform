# QA P176-C · Stok Opname Outlet

Jalur lokal 1 memakai data sintetis. Uji layar Chromium pada 360 dan 1280 px memakai respons contoh yang bisa diulang. PostgreSQL lokal menguji isi respons RPC, hak akses, saldo, dan transaksi dengan pgTAP dalam transaksi yang dibatalkan.

| Kriteria | Hasil dan bukti |
| --- | --- |
| Outlet, peran dan data hitung | Lulus untuk skenario teruji. Crew dibatasi ke outlet sesi, respons Draf dan opsi Crew tidak memuat angka sistem, Inventori Stok masih memuat saldo. Finance melihat tanda Awal dan angka fisik untuk Draf pertama. Pemeriksaan stok sistem dan selisih berlaku setelah pasangan memiliki kartu stok. Finance ditolak menulis atau mencetak Draf. HRD dan anon ditolak. P137 memeriksa menu per peran. |
| Navbar dan jadwal | Lulus untuk form laptop dan daftar. Uji browser menyimpan 0 saat navbar pindah outlet, mempertahankan outlet dokumen, lalu menampilkan satu pesan ketika hasil berada di luar filter. Kartu jadwal membuka tabel dengan rujukan Draf. Regresi P13a/P13b dan P151 meliputi aturan jadwal CK yang digunakan kembali. Crew bisa membuka Opname sekarang, membuat dan melanjutkan Draf, lalu menyimpan Final pada 360 px. |
| Validasi dan persaingan simpan | Lulus untuk Draf kosong, Final kosong ditolak, satuan berubah, revisi usang, satuan campuran, dan Final bernilai 0. pgTAP membuktikan pengulangan permintaan Simpan dan Hapus Draf. Batas saldo mengembalikan pesan khusus jumlah. Constraint lain mempertahankan SQLSTATE aslinya. Balapan dua transaksi aktif belum diuji. |
| Saldo, Telat Input dan Void | Lulus. Contoh Owner terbukti di pgTAP. Opname pertama 20 pada 10 Jan dicatat sebagai Awal. Faktur 5 bertanggal 8 Jan dicatat belakangan, menghasilkan saldo 25 tanpa penyeimbang Telat Input. Awal 500 ditambah penerimaan bertanggal lebih awal 100 menghasilkan saldo 600 sesuai revisi C2. Setelah Selisih Hitung menjadi patokan, penerimaan lama 30 mendapat penyeimbang −30. Void memindahkan rujukan pada hari yang sama, mempertahankan saldo 700 di patokan penerus, dan menyisakan saldo 130 setelah patokan terakhir di-Void. Void yang memunculkan stok pada pasangan yang sudah dilepas ditolak. Void yang akan membuat stok minus ditolak tanpa mengubah status, revisi, saldo, atau kartu stok. Saldo outlet lain dan buku CK yang tertaut ke bahan uji tetap. Tautan dari Inventori Stok mengembalikan periode asal. |
| Harga awal | Lulus. Final selesai tanpa harga, kemudian 0 bisa ditetapkan dan diaudit. Penanda penerimaan sintetis mengunci harga. Saldo kuantitas tetap. Integrasi penerimaan riil menunggu D/G. |
| Penahan hapus | Lulus untuk uji Draf yang memuat baris kosong dan pengulangan Hapus Draf. Di browser, campuran Resep, Saldo, PO Outlet dan Opname menampilkan alasan dan tautan yang sesuai. Penolakan Daftar Outlet akibat perubahan saat dialog terbuka belum diuji dari browser. |
| Tampilan dan cetak | Lulus untuk daftar, detail, dialog campuran dan form HP serta laptop pada skenario teruji. Status sebelum Aksi. Pagination tersembunyi pada 25 dan tampil pada 26 baris. Judul, filter, tabel dan pagination punya posisi horizontal yang sama dengan Supplier pada 360/1280 px, dan pagination menempel pada posisi bawah yang sama. Kartu jadwal menambah tinggi di atas filter. Draf Crew/Finance tidak menghasilkan lembar cetak, RPC menolak Void, dan hasil cetak Final berkop Seblak Ngambek. Cetak mengacu ke CSS A4 bersama. |

## Hasil pengujian

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan build lewat jalur 1 lulus. Lint mencatat tiga peringatan yang sudah ada pada berkas referensi.
- pgTAP P176-C lulus 73 pemeriksaan setelah tinjauan kedua. Regresi buku stok dan pratinjau Telat Input CK lulus 12 pemeriksaan pada uji ulang keputusan Owner. Dua belas suite regresi pada QA sebelumnya lulus 535 pemeriksaan.
- Chromium 360 P176-C/P137/P14z penjaga lulus 67, lewati 5. Chromium 1280 lulus 70, lewati 2. Setelah perbaikan pesan validasi formulir, tujuh tes P176-C diulang di 1280 dan lulus.
- WebKit 360 P176-C lulus 6, lewati 1 karena form laptop. Regresi browser CK P13a/P13b dan P14z harga, pembacaan nota, dan satuan lulus 21, lewati 1. Foto sintetis memakai Storage lokal dan AI Contoh.

## Tangkapan

- Daftar terang [360](qa-screenshot/p176-c/daftar-360.png) · [1280](qa-screenshot/p176-c/daftar-1280.png) dan gelap [360](qa-screenshot/p176-c/daftar-gelap-360.png) · [1280](qa-screenshot/p176-c/daftar-gelap-1280.png)
- Kartu jadwal terbuka [360](qa-screenshot/p176-c/kartu-jadwal-360.png) · [1280](qa-screenshot/p176-c/kartu-jadwal-1280.png)
- Form Crew [360](qa-screenshot/p176-c/form-crew-360.png)
- Form [laptop](qa-screenshot/p176-c/form-laptop-1280.png) dan Draf Crew [360](qa-screenshot/p176-c/draf-crew-360.png) · [1280](qa-screenshot/p176-c/draf-crew-1280.png)
- Draf Finance [360](qa-screenshot/p176-c/draf-finance-360.png) · [1280](qa-screenshot/p176-c/draf-finance-1280.png)
- Detail Final [360](qa-screenshot/p176-c/detail-final-360.png) · [1280](qa-screenshot/p176-c/detail-final-1280.png)
- Dialog penahan [360](qa-screenshot/p176-c/penghalang-hapus-360.png) · [1280](qa-screenshot/p176-c/penghalang-hapus-1280.png)

## Beda dari mockup

Draf Crew menyembunyikan angka pembanding. Draf Finance dan Void kehilangan aksi cetak sesuai 3 A. Pada HP, daftar dan detail mengikuti tabel bersama. Formulir hitungan di HP memakai kartu per barang sesuai keputusan 189 A.

## Belum diuji

Pergantian akun di tab yang sama, dua transaksi aktif yang benar-benar bersaing, pengecekan setiap jabatan Crew satu per satu, penerimaan D/G, verifikasi Wallet/pembayaran dengan cuplikan data, ponsel asli, login Google sungguhan, pencetak fisik dan Staging. Bukti peran dari browser memakai sesi uji terpisah, dan pembatasan data diperiksa langsung di RPC dengan pgTAP.

## Susulan CI 52206437858

Ketiga job browser yang gagal berhenti pada pemeriksaan daftar tautan Outlet untuk Crew di tes P146-1b. Ekspektasi lama masih mencantumkan satu tautan. Tes sekarang memeriksa Inventori Stok dan Stok Opname dalam urutan yang benar, tujuan tautan Stok Opname, dan penanda aktif Inventori Stok.

Uji ulang P146-1b, P137, dan P176-C pada Chromium 360, Chromium 1280, dan WebKit 360 lulus 90 tes, dengan 12 dilewati sesuai profil. Typecheck, lint, tes unit, dan build juga lulus.

## Uji ulang setelah tinjauan kedua

- P176-C, P137 dan penjaga bilah P14z lulus 160 tes pada Chromium 360/1280 dan WebKit 360. Sebanyak 59 dilewati sesuai profil. Alur Buat, Ubah, lanjutkan Draf dan Simpan Final oleh Crew lulus di kedua browser 360 px.
- Regresi P14z untuk Faktur lulus 12 tes di Chromium 360. pgTAP P176-C lulus 73 pemeriksaan. Regresi pgTAP P14z dan buku stok CK lulus 72 pemeriksaan.
- Typecheck, lint, tes unit, dan build lulus. Lint mencatat tiga peringatan lama di berkas referensi.
