# DEV P8h1 · Filter Status dan kop kartu resep

| Menu | Status di daftar |
| --- | --- |
| Penjualan | Filter dan lencana tabel sudah ada. Hitungan diteruskan dari baris yang cocok dengan pencarian, periode, dan Pembeli, sebelum filter Status dan pagination. |
| Pembeli | Filter, hitungan, dan lencana tabel sudah tersedia dari `DaftarInduk`. |
| Acuan Packing | Filter Aktif dan Nonaktif ditambahkan. Hitungan mengikuti pencarian, dan perubahan filter mengembalikan daftar ke halaman pertama. |
| Acuan Produksi | Kolom Versi aktif dan Draf sudah menampilkan lencana masing-masing. Daftar tidak memiliki kolom Status tersendiri. |

Kartu resep memakai `KopCetak` Snara Food pada tampilan dan media cetak. Versi dan tanggal berlaku berada di bawah kop.

## Revisi Owner 29 Nov

- PRD 195–196 mengatur takaran 1 batch dan satu baris per varian Kemasan jual. Catatan penyusutan tetap dicetak per bahan yang menyusut.
- PRD 197 menambahkan Hapus di mode Ubah pada Acuan Packing tersimpan. Mode Lihat dan Ubah memakai dialog serta aturan pemakaian yang sama. Hapus tetap untuk Owner dan Manager.
- Cetak tersedia di mode Lihat pada Acuan Packing tersimpan bagi pengguna yang bisa membukanya. Kartu resep dan cetak Acuan Packing berbagi lembar A4, kop, dan kaki cetakan. Komposisi Acuan Packing dicetak per bahan, tanpa harga atau Kirim ke WA.
- Inventory membuka Cetak dari kepala detail. Modal packing tetap tampil sekali di kartu ringkasan.

## Acuan tata letak revisi 2

| Bagian | Layar contoh |
| --- | --- |
| Bilah Acuan Packing | Bilah Rencana Produksi (`form-rencana.tsx`) dan Log Produksi (`form-log.tsx`). Seperti Void, Hapus menjadi tombol pertama dalam kelompok di sisi kanan laptop. Bilah Acuan tetap memakai susunan dua kolom di HP. |
| Cetak di kepala detail Inventory | Pratinjau Kartu Resep Acuan Produksi. Baris Kembali dan Cetak memakai susunan yang sama, dengan tautan di kiri dan tombol di kanan. |
| Layar Cetak Acuan Packing | Pratinjau Kartu Resep Acuan Produksi. Keduanya memakai `LembarCetakAcuan` untuk kop, tombol Cetak, format A4, dan kaki cetakan. |

## Revisi 3 · stabilitas tes WebKit

Skenario Owner di P8a dibagi menjadi enam tes mandiri. Cakupannya meliputi simpan Packing dan pemilih kemasan, tata letak Acuan Produksi, simpan draf dan riwayat aktivasi, cetak resep tanpa modal, pengelolaan kategori dan draf Sub Produk, serta aktivasi versi pertama dan hapus produk. Setiap tes memulai sesi, tab, dan data contoh sendiri. Tes cetak menyiapkan versi aktif dengan catatan lewat layar.

Ke-23 titik pemeriksaan aksesibilitas tema terang dan gelap tetap diuji. Batas waktu tetap 120 detik per tes.
