# DEV P158 · Tombol "Hapus pencarian dan filter" tidak mengecil

Cabang `codex/p158`. Hanya perubahan tampilan pada tabel inventori dan daftar stok, serta penambahan asersi di tes Playwright `tests/p156-kosong.spec.ts`.

## Perubahan

- `apps/web/app/central-kitchen/inventori-stok/tampilan.tsx` (baris 186): mengubah `md:[&_tbody_td:last-child_button]:size-7` menjadi `md:[&_tbody_td:last-child:not([colspan])_button]:size-7`. Dengan pengecualian `:not([colspan])`, tombol aksi pada baris data tetap berukuran `size-7` di mode rapat, sedangkan tombol di sel keadaan kosong (`<TableCell colSpan={kolom.length}>`, baik tombol reset maupun `aksi`) tidak ikut mengecil.
- `tests/p156-kosong.spec.ts`: di `cekTanpaHasil`, menambahkan asersi bahwa tombol `Hapus pencarian dan filter` punya tinggi `<= 48` px, lebar lebih besar dari tinggi, dan teks tombol hanya satu baris (diukur dari `Range.getClientRects()` pada node teks langsung di dalam tombol) sebelum diklik.

## Pemeriksaan tabel lain yang memakai `IsiTabelKosong`

Pencarian di seluruh `apps/web` dan `packages/ui` untuk `td:last-child`, `last-child_button`, `tbody`, `colSpan`, dan `IsiTabelKosong` menunjukkan hanya `apps/web/app/central-kitchen/inventori-stok/tampilan.tsx` yang memiliki aturan ukuran tombol `last-child` di dalam `tbody`.

- `apps/web/app/central-kitchen/stok-opname/layar.tsx` (dipakai bersama oleh Stok Opname dan Stok Terbuang) serta `apps/web/app/central-kitchen/inventori-stok/page.tsx` keduanya memanggil `Tabel` dengan prop `rapat`, sehingga langsung ikut beres.
- `apps/web/app/central-kitchen/_bersama/tabel-geser.css` sudah memakai `:not([colspan])`.
- `apps/web/app/central-kitchen/_bersama/tabel-dasar.tsx` dan `stok-opname/rincian-opname.css` hanya mengatur padding kanan/kiri pada `:last-child`.
- Pemakai `IsiTabelKosong` lain (`_bersama/tabel.tsx`, `stok-opname/rincian-opname.tsx`, `head-office/jadwal/tabel-pola.tsx`, serta kartu di `outlet/*` dan `_hrd/absensi/depan.tsx`) tidak punya aturan ukuran tombol `last-child`.

## Pola yang diikuti

Konvensi selector `:not([colspan])` meniru `apps/web/app/central-kitchen/_bersama/tabel-geser.css`. Tidak ada komponen baru, perubahan warna, maupun perubahan struktur tata letak.
