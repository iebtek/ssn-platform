# DEV P103 · Laporan Pembayaran

## 1. Tombol coba lagi

Kepala daftar mengikuti Purchase Order di `central-kitchen/purchase-order/daftar.tsx`. Judul dan deskripsi berada di kiri, tombol `Button` di kanan dan turun saat ruang sempit. Tombol muncul jika peran boleh mencoba lagi dan setidaknya satu pembayaran dari laporan berstatus `gagal` serta belum dibatalkan. Pemeriksaan memakai cakupan yang sama dengan tombol sebelumnya, yaitu seluruh hasil dari server sebelum filter layar. Dialog dan cara pengiriman memakai alur yang sudah ada.

## 2. Faktur terkait dan Kembali

- Fungsi `fin_laporan_pembayaran()` menambah `faktur_rincian` berisi pasangan ID dan nomor yang diurutkan menurut nomor. `faktur` tetap berupa daftar nomor agar versi lama laporan tetap bisa membaca respons dan pencarian tetap berjalan. Fungsi memakai `boleh_buka_ck()` untuk menentukan apakah ID Faktur boleh dikirim ke pembaca laporan.
- Pengecualian yang dikonfirmasi PM untuk keputusan Owner 16 Des: khusus **kolom Faktur di Laporan Pembayaran**, satu Faktur tampil sebagai tautan nomor. Beberapa Faktur memakai `Popover` dan `Button` seperti sel informasi di Jadwal › Pola kerja mingguan (`head-office/jadwal/tabel-pola.tsx`). Tautan mengikuti gaya nomor Faktur di Pembayaran Supplier. Saat respons hanya berisi nomor, nomor tampil sebagai teks biasa. Contoh ini dicatat sebagai [draf di Design hub](../../panduan/design-system/tabel.html#draf-faktur-laporan-pembayaran).
- Kembali memakai pola parameter alamat seperti Laporan Pembayaran (`nomor`) dan daftar Purchase Order (`status` berulang). Tautan Faktur memakai `asal=bayar` dan membawa parameter laporan berisi pencarian, rentang, Supplier, Metode, Wallet, dan nomor halaman. Kembali menyusun alamat Laporan Pembayaran dari parameter tersebut. Opsi jumlah baris mengikuti pengaturan awal `TabelCK` (25) saat halaman dibuka kembali.
- Perubahan di `purchase-order/pembelian.tsx` hanya membaca penanda laporan pada Faktur yang dibuka dengan `asal=bayar` untuk tujuan dan label tautan Kembali. Tautan dari Pembayaran Supplier tetap memakai `asal=bayar` tanpa penanda laporan dan kembali ke Pembayaran Supplier.

| Peran | Laporan Pembayaran | Baca Faktur CK | Tautan Faktur di laporan | Coba lagi semua |
| --- | --- | --- | --- | --- |
| Owner | Ya | Ya | Ya | Saat ada Gagal aktif |
| Manager | Ya | Ya | Ya | Saat ada Gagal aktif |
| Finance | Ya | Ya | Ya | Saat ada Gagal aktif |
| Purchasing | Ya | Ya | Ya | Tidak |
| Inventory | Tidak | Ya | — | — |
| HRD, Logistik, Crew | Tidak | Tidak | — | — |

Sumber hak akses adalah `fin_laporan_pembayaran()`, tampilan `ck_faktur` dan fungsi `boleh_buka_ck()`. Bukti uji dibedakan menurut pemeriksaan kode, SQL, dan browser di [QA-P103.md](QA-P103.md).

## Sisa untuk PM

Peninjau kedua dan CI cabang menjadi syarat sebelum penggabungan. Uji Staging dan HP fisik mengikuti alur Owner.
