# QA P38 · Logistik dan Ambil barang

## 1. Aturan domain

Tes `packages/domain/src/logistik.test.ts` mencakup urutan kedatangan, batas jam, pengecualian rute, GPS kosong, batas radius, persetujuan, umur antrean offline, akhir tanggal ambil, dan penerimaan otomatis.

## 2. Atur rute

14 cek SQL lokal lulus. Cakupan Selasa/Jumat, rute mandiri, Diganti, tambah outlet tanpa mengganti jam, serta akses Owner/Manager dan penolakan Inventory/Logistik. Typecheck lulus. Layar Atur rute juga diuji dengan menambah pengecualian Diganti melalui form.

## 3. CheckPoint

20 cek SQL lokal lulus, mencakup peran, foto wajib, GPS bermasalah, penyebab telat, kedatangan offline yang menggeser urutan, catatan tanpa keterangan di luar jadwal, batas 72 jam, pengiriman berulang, dan persetujuan atomik. Pengujian kamera/GPS HP asli dan pengiriman dari ponsel offline belum dilakukan. Alur browser memakai kamera dan GPS simulasi serta koneksi offline Playwright.

Tindak lanjut peninjau kedua menambah cek SQL untuk pengecualian yang dibuat setelah CheckPoint tercatat. Pengiriman ulang setelah offline diuji di browser. Koneksi kembali tepat saat pengiriman sebelumnya masih aktif dan pemilihan dua foto cepat belum diuji khusus.

## 4. Pengambilan dari Faktur

16 cek SQL lulus untuk hari rute, alamat wajib, penolakan peran, rollback transaksi, mempertahankan draf dari payload lama, Final, konfirmasi pembuat, dan penerimaan otomatis.

Tes `p38-pengambilan-faktur.spec.ts` membuka PO, membuat dan memfinalkan Faktur dari Draf, memeriksa pengambilan, melaporkan Tidak bisa diambil dan mengonfirmasi sebagai Purchasing pembuat. Logistik mengirim laporan dari halaman Ambil barang memakai bukti foto. Purchasing memilih pemberitahuan dari lonceng, masuk ke Faktur yang tepat, membuka bukti, lalu memilih Terima. Nota memakai mode contoh.

Tes P38 lulus di Chromium 360/1280 dan WebKit 360. Typecheck, lint, unit, dan build lulus. Tes menolak tanggal di luar rute dan alamat kosong, memeriksa isian tetap utuh ketika pemuatan jadwal ditahan selama penyegaran sesi, dan memastikan aksi konfirmasi hilang sebelum data terbaru tiba. Regresi `p4-pembelian`, `alur-pembelian`, dan `p14z3-satuan-faktur` lulus di Chromium 360/1280 dengan 12 tes. Dua skenario peran P14a lulus di Chromium 360/1280 dan WebKit 360 dengan 6 tes.

| Acuan | HP 360 | Laptop 1280 |
|---|---|---|
| `fakturAmbil` | [Pilihan tujuan](qa-screenshot/p38/fakturAmbil-360.png) | [Pilihan tujuan](qa-screenshot/p38/fakturAmbil-1280.png) |
| `fakturAlamat` | [Alamat lain](qa-screenshot/p38/fakturAlamat-360.png) | [Alamat lain](qa-screenshot/p38/fakturAlamat-1280.png) |
| `fakturKonf` | [Konfirmasi](qa-screenshot/p38/fakturKonf-360.png) | [Konfirmasi](qa-screenshot/p38/fakturKonf-1280.png) |

## 5. Ambil barang

19 cek SQL lulus untuk daftar per peran, Draf tersembunyi, status lewat tanggal, konfirmasi beda tanggal, bukti foto/lokasi, koreksi, dan konfirmasi Purchasing. Alur browser memeriksa tabel HP, aksi Tidak bisa diambil, bukti foto privat, dan konfirmasi pembuat Faktur melalui lonceng.

## 6. Laporan CheckPoint

Tes mencatat Berangkat dan Tiba, termasuk satu Tiba offline yang terkirim sekali saat tersambung kembali. Pemeriksaan mencakup penolakan dengan alasan, persetujuan dua baris, centang yang nonaktif setelah diputuskan, detail foto dan jam HP, serta koreksi dan sampling Tidak. Tes SQL menolak akses Logistik ke laporan, sampling Manager, dan koreksi tanpa alasan.

