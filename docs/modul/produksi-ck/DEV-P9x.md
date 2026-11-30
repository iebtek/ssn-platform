# DEV P9x — Dialog Void dan Hapus

`DialogVoid` dan `DialogHapus` mengikuti struktur AlertDialog di versi awal `stok-opname/konfirmasi-stok.tsx:29–83`. Keduanya memakai lebar dan footer bawaan. Alasan Void memakai `FieldLabel` dan `Textarea` tiga baris. Aksi Void menunggu alasan berisi teks. Tombol konfirmasi merah memakai warna terang dan gelap dari tombol Hapus Draf PO pada versi awal `purchase-order/isian-pembelian.tsx:780`. Untuk Bahan Baku dan master lain di `_bersama/induk.tsx`, mode tertolak menampilkan pemakaian, tautan yang sesuai dan tombol Batal. Acuan Produksi memakai slot `tindakanTertolak` untuk menawarkan Nonaktifkan selama produk masih aktif, sesuai PRD 178. Riwayat versi tetap bisa dibuka setelah produk dinonaktifkan.

## Audit pemakai

Jalur aplikasi relatif ke `apps/web/app/central-kitchen/`. Nomor baris mengacu pada versi sebelum P9x.

| Menu atau pemakai | Berkas dan baris lama | Penggantian |
| --- | --- | --- |
| Purchase Order dan Faktur Pembelian | `purchase-order/isian-pembelian.tsx:626–786` | Void, Hapus draf |
| Penjualan ke Outlet | `penjualan-ke-outlet/page.tsx:302–334` | Void, Hapus draf |
| Log Produksi | `log-produksi/form-log.tsx:490–509` | Void |
| Rencana Produksi | `rencana-produksi/form-rencana.tsx:173–182` | Void dengan alasan tersimpan pada baris contoh yang dibatalkan |
| Stok Opname dan Stok Terbuang | `stok-opname/konfirmasi-stok.tsx:29–86` | Void, Hapus draf |
| Contoh gaya CK | `_bersama/dokumen.tsx:174–190` | Void |
| Bahan Baku, Supplier, dan Data Pembeli | `_bersama/induk.tsx:342–379` | Hapus, termasuk mode tertolak |
| Kategori bahan, kategori produk, dan satuan kemasan | `_bersama/atur-kategori.tsx:117–139` | Hapus |
| Acuan Produksi | `acuan-produksi/page.tsx:195–232` | Hapus draf dan Hapus produk, termasuk penolakan dan tindakan Nonaktifkan |
| Acuan Packing | `acuan-packing/page.tsx:212–224` | Hapus, termasuk mode tertolak |

`ck_hapus_bahan` mengembalikan ID barang untuk pemakaian stok. Inventori Stok membaca ID tersebut di `?stok=`. Jumlah memakai format Indonesia dan satuan dasar dari daftar Bahan Baku. PO dan Faktur memakai ID dokumen di `?id=`.

`apps/web/dialog-seragam.test.mjs` ikut perintah `pnpm test` yang sudah dijalankan CI. Tes memeriksa label atau nama isian Alasan Void dan judul konfirmasi Hapus atau Void di luar komponen bersama.

## Tes lama yang disesuaikan

| Berkas | Penyesuaian |
| --- | --- |
| `tests/p9t-konfirmasi-di-daftar.spec.ts` | Menemukan konfirmasi Hapus dan Void PO/Faktur melalui peran dan judul lengkap dialog. |
| `tests/p9t-konfirmasi-di-daftar-a.spec.ts` | Menemukan konfirmasi Hapus produk Acuan terpisah dari pemilih bahan. |
| `tests/p8a-acuan.spec.ts` | Memilih dialog Hapus kategori, produk dan packing, pesan penolakan pemakaian, serta tombol Batal di dialog packing. |
| `tests/p8h1-filter-cetak.spec.ts` | Memilih dialog Hapus Acuan Packing berdasarkan judul dan peran baru, lalu kembali ke form lewat Batal. |
| `tests/p8b-produksi.spec.ts` | Mengisi Alasan Void pada dua konfirmasi Rencana. Pemeriksaan status sesudah Void tetap berlaku pada tema terang dan gelap. |
| `tests/p9y-void-log-rencana.spec.ts` | Mengisi alasan saat membatalkan sebagian atau seluruh rencana dan memeriksa tombol konfirmasi nonaktif saat alasan kosong. |

Setelah rebase ke `10dfc1e`, DialogVoid menampilkan nama produk yang akan dibatalkan dan yang sudah dimasak sesuai P9y. Hanya baris yang dibatalkan mendapat alasan. Bila semua produk sudah dimasak, tombol Void hilang. Tes P9x memeriksa pesan jumlah produk setelah pembatalan sebagian.

## Sisa untuk PM

- Integrasikan penyimpanan alasan Void Rencana ke skema fase 2 bersama penyimpanan Rencana. Saat ini alasannya tersimpan di data contoh.
