# BUG-78 · Halaman kosong Inventori Stok dan rincian Stok Opname CK belum mengikuti UI Hub

**Tujuan:** tabel tanpa isi di Central Kitchen tampil sama dengan menu lain, sehingga pengguna tahu apakah datanya memang belum ada atau hanya tidak cocok dengan saringan.

Status: **Tampungan**, dikerjakan bersama paket revisi berikutnya (Owner 23 Des 2026, 105 A). Ditemukan saat meninjau mockup Inventory Outlet. Bukan penghalang.

## Cara melihat
1. Central Kitchen, menu **Inventori Stok**: cari kata yang tidak ada.
2. Central Kitchen, **Stok Opname**, buka rincian opname: cari atau saring sampai tidak ada baris.

## Yang terlihat
Hanya tulisan "Data kosong." tanpa ilustrasi, penjelasan, atau tombol. Ditemukan dari kode, belum dicoba di Staging.

## Hasil diminta
- Pakai komponen `IsiTabelKosong` sesuai Hub (`docs/panduan/design-system/index.html`, bagian "Keadaan kosong").
- Belum ada data: ilustrasi, judul singkat, dan satu kalimat penjelas.
- Pencarian atau saringan tanpa hasil: "Tidak ada hasil yang cocok" dan tombol "Hapus pencarian dan filter" yang berfungsi.
- Isi berada di tengah area tabel yang terlihat, juga saat tabel digeser di HP.

## Acuan kode
- `apps/web/app/central-kitchen/inventori-stok/tampilan.tsx`, sekitar baris 295.
- `apps/web/app/central-kitchen/stok-opname/rincian-opname.tsx`, baris 90.
- Komponen: `apps/web/app/central-kitchen/_bersama/tabel.tsx`, `IsiTabelKosong`.
- Contoh gambar: `docs/modul/hrd/qa-screenshot/p99/broadcast-kosong-1280-terang.png` dan `broadcast-kosong-360-terang.png`.

## Cara uji Owner
Di laptop dan HP, cari kata yang tidak ada di kedua layar. Muncul ilustrasi dan tombol "Hapus pencarian dan filter"; setelah ditekan, daftar tampil lagi.