## 7. Hapus Request jemput barang

Chromium 360 dan 1280 menjalankan `area.spec.ts` dan `gaya.spec.ts` dengan 18 lulus. Dua kasus alamat aplikasi lama kosong dilewati karena build pembanding memakai alamat contoh. Tes memeriksa kartu Dashboard, pencarian menu, akses per peran, dan navigasi tiga workspace.

## 8. Retensi foto

Lima cek SQL lulus untuk batas umur, bucket privat, perlindungan berkas yang baru dirujuk, dan akses pekerja. Tiga tes handler dengan HTTP tiruan lulus, mencakup penolakan pemicu, penghapusan hanya pada bucket yang ditentukan, dan sanitasi galat. Jadwal dan penghapusan fisik di lingkungan target belum diuji. Lonceng P35 diuji sampai membuka Faktur dari pemberitahuan. Tes SQL memeriksa penerima dan memastikan laporan ulang tidak menggandakan pesan.

## Hasil sebelum integrasi P35

- Reset Supabase jalur 3 tanpa data awal. Seluruh 2.195 cek SQL lulus, termasuk 75 cek P38.
- Typecheck, lint, unit dan build lulus. Lint memuat dua peringatan pada skrip mockup yang sudah ada.
- Chromium 360 dan 1280 lulus 24 tes. Cakupan navigasi, akses per peran, keseragaman 14 daftar CK dan dua alur Faktur P14z3 per profil. Dua skenario alamat kosong dilewati pada build dengan alamat contoh.

## Verifikasi sesudah gabung P35

Reset jalur 3 menjalankan seluruh migrasi berurutan dari database bersih. Putaran sesudah isolasi fixture dan penambahan tes sampling lulus 2.240 cek pada 61 berkas. Tiga uji retensi memakai HTTP tiruan. Typecheck, lint, unit, dan build lulus. Lint memuat dua peringatan pada skrip mockup lama.

Playwright lulus 50 skenario di Chromium 360, Chromium 1280, dan WebKit 360. Cakupannya tiga alur Faktur–Ambil barang dan 47 tes CheckPoint, Atur rute, akses Head Office, navigasi, keseragaman daftar CK, serta peran Purchasing/Inventory pada PO dan Faktur. Keseragaman daftar melewati WebKit sesuai kondisi tes lama.

Temuan browser awal dan perbaikannya tercatat di DEV. IndexedDB WebKit menerima byte JPEG setelah menolak Blob. Kalender Atur rute kini memakai dialog Base UI yang sama dengan pola Pembayaran Supplier. Playwright memeriksa bahwa Aksi tidak menutupi badge Status di posisi awal tabel 360 px.

| Layar | HP 360 | Laptop 1280 |
|---|---|---|
| Atur rute | [HP](qa-screenshot/p38/aturRute-360.png) | [Laptop](qa-screenshot/p38/aturRute-1280.png) |
| CheckPoint | [HP](qa-screenshot/p38/cp-360.png) | [Laptop](qa-screenshot/p38/cp-1280.png) |
| CheckPoint di luar jadwal | [HP](qa-screenshot/p38/cpLuar-360.png) | [Laptop](qa-screenshot/p38/cpLuar-1280.png) |
| Ambil barang | [HP](qa-screenshot/p38/ambil-360.png) | [Laptop](qa-screenshot/p38/ambil-1280.png) |
| Tidak bisa diambil | [HP](qa-screenshot/p38/ambilTidak-360.png) | [Laptop](qa-screenshot/p38/ambilTidak-1280.png) |
| Koreksi pengambilan | [HP](qa-screenshot/p38/ambilKoreksi-360.png) | [Laptop](qa-screenshot/p38/ambilKoreksi-1280.png) |
| Laporan CheckPoint | [HP](qa-screenshot/p38/cpLaporan-360.png) | [Laptop](qa-screenshot/p38/cpLaporan-1280.png) |
| Kartu Perlu dicek tertutup | [Banding HP](qa-screenshot/p38/banding-kartu-tertutup-360.png) | [Banding laptop](qa-screenshot/p38/banding-kartu-tertutup-1280.png) |
| Kartu Perlu dicek dibuka | [Banding HP](qa-screenshot/p38/banding-kartu-terbuka-360.png) | [Banding laptop](qa-screenshot/p38/banding-kartu-terbuka-1280.png) |
| Kartu Telat bulan ini dibuka | [HP](qa-screenshot/p38/cpKartuTelat-360.png) | [Laptop](qa-screenshot/p38/cpKartuTelat-1280.png) |
| Tolak CheckPoint | [HP](qa-screenshot/p38/cpTolak-360.png) | [Laptop](qa-screenshot/p38/cpTolak-1280.png) |
| Detail, koreksi dan sampling | [HP](qa-screenshot/p38/cpDetail-360.png) | [Laptop](qa-screenshot/p38/cpDetail-1280.png) |

