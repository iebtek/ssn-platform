# QA P94 · Checkpoint Logistik di WebKit 360

## 4. Dua kasus goyah

| Kasus | Gejala yang dilaporkan PM | Build awal | Build perbaikan |
| --- | --- | ---: | ---: |
| Pemilih jam, `p91-alur4.spec.ts:76` | Pilihan tidak seluruhnya berada di kotak gulir, lalu lulus pada retry CI | 12/12 | 12/12 |
| Kiriman baru saat antrean lama berjalan, `p91-checkpoint-aman.spec.ts:211` (sebelumnya 182) | Gagal sekali, lalu lulus pada retry CI | 12/12 | 12/12 |

Kedua pengulangan memakai WebKit 360 dengan tiga worker dan tanpa retry. Sumber kegagalan dua kasus pada runner GitHub belum terbukti. Kedua badan tes dipertahankan.
