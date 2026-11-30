# QA P9x — Dialog Void dan Hapus

Pengujian memakai Supabase lokal jalur 2 dan data fiktif. Kelima skenario P9x lulus di Chromium 360 dan 1280 (10/10).

| Kriteria | Bukti |
| --- | --- |
| Semua popup Void dan Hapus memakai komponen bersama | [Audit pemakai](DEV-P9x.md), tes penjaga `apps/web/dialog-seragam.test.mjs` dalam `pnpm test` |
| Alasan Void benar-benar tiga baris, tombol nonaktif saat kosong atau hanya berisi spasi | `p9x-dialog-seragam.spec.ts` memeriksa atribut, gaya, dan keadaan tombol di PO, Penjualan, Log, dan Stok Opname |
| Lebar dialog Void seragam | Tes yang sama mengukur selisih antar empat menu, batas 1 px |
| Hapus tertolak menjelaskan pemakaian dan membuka Detail Stok | Tes memakai RPC lokal, melihat “Stok masih 1 Galon”, lalu mengikuti tautan sampai heading Detail Stok dan nama bahan uji |
| PO dan Faktur Draf dirujuk dengan nomor dan ID dokumen yang sesuai | Tes membuat kedua dokumen, meminta Hapus supplier yang dipakai, dan memeriksa kedua tautan |
| Void Rencana meminta alasan dan mempertahankan baris yang sudah dimasak | Tes memakai contoh 1/3, mengisi alasan sebelum konfirmasi, lalu memeriksa hasil 1/1 |
| Penolakan Hapus Acuan Produksi mengikuti PRD 178 | Tes memeriksa tawaran Nonaktifkan, riwayat versi sesudah konfirmasi, serta tombol Batal saat produk sudah nonaktif. |
| Typecheck, lint, unit, dan build | Lolos. Lint masih melaporkan satu peringatan lama pada `tests/p8g3-kelompok-wa.spec.ts` |

## Regresi Chromium 360

- P9t lulus di kedua berkas, termasuk cek Batal, posisi gulir, perubahan status dan penghapusan dari daftar. P7k lulus di 360 dan 1280 setelah perbaikan Escape pada konfirmasi Hapus kategori.
- Pemeriksaan aksesibilitas P8a menemukan kontras 3,85:1 pada teks tombol Hapus kategori di tema terang. Setelah memakai warna Hapus Draf PO, pemeriksaan aksesibilitas P8a lulus ulang pada tema terang dan gelap di Chromium 360 dan 1280. Pada build akhir, keempat berkas yang pencarinya disesuaikan dijalankan bersama di Chromium 360. Seluruh 25 skenario lulus. [Daftar penyesuaian tes](DEV-P9x.md#tes-lama-yang-disesuaikan).

## Regresi setelah integrasi P9y dan P9z

Pada alur P8b, penguji mengisi alasan saat membatalkan satu produk dari tiga dan saat membatalkan seluruh rencana. P9y juga memeriksa isi dialog per produk, status Berjalan setelah Void sebagian, dan tombol Void yang hilang setelah semua produk tersisa sudah dimasak.

Seluruh 46 regresi browser lulus di jalur 2, yaitu 23 pada Chromium 360 dan 23 pada Chromium 1280. Cakupannya P8b (terang dan gelap), P9y, P9z, P9x, kedua spec P9t, dan keseragaman daftar. Pengambilan gambar Void Rencana sebagian juga lulus di kedua lebar. Seluruh 425 cek SQL lulus, termasuk delapan cek Bahan Baku P9z. Typecheck, lint, tes unit, dan build lulus.

## Tangkapan layar

| Dialog | 360 px | 1280 px |
| --- | --- | --- |
| Void PO | [Gambar](qa-screenshot/p9x/void-po-360.png) | [Gambar](qa-screenshot/p9x/void-po-1280.png) |
| Void Penjualan | [Gambar](qa-screenshot/p9x/void-penjualan-360.png) | [Gambar](qa-screenshot/p9x/void-penjualan-1280.png) |
| Void Log | [Gambar](qa-screenshot/p9x/void-log-360.png) | [Gambar](qa-screenshot/p9x/void-log-1280.png) |
| Void Rencana sebagian | [Gambar](qa-screenshot/p9x/void-rencana-sebagian-360.png) | [Gambar](qa-screenshot/p9x/void-rencana-sebagian-1280.png) |
| Void Stok Opname | [Gambar](qa-screenshot/p9x/void-opname-360.png) | [Gambar](qa-screenshot/p9x/void-opname-1280.png) |
| Hapus bahan tertolak | [Gambar](qa-screenshot/p9x/hapus-ditolak-360.png) | [Gambar](qa-screenshot/p9x/hapus-ditolak-1280.png) |
| Hapus Acuan Produksi yang pernah dipakai | [Gambar](qa-screenshot/p9x/hapus-acuan-tertolak-360.png) | [Gambar](qa-screenshot/p9x/hapus-acuan-tertolak-1280.png) |

## Belum diuji

WebKit, perangkat fisik, dan pratinjau Cloudflare belum diperiksa.