Kamera, GPS, jam HP dan pemutusan jaringan memakai simulasi browser. HP fisik dan aktivasi retensi pada lingkungan target belum diuji.

## Revisi peninjau kedua

Reset tanpa seed dan seluruh 2.256 cek SQL lulus. Typecheck, lint, unit, build, dan `scripts/ck/uji-bersamaan.mjs` lulus. Lint masih memuat dua peringatan pada skrip mockup lama. Playwright lulus 39 skenario di Chromium 360, Chromium 1280, dan WebKit 360. Cakupan mencakup CheckPoint, Laporan, Atur rute, Faktur–Ambil barang, `p4-pembelian`, `alur-pembelian`, `p14a-peran-purchasing`, dan `p14z3-satuan-faktur`.

- SQL memeriksa Offline berstatus Perlu dicek walaupun jam HP sebelum batas. Selisih tepat lima menit memakai jam server, selisih enam menit perlu dicek, dan jam HP yang maju sehari tidak mengambil slot besok. Catatan pada hari Tidak jalan tetap Tidak dihitung.
- SQL memeriksa penolakan tanggal yang sudah lewat di WIB dan Final oleh Inventory saat rute draf dibatalkan. Browser memeriksa status Diterima, pesan Perlu atur ulang, penjadwalan baru oleh Purchasing, dan nomor Faktur yang sama di detail. Pada uji awal, asersi nomor sempat memilih teks dari daftar yang tersembunyi. Asersi kini membaca isian Nomor dokumen pada detail.
- Browser memundurkan jam setelah catatan masuk antrean, menerima penolakan aturan, menampilkan sebabnya, dan mengirim ulang UUID yang sama setelah keterangan diperbaiki. Laporan menampilkan penanda, filter Offline, dan jam server serta jam HP di Detail.

| Bukti revisi | HP 360 | Laptop 1280 |
|---|---|---|
| Filter dan kolom Offline | [HP, tabel digeser ke kolom Offline](qa-screenshot/p38/cpOffline-360.png) | [Laptop](qa-screenshot/p38/cpOffline-1280.png) |
| Detail dengan kedua jam | [HP](qa-screenshot/p38/cpDetailOffline-360.png) | [Laptop](qa-screenshot/p38/cpDetailOffline-1280.png) |

## Tindak lanjut CI 48427404242

Penjaga bilah otomatis memasukkan CheckPoint karena layarnya memakai BilahAksi. Setup umum membuka semua daftar sebagai Owner dan mencari tombol Buat dokumen. CheckPoint hanya memberi Owner rute baca saja, sedangkan form Logistik langsung terbuka dengan tombol Catat berangkat. Tes kini masuk sebagai Logistik, memakai respons rute tanpa catatan pekerja lain, dan tetap mengukur jarak bilah ke dasar wadah dengan toleransi 1 px. Pemeriksaan ini juga dijalankan di WebKit 360.

CI mencatat dua kegagalan konsisten pada penjaga CheckPoint. Kedua percobaan pada masing-masing profil menghabiskan sekitar 240 detik. Tes alur Inventory dan galat Pengaturan Wallet berstatus flaky. Suite mencapai batas 45 menit sehingga empat tes tidak sempat berjalan. Batas waktu, logika aplikasi, dan kedua tes WebKit tersebut tetap seperti semula.

Verifikasi lokal jalur 3 lulus. Enam skenario mencakup penjaga bilah dan alur P38 di Chromium 360, Chromium 1280, serta WebKit 360. Dua kasus flaky juga lulus saat dijalankan ulang secara terarah di WebKit 360. Typecheck, lint, unit, dan build lulus. Lint masih mencatat dua peringatan di skrip mockup lama.

## Tindak lanjut CI 48436407387

