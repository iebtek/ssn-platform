# QA P24 — Sumber Dokumen fleksibel

Uji memakai data fiktif di Supabase lokal jalur 1. Mockup Sumber Dokumen dan Dokumen Karyawan dibuka di Playwright sebelum implementasi.

| Kriteria | Bukti lokal |
|---|---|
| Migrasi kategori, arsip, bawaan dan konfirmasi | Reset dari database kosong, 1.991 asersi SQL dalam 48 berkas. Enam kategori awal, FK, arsip, pindah kategori, publikasi bawaan, pengecualian, konfirmasi ulang dan batas listing diuji. |
| Akses per peran | SQL memeriksa Owner, Manager, HRD, penolakan Inventory, dan penolakan Crew membaca SPK karyawan lain. Edge lokal menguji tiga peran yang diizinkan, penolakan Inventory, link salah, dan sinkron lima Google Docs contoh. |
| Validasi Drive | Empat tes dengan fetch tiruan. Link umum, empat lapis, hitungan non-Docs, kategori melebihi 200, listing tak lengkap, jenis link, 403 dan 404. Browser menguji ringkasan berbasis kategori dan kategori nonaktif dilewati. |
| Template dan SPK | Tes unit sepuluh kolom dan kolom tak dikenal. SQL menguji kegagalan bila NIK kosong, tanggal Indonesia, larangan 16 digit di template, versi sah tetap aktif, identitas klien diabaikan dan isi tanda tangan terisi oleh server. |
| Daftar dan pratinjau | Playwright memakai TabelCK, filter bersama, ikon mata, pagination bersyarat, Uji link, satu dialog hasil sinkron, serta pengaturan kategori dan dokumen. |

## Regresi dan tampilan

- Typecheck, lint, unit, dan build ekspor statis Webpack lulus. Pemeriksaan tipe Edge terpisah juga lulus.
- P24 lulus di Chromium 360, Chromium 1280 dan WebKit 360. Regresi P15b dan P22 serta akses/area lulus di Chromium 360 dan 1280. Dua kasus untuk konfigurasi URL aplikasi lama kosong dilewati karena build memakai URL contoh.
- Sumber dokumen dibuka berdampingan dengan Supplier di dua lebar. Tepi judul, pencarian, dan tabel sejajar dalam toleransi 2 px pada kedua menu. Pagination berasal dari tabel bersama dan disembunyikan pada fixture di bawah batas.

## Tangkapan layar terang

- Sumber dokumen [360](qa-screenshot/p24/sumber-dokumen-360.png) · [1280](qa-screenshot/p24/sumber-dokumen-1280.png)
- Uji link [360](qa-screenshot/p24/uji-link-360.png) · [1280](qa-screenshot/p24/uji-link-1280.png)
- Hasil sinkron [360](qa-screenshot/p24/hasil-sinkron-360.png) · [1280](qa-screenshot/p24/hasil-sinkron-1280.png)
- Dokumen [360](qa-screenshot/p24/dokumen-360.png) · [1280](qa-screenshot/p24/dokumen-1280.png)
- Pratinjau [360](qa-screenshot/p24/pratinjau-360.png) · [1280](qa-screenshot/p24/pratinjau-1280.png)

- Pratinjau Template [360](qa-screenshot/p24/template-360.png) · [1280](qa-screenshot/p24/template-1280.png)
- Beranda karyawan [360](qa-screenshot/p24/beranda-360.png) · [1280](qa-screenshot/p24/beranda-1280.png)
- Panduan [360](qa-screenshot/p24/panduan-360.png) · [1280](qa-screenshot/p24/panduan-1280.png)
- Tanda tangan SPK [360](qa-screenshot/p24/spk-360.png) · [1280](qa-screenshot/p24/spk-1280.png)

Mockup memakai lebih banyak baris contoh. Tangkapan aplikasi mempertahankan kerangka Head Office, kartu tabel HRD pada HP, dan kontrol design system yang sama dengan daftar lain.

## Salinan SPK dan audit akses

- Tes SQL membandingkan salinan milik karyawan dengan salinan yang diterima Owner, HRD dan Manager, memakai nomor uji sintetis. Setiap peran yang berhak menghasilkan satu baris audit tanpa isi salinan atau NIK. Akses yang ditolak, salinan kosong, dan pembacaan sendiri tidak menghasilkan catatan pembukaan Head Office.
- Tes SQL membuktikan Manager tetap ditolak oleh RPC pembuka data rahasia dan detail Data Karyawan tidak mengirim bagian rahasia untuk Manager.
- Enam skenario terkait lulus di Chromium 360, Chromium 1280, dan WebKit 360. Tes browser memeriksa NIK uji utuh di pratinjau dan lembar cetak, tombol Cetak SPK, serta satu permintaan salinan untuk buka dan cetak. Membuka kembali meminta salinan baru. [Dialog 360](qa-screenshot/p24/salinan-spk-ho-360.png) · [Dialog 1280](qa-screenshot/p24/salinan-spk-ho-1280.png)

