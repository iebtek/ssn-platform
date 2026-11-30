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

## Regresi setelah rebase

Basis `origin/main` `d76b74d` sudah memuat P10h, P11a dan P11b. Diff kedua berkas cetak hanya mengganti sumber data. `jarakTabel` dan atribut `data-angka` dari P10h tetap dipakai.

P8a, bagian Acuan dari P8h1, P9k, P9m, P9o, isian angka semua menu, P9t A, P9x, P10b dan P10h memakai fixture respons database per browser mengikuti pola P11e. Fixture terbatas pada permintaan Acuan. Skenario lain dalam spec campuran tetap menjalankan data dan layanan masing-masing. Penolakan Hapus sekarang diuji setelah konfirmasi karena server yang menentukan apakah acuan sudah dipakai. Acuan Packing yang dirujuk dua versi menampilkan dua pemakaian. P11c tetap memakai Supabase asli dan menguji kedua jenis penolakan Hapus serta Nonaktifkan Produk.

Regresi 11 spec di Chromium 360/1280 mencakup 152 skenario. Putaran penuh lulus 151. Satu cek tata letak desktop sempat mengukur saat form berganti dari baca saja ke Ubah. Setelah tes menunggu isian Draf dapat diedit, cek dengan ukuran yang sama lulus 2/2 per viewport. Typecheck, lint, unit, dan build hasil rebase lulus.

P11c belum membuktikan angka modal Bumbu Kencur dari workbook, login Google, iPhone asli, atau impor di Staging.
