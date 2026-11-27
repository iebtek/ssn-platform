# QA P4 · Purchase Order dan Faktur Pembelian

Uji transaksi menggunakan Supabase lokal jalur 2. Setiap skenario membuat bahan dan supplier fiktif sendiri. Dua tema diuji di Chromium 360 px, Chromium 1280 px dan WebKit 360 px.

| Kriteria Pembelian di PRD bagian 7 | Hasil | Bukti |
| --- | --- | --- |
| Simpan Draf langsung, final dengan konfirmasi, nomor pada simpan pertama dan unik saat ditulis serentak | Lolos | PO dibuat sebagai draf, lalu difinalkan. Fokus awal konfirmasi pada Batal. Faktur manual langsung final. Dua permintaan PO paralel pada tanggal dan supplier yang sama menghasilkan dua nomor berbeda. |
| Status PO dari Faktur final dan Void | Lolos | Draf Faktur membiarkan PO Menunggu. Dua penerimaan masing-masing 1 sak mengubah status menjadi Diproses lalu Diterima. Void penerimaan kedua mengembalikan status Diproses. Uji membaca status kembali dari database. |
| Semua baris PO tampil, tanpa Atur Barang, batas penerimaan dan Sisa | Lolos | Baris pesanan 2 sak tampil pada form dari PO. Nilai 0 menonaktifkan Simpan. Nilai 3 memunculkan petunjuk dan Sisa 0. Setelah penerimaan pertama, sisa 1 sak dapat disimpan. |
| Konversi Faktur final, kartu stok, riwayat harga | Lolos | Faktur manual 2 sak menghasilkan satu baris kartu stok +50.000 g. Rekap tanggal itu memberi Masuk 50.000 g. Setelah Void dan Faktur pengganti, dua riwayat harga aktif tersisa. |
| Harga modal tertimbang, Void, tanggal mundur, transaksi selain Faktur | Lolos untuk fungsi fase ini | Penerimaan 25.000 g seharga Rp12/g bersama Faktur mundur 50.000 g seharga Rp6/g menghasilkan Rp8/g. Layar menampilkan peringatan mundur. Uji domain mencakup saldo 0 dan negatif, Void Faktur tengah, serta opname dan terbuang yang mempertahankan modal. Penjualan fase berikutnya belum diuji lewat layar. |
| Harga dan nilai dokumen di respons jaringan | Lolos | Peran HRD mengirim permintaan langsung ke tujuh view berisi PO, Faktur, rincian dan data harga. Seluruh respons berupa daftar kosong meski dokumen milik skenario sudah tersimpan. |
| Cetak PO A4 | Lolos di browser | Dialog Cetak memanggil fungsi cetak setelah konfirmasi. Mode cetak menampilkan nomor dan logo. Chromium laptop menghasilkan PDF dengan ukuran halaman A4 tegak. Tabel cetak hanya memuat SKU, barang, jumlah, satuan, harga dan subtotal sesuai keputusan 119. |

PM mengonfirmasi keputusan 146 menggantikan redaksi bagian 7 yang masih menyebut `Kolom_Daftar = Masuk`. Kategori di baris kartu stok adalah `Faktur`. Total `Masuk` pada rekap mencakup nilai baris itu. Uji memeriksa keduanya.

Void Faktur yang berpotensi membuat stok minus diuji setelah stok terpakai 60.000 g. Layar menyebut bahan terkait dan alasan penolakan dari database. Saldo sesudah penolakan tetap 15.000 g.

Daftar PO diuji dengan filter rentang tanggal, status Draf dan supplier sekaligus. Pada putaran kedua, satu dari dua draf dihapus lewat konfirmasi. Daftar mempertahankan filter dan menyisakan satu hasil.

**Bukti pelaksanaan**

