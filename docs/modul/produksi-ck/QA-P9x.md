# QA P9x — Dialog Void dan Hapus

Pengujian memakai Supabase lokal jalur 2 dan data fiktif. Spec P9x lulus 4/4 di Chromium 360 dan 4/4 di Chromium 1280.

| Kriteria | Bukti |
| --- | --- |
| Semua popup Void dan Hapus memakai komponen bersama | [Audit pemakai](DEV-P9x.md), tes penjaga `apps/web/dialog-seragam.test.mjs` dalam `pnpm test` |
| Alasan Void benar-benar tiga baris, tombol nonaktif saat kosong atau hanya berisi spasi | `p9x-dialog-seragam.spec.ts` memeriksa atribut, gaya, dan keadaan tombol di PO, Penjualan, Log, dan Stok Opname |
| Lebar dialog Void seragam | Tes yang sama mengukur selisih antar empat menu, batas 1 px |
| Hapus tertolak menjelaskan pemakaian dan membuka Detail Stok | Tes memakai RPC lokal, melihat “Stok masih 1 Galon”, lalu mengikuti tautan sampai heading Detail Stok dan nama bahan uji |
| PO dan Faktur Draf dirujuk dengan nomor dan ID dokumen yang sesuai | Tes membuat kedua dokumen, meminta Hapus supplier yang dipakai, dan memeriksa kedua tautan |
| Void Rencana meminta alasan dan mempertahankan baris yang sudah dimasak | Tes memakai contoh 1/3, mengisi alasan sebelum konfirmasi, lalu memeriksa hasil 1/1 |
| Typecheck, lint, unit, dan build | Lolos. Lint masih melaporkan satu peringatan lama pada `tests/p8g3-kelompok-wa.spec.ts` |

## Regresi Chromium 360

Putaran pertama mencatat 22 lolos dan 4 gagal. Tiga kegagalan P9t berasal dari pilihan dialog berdasarkan peran atau judul lama. Satu kegagalan P7k terjadi saat Escape pada konfirmasi Hapus ikut menutup dialog Atur Kategori. Setelah alur penutupan diperbaiki, P7k lulus ulang di Chromium 360 dan 1280. Lihat [Sisa untuk PM](DEV-P9x.md#sisa-untuk-pm) untuk berkas tes yang menunggu persetujuan penyesuaian.

## Tangkapan layar

| Dialog | 360 px | 1280 px |
| --- | --- | --- |
| Void PO | [Gambar](qa-screenshot/p9x/void-po-360.png) | [Gambar](qa-screenshot/p9x/void-po-1280.png) |
| Void Penjualan | [Gambar](qa-screenshot/p9x/void-penjualan-360.png) | [Gambar](qa-screenshot/p9x/void-penjualan-1280.png) |
| Void Log | [Gambar](qa-screenshot/p9x/void-log-360.png) | [Gambar](qa-screenshot/p9x/void-log-1280.png) |
| Void Stok Opname | [Gambar](qa-screenshot/p9x/void-opname-360.png) | [Gambar](qa-screenshot/p9x/void-opname-1280.png) |
| Hapus bahan tertolak | [Gambar](qa-screenshot/p9x/hapus-ditolak-360.png) | [Gambar](qa-screenshot/p9x/hapus-ditolak-1280.png) |

## Belum diuji

WebKit, perangkat fisik, dan pratinjau Cloudflare belum diperiksa.
