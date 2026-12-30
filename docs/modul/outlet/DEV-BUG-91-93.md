# DEV BUG-91–93 · Bilah galat dan foto Faktur Outlet

## Ringkasan

Perubahan dibatasi pada Faktur Pembelian Outlet. Komponen bersama `PesanInduk`, `FotoNota`, dan `GaleriNota` tidak diubah, sehingga pemakai Faktur CK tetap memakai perilaku sebelumnya.

## Perubahan per kartu

- **BUG-91** (`cb506707`) membungkus pesan galat pada ringkasan `BilahAksi` dengan lebar minimum nol dan `wrap-anywhere`. Pesan tetap satu kali di bilah bawah dan dapat membungkus pada lebar 360 px. Alur simpan tetap memakai `permintaan` yang sama setelah galat, sehingga klik ulang tidak membuat faktur ganda dan isian tetap berada di state formulir.
- **BUG-92** (`16c9eb9f`) mengunggah foto satu per satu. Saat salah satu foto gagal, foto yang sudah berhasil masuk ke isian dan berkas yang tersisa disimpan untuk tombol `Coba lagi`. Pemilih radio Nota dan pemilih berkas yang dibatalkan tidak mengubah state foto. Label kontrol foto tetap mengikuti `FotoNota` dari acuan.
- **BUG-93** (`d6d77057`) menambah tes ganti foto gagal. Implementasi BUG-92 mempertahankan foto lama saat ganti gagal dan memakai berkas yang sama ketika `Coba lagi` ditekan.

## Wilayah yang diperiksa

- Pemanggil Faktur Outlet di `formulir.tsx` dan `nota.tsx`.
- Pemakai `PesanInduk`, `GalatMuat`, `FotoNota`, dan `GaleriNota` di modul lain.
- Regresi `tests/p176d-faktur-outlet.spec.ts`.

Tidak ada perubahan aturan faktur, hak akses, bucket, migrasi, atau penyimpanan foto. Tidak ada paket baru.

## Contoh pola yang ditiru

- Bilah galat tetap memakai `PesanInduk` di `BilahAksi` seperti formulir Faktur Outlet yang sudah ada.
- Pratinjau, kontrol kamera, pilih foto, ganti, dan hapus tetap memakai `FotoNota`/`GaleriNota` yang menjadi acuan P176-D2.

## Sisa untuk PM

- Tangkapan baru 360/1280 terang/gelap dan uji browser penuh belum dapat dibuat karena `pnpm` tidak tersedia di lingkungan ini.
- Kamera asli, iPhone asli, layanan AI sungguhan, Staging, dan login Google belum diuji.
