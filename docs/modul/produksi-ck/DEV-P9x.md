# DEV P9x — Dialog Void dan Hapus

`DialogVoid` dan `DialogHapus` mengikuti struktur AlertDialog di versi awal `stok-opname/konfirmasi-stok.tsx:29–83`. Keduanya memakai lebar dan footer bawaan. Alasan Void memakai `FieldLabel` dan `Textarea` tiga baris. Aksi merah menunggu alasan berisi teks. Untuk Hapus tertolak, hanya tombol Batal dan tautan yang tersedia.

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
| Acuan Produksi | `acuan-produksi/page.tsx:195–232` | Hapus draf dan Hapus produk |
| Acuan Packing | `acuan-packing/page.tsx:212–224` | Hapus, termasuk mode tertolak |

`ck_hapus_bahan` mengembalikan ID barang untuk pemakaian stok. Inventori Stok membaca ID tersebut di `?stok=`. Jumlah memakai format Indonesia dan satuan dasar dari daftar Bahan Baku. PO dan Faktur memakai ID dokumen di `?id=`.

`apps/web/dialog-seragam.test.mjs` ikut perintah `pnpm test` yang sudah dijalankan CI. Tes memeriksa label atau nama isian Alasan Void dan judul konfirmasi Hapus atau Void di luar komponen bersama.

## Sisa untuk PM

- Integrasikan penyimpanan alasan Void Rencana ke skema fase 2 bersama penyimpanan Rencana. Saat ini alasannya tersimpan di data contoh.
- Konfirmasi cakupan keputusan 3 B untuk Acuan Produksi. Dialog Hapus tertolak dari RPC hanya menampilkan pesan, tautan dan Batal. Alur lokal Nonaktifkan untuk produk Acuan yang sudah dipakai masih mengikuti PRD 178.
- Izin untuk menyesuaikan tes lama. `tests/p9t-konfirmasi-di-daftar.spec.ts:96,114–126` dan `tests/p9t-konfirmasi-di-daftar-a.spec.ts:242,262–265` masih memakai peran atau judul dialog lama. `tests/p8a-acuan.spec.ts:398,487,536` dan `tests/p8h1-filter-cetak.spec.ts:144–147` juga memeriksa lokasi atau label lama. `tests/p8b-produksi.spec.ts:598,630` perlu mengisi alasan sebelum konfirmasi Void Rencana.