- WebKit 360 gagal dua kali pada komposisi P11c setelah memuat ulang. Percobaan lokal yang menahan respons katalog bahan membuktikan bahwa daftar Packing sudah bisa dibuka ketika tabel detail masih menampilkan “Belum ada bahan.” Bahan muncul begitu respons katalog dilepas. Tes sekarang memeriksa ID bahan dan jumlah yang benar lewat RPC, menunggu kesiapan katalog setelah muat ulang, lalu tetap memeriksa bahan di tabel Komposisi.
- CI juga mencatat galat di luar tes karena fixture pagination meneruskan GET Pembeli saat tes berakhir. Fixture layout kini mengembalikan 26 baris sintetis langsung. Tes P8f melepas fixture setelah memeriksa pagination, sebelum membuat Pembeli dan memeriksa hasil dari basis data setelah muat ulang.
- Run berhenti pada 41,7 menit dengan satu tes gagal dan satu belum dijalankan. Kedua profil Chromium melewati penjaga CheckPoint yang gagal pada run sebelumnya. Perubahan hanya pada tes dan QA.
- Jalur 3 mencatat delapan skenario lulus di Chromium 360, Chromium 1280, dan WebKit 360. Pemeriksaan ukuran keseragaman daftar dilewati di WebKit sesuai cakupan awal. Tiga pengulangan tambahan P11c di WebKit 360 semuanya lulus.

## Verifikasi gabungan P36

Merge `origin/main` pada `847bce54` mempertahankan optimasi `ck_stok_saldo`, pembaruan tes Pembeli, dan lonceng baca-saja dari P36. Untuk Pembeli, setup dan pelepasan intersep mengikuti main. Tes P11c tetap memeriksa komposisi tersimpan dan menunggu katalog karena daftar dan katalog dimuat terpisah. Penjaga bilah tetap menguji CheckPoint sebagai Logistik sekaligus mempertahankan fixture Maintenance dari P36. Konflik tes menu diselesaikan dengan mempertahankan cek tabel Maintenance dan cek layar Logistik aktif, serta akses per peran. Tipe database mencakup RPC kedua modul.

Reset Supabase jalur 3 tanpa seed menerapkan seluruh migrasi berurutan. Sebanyak 2.336 cek SQL di 63 berkas lulus. Uji bersamaan, typecheck, lint, unit, dan build lulus. Lint mencatat dua peringatan lama pada skrip mockup.

Putaran browser gabungan lulus pada 80 kasus, termasuk P11c di WebKit 360, akses menu, Maintenance, lonceng, Pembeli, dan alur Faktur–Ambil barang. Tiga kasus dilewati sesuai cakupan awal. Satu kasus CheckPoint Chromium 1280 tertahan pada keadaan Offline meski jaringan emulasi sudah dinyalakan kembali. Tes kini menyimulasikan perubahan `navigator.onLine` beserta event koneksi secara eksplisit, sambil tetap memutus jaringan dan memeriksa respons penolakan. Pengulangan CheckPoint tiga kali di setiap profil lulus 9 dari 9 tanpa perubahan kode aplikasi. Peralihan koneksi di HP fisik belum diuji.

## Verifikasi gabungan P37 dan P39

Main `cf152f4a` memuat P37 serta pemisahan profil CI laptop dari P39. Konflik tipe database menyatukan RPC Pengajuan dan Logistik. Cek P35 tetap memeriksa peran dan tabel aktif Pengajuan, Kompensasi, serta Maintenance, dan memastikan layar Logistik sudah aktif. P11c memakai penantian dari main dan tetap memeriksa bahan serta jumlah tersimpan.

Reset jalur 3 dari kosong tanpa seed menerapkan migrasi P39 `20261210004000` sebelum tujuh migrasi P38 yang dinomori ulang ke `20261210004100`–`20261210004600`. Seluruh 2.476 cek SQL dari 66 berkas lulus. Typecheck, lint, dan build lulus. Setelah tes Logistik dijalankan lewat pemeriksaan cakupan yang sama dengan tes domain lain, unit lulus dengan cakupan baris 91,03% dari ambang 90%. Seluruh asersi Logistik dipertahankan.

Playwright lulus 57 dari 57 skenario di Chromium 360, Chromium 1280, dan WebKit 360. Spes yang dijalankan ialah `p38-checkpoint`, `p38-pengambilan-faktur`, `p35-menu`, dan `p11c-acuan`. Verifikasi penjadwalan CI terpisah dilakukan oleh PM sesudah push.
