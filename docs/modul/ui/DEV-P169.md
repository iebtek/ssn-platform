# DEV P169 · Saringan, Kolom, dan Cari

## Hasil

- Tombol filter dan Kolom pada CK, gaya tabel, Inventori Stok Outlet, dan Lapor Kerusakan memakai tinggi 36 px, ikon dan gaya kontrol bersama.
- Salinan `purchase-order/filter.tsx` dan `inventori-stok/filter.tsx` diarahkan ke `ProductFilter` bersama.
- Kotak Cari manual dan popup memakai `KotakCari` dengan tinggi 36 px dan satu ikon kaca pembesar.
- Baris pilihan di panel filter menjadi 34 px tanpa jarak tambahan. Asersi P166 diubah dari 36 menjadi 34.
- Design Hub `filter-pagination.html` mencatat `KotakCari` dan jarak baris panel 34 px.

## Berkas yang diperiksa

`_bersama/{filter,bilah-filter,dokumen,isian}.tsx`, `purchase-order/{filter,isian-pembelian}.tsx`, `inventori-stok/{filter,page}.tsx`, `stok-opname/{isian-stok,layar}.tsx`, `acuan-produksi/{form,page}.tsx`, `rencana-produksi/{atur-pilihan,page}.tsx`, `penjualan-ke-outlet/page.tsx`, `gaya/{table-filter,stock-table}.tsx`, `outlet/{bahan-baku/page.tsx,bahan-baku/pilih-barang-ck.tsx,daftar-outlet/page.tsx,inventori-stok/{page,kolom}.tsx,lapor-kerusakan/page.tsx,master-resep/page.tsx,produk-ekstra/page.tsx,produk-paket/{page,isi}.tsx,produk-utama/{page,ekstra}.tsx}`, dan `tests/p166-revisi-tampilan.spec.ts`.

## Pola yang ditiru

- Bilah dan panel mengikuti `apps/web/app/central-kitchen/_bersama/bilah-filter.tsx`, `filter.tsx`, serta halaman `docs/panduan/design-system/filter-pagination.html`.
- Kotak Cari manual dibuat sebagai pembungkus tipis karena `BilahFilter` hanya mencakup input yang berada di `TabelCK`. Perilaku nilai dan callback input tetap diteruskan ke `Input`.

## Commit per butir

1. `2922587d` · tombol Saringan dan Kolom.
2. `c0e519e4` · semua kotak Cari manual dan popup.
3. `963f5358` · jarak baris panel dan asersi P166.
4. `fb55a50a` · dokumen dan Design Hub.
5. `9c628098` · jarak grup panel menjadi 0 px.

## Koreksi 1 · `3436c279`

- Inventori Stok Outlet memakai `ProductFilter` untuk Status, dengan varian Menipis untuk label Di bawah Min. Panel Outlet pada Lapor Kerusakan, panel Status, dan panel filter peraga memakai langkah baris 34 px.
- Tombol Kolom Inventori CK menyamai ukuran dan ikon tombol Kolom Outlet. Tombol Tanpa nota, Reset pada bilah dokumen pembelian, dan Metode bayar kosong setinggi 36 px.
- Kelas lebar `KotakCari` berlaku pada pembungkus flex. Kelas latar input dipertahankan pada dua pemakai yang membutuhkannya.
- Tes P169 mengukur kontrol setelah panel atau dialog selesai bergerak. Bukti Chromium ditulis ke folder QA hanya dengan `SSN_TANGKAPAN=1`.

## Catatan

Tidak ada paket baru, perubahan aturan bisnis, database, hak akses, atau alur layar.

## Tambahan Owner 27 Des · warna pilihan Status

- Daftar Outlet memakai satu peta untuk `BadgeStatusOutlet` dan saringan. Master Resep serta tiga daftar Produk memakai peta `StatusTerbit` bersama. Warna pilihan mengikuti label tabel, termasuk warna netral untuk Terjadwal, Tidak tampil, dan Belum diterapkan.
- Pengantaran Barang dan Seblak Berkah memakai ulang peta label tabel. Design Hub mencatat aturan pemakaian peta warna yang sama.