## Belum terbukti

Drive sungguhan dengan akun robot, lingkungan Staging, iPhone fisik dan pencetakan dengan printer fisik.

## Revisi peninjau kedua

- Seluruh 1.991 asersi SQL lulus setelah reset final. Fixture sebelum migrasi membuktikan dokumen lama yang sudah sesuai bawaan mempertahankan versi dan penanda konfirmasi, serta dokumen biasa yang belum diatur mendapat bawaan kategori. SQL juga menguji konfirmasi baru setelah Owner menyalakan Wajib, RLS, urutan Panduan, permintaan cron berurutan, kegagalan kategori, dan pemeriksaan link saat hasil sinkron berubah.
- Tujuh tes tiruan Drive dan Edge lulus, termasuk sumber rusak, peringatan, link sama atau bersarang dua arah, kategori nonaktif, galat kuota, dan Template tanpa link.
- Chromium 360/1280 lulus 10 skenario. WebKit 360 lulus 3 skenario. Cek salinan memakai dokumen panjang, memastikan Cetak terlihat sebelum menggulir serta membuktikan pratinjau dan cetak memakai salinan yang sama.
- Tangkapan Dokumen, hasil sinkron, dan salinan SPK Head Office diperbarui pada 360/1280. Filter Dokumen memakai pola gulir horizontal yang sama dengan daftar di main.
- Jadwal cron dan Drive asli belum diuji di Staging. SQL menguji antrean dengan respons HTTP lokal tiruan.

## Regresi CI 48154612085

Skrip `node scripts/ck/uji-bersamaan.mjs supabase_db_ssn-ck-jalur-1` lulus di jalur lokal. Dua Faktur serentak mengubah saldo dari 70 ke 75. Skenario Wallet tiruan tetap lulus untuk klaim tunggal, pemulihan setelah respons putus, dan batas percobaan ulang 429/500.

SQL penuh lulus dengan 1.991 asersi. Typecheck, lint, unit, dan build juga lulus.

## Regresi browser CI 48155564057

Panduan P15b lulus 3/3 di WebKit 360 pada database lokal yang ditambah 30 dokumen fiktif. Alur PO sampai penjualan P11l lulus 3/3 di Chromium 1280 dengan mode nota contoh. Typecheck, lint, unit, dan build lulus. Rangkaian keyboard yang gagal di CI belum terbukti sebagai bug aplikasi.

## Putaran 3

- Migrasi diuji dari database kosong dengan fixture sebelum 01600 dan pemeriksaan sesudah 01620. Ketiga dokumen lama mempertahankan konfigurasi dan penanda tampil. Versi, sidik, dan baris konfirmasi dicek utuh. Sinkron ulang tidak menerbitkan dokumen yang menunggu Atur dan langkah 3 tidak menghitungnya.
- Seluruh 1.999 asersi SQL lulus. Stok dua Faktur serentak dan antrean Wallet tiruan juga lulus di klon yang kini memasang migrasi antrean HRD tanpa mendaftarkan cron.
- Tes antrean SQL meliputi jadwal mingguan, Vault kosong, respons 2xx, kedaluwarsa tiga menit, kategori yang dinonaktifkan saat menunggu, dan exception saat pengiriman. Pemeriksaan Template juga menolak 16 digit yang bercampur titik dan garis miring.
- Tangkapan Atur memperlihatkan dokumen lama belum tampil dengan pengaturan kategori sebagai nilai awal. Tes juga memeriksa data saat menekan **Terbitkan**. [Atur 360](qa-screenshot/p24/dokumen-belum-tayang-360.png) · [Atur 1280](qa-screenshot/p24/dokumen-belum-tayang-1280.png)
- P24 dan P15b lulus 12 skenario di Chromium 360/1280 dan WebKit 360, dengan 30 dokumen tambahan di Panduan. Tes P15b berpindah halaman dan menggulir ke status tanpa memakai kolom cari.
- Jalur ketik asli P11l mereproduksi Jumlah 1. Jejak fokus menunjukkan dua nol masuk ke dialog yang masih menutup. Setelah tes menunggu dialog lepas dari halaman, jalur ketik asli lulus 3/3 di Chromium 1280. Typecheck, lint, unit, dan build lulus.
