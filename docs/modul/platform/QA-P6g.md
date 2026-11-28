# P6g · Hasil uji pemantauan galat

Supabase lokal `ssn-ck-jalur-3`, Chromium 360 px. Playwright melayani URL Staging dari build lokal dan mencegat semua pengiriman ke alamat Sentry palsu.

| Kriteria | Hasil dan bukti |
| --- | --- |
| Pemeriksaan proyek | `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus. |
| Galat browser | Galat tak tertangani menghasilkan satu laporan dengan `staging`, versi build uji, peran `manager`, dan hanya ID pada bagian pengguna. Email serta nomor telepon uji diganti penanda. Badan permintaan tidak ada. |
| Galat CK | Respons `SKU_KEMBAR` menghasilkan pesan validasi pada layar tanpa laporan. HTTP 500 pada simpan bahan menambah satu laporan dengan nama operasi. Isi formulir dan pesan mentah server tidak ikut. |
| DSN kosong | Build terpisah tanpa DSN menghasilkan nol permintaan ke Sentry saat galat browser sengaja dipicu. |
| Panduan Owner | [Pengaturan Staging, email dan pembacaan laporan](DEV-P6g.md). |
| Perintah build Worker | `pnpm build` lewat Turbo lulus secara lokal. DSN palsu dan kode versi uji muncul di ekspor `apps/web/out`. Build kedua tanpa DSN tidak memuat alamat DSN palsu. |

Tes `tests/p6g-pantau.spec.ts` dijalankan dua kali sesuai jenis build. Gunakan `P6G_UJI_AKTIF=1` dengan DSN palsu yang memakai host `*.ingest.sentry.io` dan `WORKERS_CI_COMMIT_SHA=p6g-uji` saat membuat build uji. Untuk build tanpa DSN, jalankan tes tanpa `P6G_UJI_AKTIF`. Pada tiap putaran hanya skenario yang cocok dengan build tersebut dijalankan.

## JavaScript pada muatan pertama

Jumlah ukuran gzip per berkas JavaScript yang ditautkan oleh HTML dalam ekspor produksi lokal. Sebelum P6g diukur dari kode `a4b1e32` dengan konfigurasi Supabase yang sama. Paket Sentry terpisah dan baru diminta setelah galat pertama.

| Halaman | Sebelum P6g | DSN kosong | DSN palsu aktif | Tambahan saat aktif |
| --- | ---: | ---: | ---: | ---: |
| Gaya | 462.150 B | 463.572 B | 463.572 B | 1.422 B |
| Bahan Baku | 398.764 B | 400.186 B | 400.186 B | 1.422 B |

Tambahan muatan pertama jauh di bawah batas 30 KB gzip.

## Belum terbukti

Penerimaan di proyek Sentry sungguhan, email masuk, konfigurasi Cloudflare, serta label lingkungan pratinjau dan Prod belum diuji. Tes galat browser tidak menyuntikkan galat render React secara terpisah. QA memakai Chromium 360 sesuai brief. Perubahan ini tidak menambah atau mengubah layar CK.
