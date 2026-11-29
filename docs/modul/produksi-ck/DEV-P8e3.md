# P8e3 · Isian angka dan grafik Beranda CK

- `_bersama/format-isian-angka.ts` mengelompokkan ulang bagian bulat per tiga digit tanpa mengonversinya ke `Number`. Koma dan digit pecahan dipertahankan. Posisi kursor dihitung dari digit dan koma yang ada setelah kursor, sehingga titik baru tidak menggeser posisi edit ke akhir. Saat hanya titik yang terhapus, titik muncul lagi dan kursor melewatinya sesuai arah penghapusan.
- `_bersama/input-angka.tsx` menyambungkan pemformat ke isian teks. Opsi Rupiah dan batas desimal tersedia untuk pemanggil. Pemanggil tetap memiliki pemeriksaan nilai bisnis.
- Bahan Baku dan Penjualan ke Outlet memakai pemformat lewat pembungkus `bahan-baku/angka.tsx`, yang tetap menyimpan nilai dengan titik desimal. PO/Faktur dan Opname/Terbuang memakai `InputAngka` langsung dengan nilai berformat Indonesia. Supplier tidak memiliki isian berkelompok yang perlu dialihkan.
- Beranda CK memulai pemuatan modul grafik Pembelian saat kartu dirender. Sebelumnya callback 1.500 ms harus berjalan sebelum impor grafik itu dimulai. Modul tetap dimuat terpisah. Grafik tetap memakai data contoh yang sudah tersedia dari bundel dan dua grafik di bawahnya mempertahankan jadwal muat semula.
- Kerangka Pembelian memakai kartu dan rasio 16:9 yang sama dengan grafik. Judul dan deskripsinya muncul saat modul masih dimuat.

## Jalur isian angka di wilayah agen lain

| Wilayah | Pemanggil untuk dialihkan |
| --- | --- |
| C#1 | `acuan-produksi/form.tsx`, fungsi `Angka` yang dipakai form Acuan Produksi dan `acuan-packing/page.tsx`. Isian **Kemasan jual** pada gambar 06 memakai fungsi ini. |
| C#2 | `rencana-produksi/tampilan.tsx`, fungsi `Angka` yang dipakai Rencana dan Log. Pemformat lokal `ketikJumlah` berada di `log-produksi/sesi.ts`. |

## Pagination

`_bersama/pagination.tsx` dipakai semua menu daftar melalui `TabelCK`, daftar PO/Faktur, atau tabel Daftar Stok/Opname/Terbuang. Ukuran dan pilihan baris mengikuti pola fase 1. Bilah berada setelah pembungkus tabel sehingga tidak ikut tergulir mendatar. Opsi 25, 50, 75, dan 100 tetap tersedia. Penggantian ukuran mengembalikan daftar ke halaman pertama. Pagination dalam **detail dokumen** tetap mengikuti U22.