- Enam dari enam kombinasi lulus. Terdapat 24 tangkapan dari empat keadaan layar per kombinasi. Skrip [uji alur P4](../../../tests/p4-pembelian.spec.ts) memeriksa antarmuka, respons jaringan, saldo, harga modal, nomor dokumen, tata letak, dan aksesibilitas dengan axe. [Tangkapan layar](qa-screenshot/p4/)
- `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan build dari `pnpm jalur build` lulus. Dua kasus berstatus skip pada paket tes domain bawaan.
- Butir periksa penulisan ke Sheet atau eksekusi Apps Script lama **tidak berlaku di platform baru**. Bukti transaksi P4 dibaca dari Supabase lokal.
- Belum diuji pada iPhone fisik, printer kertas, login Google sungguhan, atau data operasional. Persetujuan tampilan oleh Owner masih menunggu uji pratinjau.

CI pertama berhenti saat menyiapkan supplier fiktif karena kolom telepon wajib pada migrasi P3i. Data uji kini mengikuti pola seed proyek, memakai deretan nol.

## Tambahan 1 · Tautan langsung

Lolos pada Chromium 360 px, Chromium 1280 px dan WebKit 360 px di Supabase lokal jalur 2. Untuk kedua rute, tes membuat dokumen fiktif dan membuka URL berisi ID. Nomor di detail sesuai dokumen, muat ulang tetap di detail, dan kembali membuka daftar yang dapat digunakan. ID acak yang tidak terdaftar dan ID salah format menampilkan pesan serta tautan ke daftar masing-masing. Untuk peran HRD, kedua URL menampilkan penolakan, menyembunyikan nomor dokumen, dan tautan kembali berhasil membuka Head Office.

## Tambahan 2 · Perbandingan dengan gaya B

Tes [p4-ui.spec.ts](../../../tests/p4-ui.spec.ts) membuka halaman acuan dan halaman CK pada browser yang sama dengan sesi terpisah dan tema yang sama. Daftar dibandingkan dengan Daftar Stok. Form dan detail dibandingkan dengan Faktur. Pengujian membandingkan nilai CSS yang benar-benar dihitung browser, termasuk tinggi dan sudut kontrol, tipografi judul, jarak toolbar, tinggi kepala dan baris tabel, warna badge tiap status, kartu informasi dan barang, serta Ringkasan. Koordinat, lebar dan tinggi kartu informasi juga diperiksa. Label, data dokumen dan tindakan yang tersedia mengikuti fungsi pembelian.

| Layar | HP 360 terang | HP 360 gelap | Laptop 1280 terang | Laptop 1280 gelap |
| --- | --- | --- | --- | --- |
| Purchase Order · daftar | [Bandingkan](qa-screenshot/p4/banding-PO-daftar-360-terang.png) | [Bandingkan](qa-screenshot/p4/banding-PO-daftar-360-gelap.png) | [Bandingkan](qa-screenshot/p4/banding-PO-daftar-1280-terang.png) | [Bandingkan](qa-screenshot/p4/banding-PO-daftar-1280-gelap.png) |
| Purchase Order · form | [Bandingkan](qa-screenshot/p4/banding-PO-form-360-terang.png) | [Bandingkan](qa-screenshot/p4/banding-PO-form-360-gelap.png) | [Bandingkan](qa-screenshot/p4/banding-PO-form-1280-terang.png) | [Bandingkan](qa-screenshot/p4/banding-PO-form-1280-gelap.png) |
| Purchase Order · detail | [Bandingkan](qa-screenshot/p4/banding-PO-detail-360-terang.png) | [Bandingkan](qa-screenshot/p4/banding-PO-detail-360-gelap.png) | [Bandingkan](qa-screenshot/p4/banding-PO-detail-1280-terang.png) | [Bandingkan](qa-screenshot/p4/banding-PO-detail-1280-gelap.png) |
| Faktur · daftar | [Bandingkan](qa-screenshot/p4/banding-FP-daftar-360-terang.png) | [Bandingkan](qa-screenshot/p4/banding-FP-daftar-360-gelap.png) | [Bandingkan](qa-screenshot/p4/banding-FP-daftar-1280-terang.png) | [Bandingkan](qa-screenshot/p4/banding-FP-daftar-1280-gelap.png) |
| Faktur · form | [Bandingkan](qa-screenshot/p4/banding-FP-form-360-terang.png) | [Bandingkan](qa-screenshot/p4/banding-FP-form-360-gelap.png) | [Bandingkan](qa-screenshot/p4/banding-FP-form-1280-terang.png) | [Bandingkan](qa-screenshot/p4/banding-FP-form-1280-gelap.png) |
| Faktur · detail | [Bandingkan](qa-screenshot/p4/banding-FP-detail-360-terang.png) | [Bandingkan](qa-screenshot/p4/banding-FP-detail-360-gelap.png) | [Bandingkan](qa-screenshot/p4/banding-FP-detail-1280-terang.png) | [Bandingkan](qa-screenshot/p4/banding-FP-detail-1280-gelap.png) |

Setiap gambar menempatkan prototipe di kiri dan layar P4 di kanan. Gambar memakai Chromium. Pengukuran CSS juga dijalankan di WebKit 360 px. Uji browser memakai data tetap untuk bukti visual, sedangkan uji alur pembelian, akses dan tautan langsung memakai Supabase lokal. Penilaian akhir tampilan di perangkat Owner menunggu uji pratinjau.

Hasil lokal Tambahan 2: enam skenario perbandingan CSS lulus, enam alur transaksi dengan axe lulus, dan tiga skenario tautan langsung lulus. Pemeriksaan tipe, lint, tes unit dan build juga lulus.

### Enam catatan tinjauan PM

Pemeriksaan posisi membandingkan koordinat vertikal pemilih jumlah baris dan tombol halaman berikutnya pada kedua daftar pembelian (toleransi 1 px). Filter Tanggal diuji terhadap ukuran, sudut dan jenis garis filter Kategori pada acuan. Tes juga memeriksa tanggal tabel berbentuk 27/11/2026, teks Kembali pada form dan detail, serta tombol Simpan Final pada form.

Untuk detail, tes memastikan Hapus dan Atur Barang tersembunyi serta setiap isian kartu yang terlihat memiliki properti baca-saja, aktif, dan opasitas penuh. Bukti pada tabel perbandingan di atas diperbarui untuk keenam layar.

## Tinjauan Owner 27 November

| Butir | Pemeriksaan dan bukti |
| --- | --- |
| 2a · U5, U7 | PO dan Faktur manual menampilkan pemilih barang dengan pencarian SKU/nama, filter kategori, centang semua hasil, jumlah dipilih, serta daftar satuan. Tes visual memeriksa posisi sel dan bayangan sebelum, selama, dan sesudah gulir pada 360 px. [Dialog PO](qa-screenshot/p4/banding-PO-atur-barang-360-terang.png) · [Dialog Faktur](qa-screenshot/p4/banding-FP-atur-barang-1280-gelap.png) |
| 2b · U3 | Tes transaksi memeriksa pesan sukses, penolakan Void karena stok minus, dan hilangnya pesan ketika kembali ke daftar. Pesan sukses muncul setelah pemuatan ulang dokumen selesai. |
| 2c · U2 | Tautan panah berada di atas judul. Tes tautan langsung memeriksa alamat balik yang memuat ID barang untuk kedua jenis dokumen. Membuka layar tujuan Detail Stok lintas cabang masih perlu integrasi P5. |
| 2d · U4 | Catatan empat baris tersedia di bawah barang. Detail menampilkan catatan secara baca saja bila terisi. [Form PO](qa-screenshot/p4/banding-PO-form-1280-terang.png) |
| 2e · U1 | Cetak PO menampilkan Status dan SKU bahan saat SKU satuan berawalan IMP-. Tes memeriksa perataan kanan ringkasan cetak dan keluaran A4 Chromium. Cetak fisik belum diuji. |
| 3a · U4 | Sumber menjadi pilihan pertama di Faktur. Mode Dari PO menampilkan pemilih PO final dan petunjuk bila daftar kosong. [Form Faktur](qa-screenshot/p4/banding-FP-form-360-terang.png) |
| 3b | Dari menu Aksi dan Detail PO, form Faktur terbuka dengan PO terpilih. Tes transaksi meneruskan penerimaan parsial lalu penerimaan sisa. Tes juga memeriksa penolakan tautan yang menunjuk PO Draf. |
| 3c · U6 | Tes visual memeriksa warna masing-masing status dan bentuk badge pada tema terang/gelap. [Daftar PO](qa-screenshot/p4/banding-PO-daftar-1280-terang.png) |
| U1 | Ketik 111213 menghasilkan Rp111.213. Tes membaca kembali harga 111213 dari database dan Rp111.213 pada detail tersimpan. Alur Faktur manual memeriksa 2 sak menjadi 50.000 g dan mutasi stok yang dihasilkan. |
| U7 | Daftar PO/Faktur membekukan Nomor. Pemilih membekukan centang dan Nama. Latar sel beku mengikuti hover baris. |

Pemeriksaan visual memakai Chromium 360/1280 dan WebKit 360, terang dan gelap. Perubahan sesuai keputusan Owner dibandingkan dengan brief. Ukuran dan gaya komponen lain tetap dibandingkan dengan prototipe. Untuk tangkapan dialog, panel kiri memperlihatkan halaman form prototipe dan panel kanan memperlihatkan dialog sesuai acuan Apps Script. Login Google nyata dan iPhone fisik belum diuji.

Hasil lokal jalur 2 sesudah revisi: pemeriksaan tipe, lint, unit, dan build lolos. Seluruh 15 skenario Playwright P4 lolos (9 pemeriksaan transaksi/tautan dan 6 perbandingan visual). Pemeriksaan axe pada alur transaksi tidak menemukan pelanggaran.

## Putaran filter Tanggal dan Kategori

| Butir | Bukti |
| --- | --- |
| 1 · U8 | Daftar PO dan Faktur mulai dari semua tanggal. Tes memeriksa delapan pilihan cepat, tanggal WIB, kalender satu bulan di 360 px dan dua bulan di 1280 px, Batal, Terapkan, Hapus filter, serta hasil daftar sesuai rentang. Uji transaksi memakai preset Hari Ini bersama filter Supplier dan Status. [Kalender PO di HP](qa-screenshot/p4/banding-PO-filter-tanggal-360-terang.png) · [Kalender Faktur di laptop](qa-screenshot/p4/banding-FP-filter-tanggal-1280-gelap.png) |
| 2 · Atur Barang | Tes memeriksa urutan Nama A–Z, filter Kategori faceted, hapus filter, serta centang hasil tanpa mengubah pilihan di luar filter. [Dialog PO di HP](qa-screenshot/p4/banding-PO-atur-barang-360-terang.png) · [Dialog Faktur di laptop](qa-screenshot/p4/banding-FP-atur-barang-1280-gelap.png) |

Tangkapan diperbarui untuk daftar, kalender, dan dialog Atur Barang. Tes memakai Chromium 360/1280 dan WebKit 360 pada tema terang dan gelap. iPhone fisik belum diuji.

## Tinjauan Owner kedua, 27 November

| Kriteria | Hasil | Bukti |
| --- | --- | --- |
| U10 · Aksi dan hapus draf | Lolos | Tes membuka konfirmasi Simpan Final langsung dari detail Faktur draf, menghapus PO draf dari daftar dan Faktur draf dari detail, serta membaca kembali hasilnya dari database. Tes SQL memeriksa penghapusan kepala, baris, dan riwayat, penolakan Void draf dan hapus final, serta nomor yang tetap unik sesudah penghapusan. |
| U11–U12 · Detail dan Catatan | Lolos | Isian dan Catatan di detail nonaktif. Catatan form berada di kartu tersendiri dengan latar isian berbeda dari kartu. Cetak A4 PO menampilkan judul Catatan. [Detail PO 360](qa-screenshot/p4/banding-PO-detail-360-terang.png) · [Form PO 1280](qa-screenshot/p4/banding-PO-form-1280-gelap.png) |
| 2f · Tabel penerimaan | Lolos | Tes memeriksa urutan kolom, posisi angka, Produk beku dan bayangan saat gulir di 360 px, batas penerimaan, baris Lengkap yang terkunci, dan perbedaan Faktur manual dengan dari PO. [Penerimaan 360](qa-screenshot/p4/chromium-360-gelap-penerimaan.png) · [Form Faktur 1280](qa-screenshot/p4/banding-FP-form-1280-terang.png) |
| 2g · Informasi Faktur | Lolos | Tes mengisi No. Faktur Supplier, membaca ulang dari detail dan database, dan mencari dari daftar. Tes SQL memeriksa batas 50 karakter, nilai kosong, dan pemanggil lama. Tes tampilan memeriksa Pemasok dan Kota dengan data fiktif. [Detail Faktur 1280](qa-screenshot/p4/banding-FP-detail-1280-gelap.png) |
| U17 · Aksi di daftar | Lolos | Tes membuktikan menu titik tiga saat ada draf dengan lebih dari dua aksi, ikon Lihat detail dan Void saat aksi maksimal dua, serta tooltip yang muncul ketika ikon menerima fokus. [Daftar Faktur 360](qa-screenshot/p4/banding-FP-daftar-360-terang.png) |
| U18 · Nama di tabel P4 | Lolos | Nama barang lama di atas 30 karakter tetap tampil. Tes memeriksa batas lebar dan pengaturan agar teks dapat turun baris. |
| U13–U16 dan batas nama pada master | Wilayah C#1 | Komponen tanggal dan Select bersama, breadcrumb, status menu samping, serta penegakan batas nama saat simpan atau impor mengikuti putaran C#1. P4 menguji ulang perilaku filter yang sudah ada. |

Typecheck, lint, tes unit, dan build lokal lulus. Supabase jalur 2 lulus 19 pemeriksaan SQL. Playwright lulus 6 alur transaksi dengan axe, 6 uji tampilan, dan 3 uji tautan langsung di Chromium 360/1280 dan WebKit 360. Alur transaksi dan tampilan memakai tema terang dan gelap. Clipboard perangkat asli, iPhone fisik, Google sungguhan, CI, serta pemasangan migrasi dan pratinjau Staging belum diverifikasi.

## Perbaikan tinjauan PM

- Seluruh `pnpm exec supabase test db` lulus di jalur 2. Lima berkas memuat 300 tes, termasuk `undangan.test.sql` untuk peran tanpa akses CK. P4 menguji hapus draf lewat argumen JSONB.
- Uji tampilan Faktur mengukur Produk sebagai kolom terlebar di 1280 px dan nama contoh lama tampil utuh dalam maksimal dua baris. Uji juga memeriksa lebar Harga Beli dan Diterima, label Supplier di detail, dan kolom Produk tetap beku di 360 px. [Form 1280](qa-screenshot/p4/banding-FP-form-1280-terang.png) · [Detail 1280](qa-screenshot/p4/banding-FP-detail-1280-terang.png)
- CI main, pemasangan migrasi perbaikan di Staging, dan iPhone fisik belum diverifikasi di putaran ini.
- Typecheck, lint, unit, dan build lulus. Playwright lulus 12 skenario di Chromium 360/1280 dan WebKit 360 pada tema terang dan gelap, termasuk pemeriksaan axe pada alur transaksi.

## Tambahan 5 · Keputusan 156

Lolos. Typecheck, lint, tes unit, build, dan enam skenario Playwright lulus di jalur 2. Chromium 360/1280 dan WebKit 360 menguji tema terang dan gelap, termasuk aksesibilitas dengan axe. Tes memeriksa aksi di detail dan daftar PO final, cetak, dan alur membuat Faktur dari PO. Tangkapan diperbarui untuk daftar dan detail PO. CI, pratinjau Staging, dan iPhone fisik belum diuji di putaran ini.

[Detail PO 360](qa-screenshot/p4/chromium-360-terang-po.png) · [Detail PO 1280](qa-screenshot/p4/chromium-1280-terang-po.png)

## Putaran C · Butir 3 dan 7

| Butir | Hasil | Bukti |
| --- | --- | --- |
| 3 · Data Utama | Lolos | Grup tampil setelah Beranda. Bahan Baku dan Supplier dapat dibuka dari grup yang sama. Supplier hanya muncul sekali saat Pembelian dibuka. Contoh gaya dan tautan contoh tidak tampil di menu samping. [HP 360](qa-screenshot/p4/putaran-c-chromium-360-light-data-utama.png) · [Laptop 1280 gelap](qa-screenshot/p4/putaran-c-chromium-1280-dark-data-utama.png) |
| 7 · Breadcrumb | Lolos | Playwright membuka mockup dan membandingkan daftar menu Stok serta halaman aktif. Tes memeriksa garis bawah saat fokus, sorotan item aktif, perpindahan lewat panah dan Enter, klik Supplier dari Data Utama, dan tautan Central Kitchen ke Beranda. [HP 360](qa-screenshot/p4/putaran-c-chromium-360-light-breadcrumb.png) · [Laptop 1280 gelap](qa-screenshot/p4/putaran-c-chromium-1280-dark-breadcrumb.png) |

Typecheck, lint, tes unit, dan build lulus. Enam uji kerangka lulus di Chromium 360/1280 dan WebKit 360, masing-masing terang dan gelap. Lima puluh uji regresi area dan fondasi juga lulus dengan alamat aplikasi lama fiktif. CI, pratinjau Staging, dan perangkat fisik belum diverifikasi.

Temuan untuk C#1. Tes breadcrumb lama di `tests/p3-ui.spec.ts` masih mencari tautan Pembelian di halaman Supplier dan masih mengharapkan Bahan Baku sebagai tautan langsung dari menu samping. Putaran C menempatkan keduanya di Data Utama. Pada Daftar Stok di 360 px, nama bahan juga masih dapat turun baris. Hasil yang diharapkan menurut U21 adalah satu baris dengan elipsis bila perlu. [Bukti Daftar Stok 360](qa-screenshot/p4/putaran-c-chromium-360-light-breadcrumb.png)

## Langkah 15 · Temuan awal Staging dan alur pembelian

| Butir | Hasil | Bukti |
| --- | --- | --- |
| U25 | Lolos | Playwright memeriksa judul dan isi kolom Total di daftar PO/Faktur, uang di tabel form/detail, serta judul dan sel Harga/Subtotal pada cetak PO. |
| U26 | Lolos | Tes memastikan SKU tidak muncul di tabel transaksi dan dialog Atur Barang tetap dapat mencarinya. SKU di cetak PO mengikuti keputusan 119. |
| U27 | Lolos | Chromium membuka mockup 5b dan mengukur tinggi blok 36 px, terdiri dari nama 20 px dan keterangan 16 px. Playwright memeriksa Dipesan/Sudah diterima di bawah nama, Sisa di detail PO, tooltip, dan selisih tinggi baris Faktur dari PO dengan Faktur manual maksimal 1 px. [Faktur dari PO 360](qa-screenshot/p4/alur-chromium-360-faktur-dari-po.png) · [Detail PO 1280](qa-screenshot/p4/alur-chromium-1280-detail-po.png) |
| 1 · Buat PO dua bahan | Lolos | Tepung 2 sak = 50.000 g dan Bumbu 1 g disimpan langsung final dengan konfirmasi. Nomor pertama terbit saat simpan. |
| 2 · Penerimaan dari PO | Lolos | Simpan nonaktif dan menampilkan petunjuk pada jumlah nol atau berlebih. Nilai Sisa paling rendah 0. Draf mempertahankan Menunggu dan tidak menulis buku stok. Penerimaan parsial mengubah PO menjadi Diproses, lalu penerimaan sisanya menjadi Diterima. |
| 3 · Buku stok dan riwayat harga | Lolos | Dua penerimaan sak mencatat masing-masing +25.000 g pada kolom Faktur di buku stok. Rekap per periode memasukkannya ke Masuk. Riwayat harga aktif berisi masing-masing penerimaan. |
| 4 · Harga modal dan Void | Lolos | Dua penerimaan masing-masing 25.000 g pada Rp10/g dan Rp20/g menghasilkan Rp15/g. Void penerimaan kedua mengembalikan stok ke 25.000 g, modal Rp10/g, stok Bumbu ke 0, serta PO ke Diproses. Faktur mundur menampilkan satu peringatan. pgTAP menguji rumus modal ketika saldo positif, nol, dan minus. Kasus saldo minus diuji pada fungsi database karena alur fase 1 mencegah saldo minus. |
| 5 · Void ditolak | Lolos | Setelah Terbuang 60.000 g, Faktur baru membuat saldo akhir 65.000 g. Void Faktur mundur ditolak karena menyebabkan stok minus pada tanggal sebelumnya. Pesan menyebut bahan dan saldo akhir tetap 65.000 g. [Penolakan Void 1280](qa-screenshot/p4/alur-chromium-1280-void-ditolak.png) |
| 6 · Faktur tanpa PO | Lolos | Faktur manual mundur 2 sak senilai Rp200.000 menambah 50.000 g pada Rp4/g. Hitung ulang dari urutan tanggal menghasilkan saldo 75.000 g dan modal Rp6/g. Rekap dan riwayat harga sesuai. |
| 7 · Cetak PO | Lolos | Chromium memeriksa dimensi PDF A4 tegak, logo, dua baris barang, dan ketiadaan diskon, pajak, sisa tagihan, serta tanda pengisi kosong. |
| 8 · Nomor serentak | Lolos | Dua RPC pembuatan draf PO dipanggil bersamaan untuk supplier dan tanggal yang sama. Nomornya berbeda. |

Pemeriksaan lokal memakai jalur 2. Typecheck, lint, tes unit, dan build lulus. Seluruh pgTAP lulus 317 tes di 7 berkas. Uji alur baru lulus di Chromium 360 dan 1280. Uji tampilan P4 lulus 4 skenario dan regresi P4 lulus 7 skenario di Chromium dan WebKit. Cetak fisik, perangkat asli, Staging, serta CI belum diverifikasi.
