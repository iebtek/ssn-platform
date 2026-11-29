# P8e3 · Isian angka dan grafik Beranda CK

- `_bersama/format-isian-angka.ts` mengelompokkan ulang bagian bulat per tiga digit tanpa mengonversinya ke `Number`. Koma dan digit pecahan dipertahankan. Posisi kursor dihitung dari digit dan koma yang ada setelah kursor, sehingga titik baru tidak menggeser posisi edit ke akhir. Saat hanya titik yang terhapus, titik muncul lagi dan kursor melewatinya sesuai arah penghapusan.
- `_bersama/input-angka.tsx` menyambungkan pemformat ke isian teks. Opsi Rupiah dan batas desimal tersedia untuk pemanggil. Pemanggil tetap memiliki pemeriksaan nilai bisnis.
- Beranda CK memulai pemuatan modul grafik Pembelian saat kartu dirender. Sebelumnya callback 1.500 ms harus berjalan sebelum impor grafik itu dimulai. Modul tetap dimuat terpisah. Grafik tetap memakai data contoh yang sudah tersedia dari bundel dan dua grafik di bawahnya mempertahankan jadwal muat semula.
- Kerangka Pembelian memakai kartu dan rasio 16:9 yang sama dengan grafik. Judul dan deskripsinya muncul saat modul masih dimuat.

## Jalur isian angka di wilayah agen lain

| Wilayah | Pemanggil untuk dialihkan |
| --- | --- |
| C#1 | `acuan-produksi/form.tsx`, fungsi `Angka` yang dipakai form Acuan Produksi dan `acuan-packing/page.tsx`. Isian **Kemasan jual** pada gambar 06 memakai fungsi ini. |
| C#2 | `rencana-produksi/tampilan.tsx`, fungsi `Angka` yang dipakai Rencana dan Log. Pemformat lokal `ketikJumlah` berada di `log-produksi/sesi.ts`. |

Di luar wilayah berkas C#3 yang tercantum di brief, ada pemformat pada `bahan-baku/angka.tsx` (juga dipakai Penjualan ke Outlet), `purchase-order/pembelian.tsx` (juga dipakai Faktur), serta `daftar-stok/tampilan.tsx` dan dua pemanggilnya di `stok-opname/layar.tsx` (juga dipakai Stok Terbuang). Pengalihan berkas ini menunggu konfirmasi PM. Isian di Contoh Komponen CK sudah memakai isian bersama melalui `JumlahSatuan`.
