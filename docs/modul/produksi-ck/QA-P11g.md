# QA P11g · Cabut penanda prototipe CK

| Cek | Hasil |
| --- | --- |
| Penjaga sumber CK | Lulus. Tidak ada berkas atau impor `contoh` dan `contoh-kelompok`, deklarasi lencana, ataupun penanda `[Contoh]` di sumber layar. |
| Delapan layar CK | Lulus di Chromium 360 dan 1280 dengan Supabase jalur 1. Beranda, Acuan Produksi, Acuan Packing, Rencana, Log, Penjualan, Harga Produk, dan Inventori Stok selesai memuat tanpa penanda prototipe. |
| Kompilasi dan unit | Typecheck, lint, unit dan build lulus. Lint mencatat satu peringatan lama di tes P8g3. Tiga tes hitungan P8b yang adaptornya dipindah juga lulus. |
| Tangkapan terang | [Tangkapan 360 dan 1280](qa-screenshot/p11g/) untuk layar daftar yang berubah dan Beranda. |

Penyimpanan data uji terjadi di Supabase lokal. Login Google, peninjauan Staging, dan uji di iPhone fisik belum dilakukan.

## Regresi penuh

Putaran tiga proyek di jalur 1 mencatat 687 lulus, 41 dilewati sesuai konfigurasi, 6 gagal, dan 1 tidak berjalan. Tes area khusus build tanpa alamat aplikasi lama mengikuti pemisahan CI.

- P7f menolak port jalur 1 sebelum tes sempat membuka halaman pada percobaan awal. Daftar port fixture disamakan dengan spec CK lain. Kedua kasus, termasuk Void Faktur dan Opname pada baris 127, lulus di ketiga proyek.
- Tiga kegagalan penjaga P11g dan satu skenario yang tidak berjalan terkait penutupan halaman saat respons masih diproses. Penjaga sekarang menunggu tabel siap dan menunggu intersepsi respons selesai sebelum halaman ditutup. Pengulangan final lulus 54/54 pada tiga proyek, dua kali per skenario, dengan database yang sudah terisi ratusan baris uji.
- P8c di Chromium 1280 sempat mengukur saat detail Faktur masih memuat. Kasus lulus pada ulangan tanpa mengubah tes atau aplikasi.
- Dua kasus P9z berhenti saat form Bahan Baku belum siap pada database yang menampung 718 bahan dan 808 satuan dari beberapa putaran. Setelah reset fixture, P9z lulus 6/6 di tiga proyek tanpa perubahan pada P9z.
- Semua kasus yang gagal atau belum berjalan sudah lulus pada verifikasi terfokus. Suite penuh belum lulus dalam satu putaran.

## Sesudah rebase P11d

Basis `6e749e4` membawa isolasi tanggal Rencana antar-skenario P8b. Resolusi konflik mempertahankan logika itu dan memuat data uji dari `tests/p11g-produksi-data.ts`. Tes P8b memastikan lencana tidak muncul.

Typecheck, lint, unit, dan build lulus. Kedua spec P11g dan P8b lulus 22/22 di Chromium 360 dan WebKit 360 dengan tiga worker.
