# QA P8g2 · Rencana Produksi

| Kriteria | Bukti |
| --- | --- |
| Form layar 2a | Tes mengisi 30 botol dan 10 pouch, memeriksa sisa 2.000 g dan kebutuhan 40 label, serta menolak isi kemasan di atas hasil standar. Sub Produk tidak memiliki varian packing. [360](qa-screenshot/p8g2/rencana-360.png) · [1280](qa-screenshot/p8g2/rencana-1280.png) |
| Log dari Rencana | Packing pertama menampilkan jumlah 30 dan 10. Tes melanjutkan dengan jumlah aktual yang berbeda. |
| Cetak layar 2b | Tes memeriksa baris varian, kelompok bahan, tanda tangan, ketiadaan harga, serta PDF contoh satu halaman A4 tegak. [Tampilan cetak](qa-screenshot/p8g2/rencana-cetak.png) |
| Input angka | Form Rencana dan Log memakai komponen bersama. Isian jumlah kemasan menerima bilangan bulat. |

Tangkapan rincian menampilkan [packing 360](qa-screenshot/p8g2/packing-360.png), [packing 1280](qa-screenshot/p8g2/packing-1280.png), [kebutuhan bahan 360](qa-screenshot/p8g2/kebutuhan-360.png), dan [kebutuhan bahan 1280](qa-screenshot/p8g2/kebutuhan-1280.png).

Printer fisik, Staging, WebKit, dan CI belum diperiksa.

Typecheck, lint, unit test, build, dan empat skenario Chromium lulus di jalur 2. Dua skenario berjalan pada 360 px dan dua pada 1280 px.

## Revisi PRD 193–194

- Alur P8b di spec `tests/p8b-produksi.spec.ts` juga menguji P8g2. Tes memeriksa foto wajib untuk kemasan gagal dan hasil terbuang, batas tiga foto, penghapusan pratinjau, dan kompresi dari 2.000 × 1.000 menjadi JPEG 1.600 × 800. [Form HP](qa-screenshot/p8g2/foto-qc-360.png) · [Form laptop](qa-screenshot/p8g2/foto-qc-1280.png)
- Tes memeriksa foto tersimpan pada detail, jumlah foto pada cetakan, dan baris terpisah untuk nama varian serta jumlah masuk stok di Ringkasan Tahap. [Detail HP](qa-screenshot/p8g2/foto-qc-detail-360.png) · [Detail laptop](qa-screenshot/p8g2/foto-qc-detail-1280.png)
- Tes mengukur bahwa pemilih ukuran halaman dan tombol berikutnya berada pada satu baris di daftar Log pada 360 px.
- Kamera dan galeri perangkat fisik belum diuji.

Revisi lulus typecheck, lint, unit, build, dan empat skenario Chromium pada 360 dan 1280 px di jalur 2.
