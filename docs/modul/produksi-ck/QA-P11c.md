# QA P11c · Acuan Produksi, Packing dan Impor Resep

| Cek | Bukti |
| --- | --- |
| Acuan Packing dan resep tersimpan di database | Chromium 360 dan 1280. Buat Packing, muat ulang, buat Draf resep, muat ulang lagi. |
| Versi dan Kemasan jual | Chromium 360 dan 1280. Aktifkan versi 1 dan 2, cek UUID Varian dan versi Diganti, catat stok lewat opname, lalu cek Hapus ditolak. |
| Peran | Chromium 360 dan 1280. Owner menjalankan alur penuh, Manager dan Inventory melihat modal dan isian Draf, aksi Owner/Manager dibedakan dari Inventory. RPC Acuan menolak akun HRD. |
| Impor | Chromium 360 dan 1280. XLSX sintetis menghasilkan satu Draf yang perlu ditinjau. Impor ulang membuat nol Draf dan melewati satu. |
| Cek workbook | Skrip baca-saja menghasilkan ringkasan K2 di DEV-P11c. |
| Tangkapan | `qa-screenshot/p11c/` berisi tampilan terang 360 dan 1280 untuk detail Acuan Produksi, detail Acuan Packing, dan pratinjau Impor. |

Enam skenario `tests/p11c-acuan.spec.ts` lulus pada Supabase lokal jalur 1. Typecheck, lint, unit, dan build lulus. Lint mencatat satu peringatan lama di tes P8g3.

P11c belum membuktikan angka modal Bumbu Kencur dari workbook, login Google, iPhone asli, atau impor di Staging. Tes lama yang masih mengandalkan data contoh bawaan adalah P8a, bagian Acuan pada P8h1, P9k, P9m, P9o, isian angka semua menu, P9t A, P9x, dan P10b. Hasil enam skenario di atas mencakup integrasi baru.
