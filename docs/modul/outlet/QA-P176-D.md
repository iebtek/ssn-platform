# QA P176-D · Faktur Outlet

| Kriteria | Hasil | Bukti |
|---|---|---|
| Hak akses Finance dan Crew | Lulus | `supabase/tests/p176d_faktur_outlet.test.sql`, 15 pemeriksaan |
| Draf tidak mengubah stok | Lulus | Tes SQL pemeriksaan 4–5 |
| Final menambah stok sekali dan status Diterima | Lulus | Tes SQL pemeriksaan 7–10 |
| Void membalik stok dan Crew ditolak | Lulus | Tes SQL pemeriksaan 11–13 |
| Draf lama di outlet Tutup dapat Final | Lulus | Tes SQL pemeriksaan 14–15 |
| Pembaca nota CK | Lulus | `node --test supabase/functions/nota-baca/baca-claude.test.mjs`, 11 lulus |
| Layar daftar dan kartu barang HP | Belum dijalankan | Tes Playwright P176-D dibuat, menunggu jalur build/runner |

`pnpm lint`, typecheck web, build web, tes menu, dan tes pembaca nota lulus. iPhone asli, login Google sungguhan, unggah foto nyata, layanan AI asli, dan browser selain Chromium belum diuji.

## QA revisi tinjauan kedua · 28 Des 2026

| Kriteria | Hasil | Bukti |
|---|---|---|
| UUID opsional, detail edit, dan angka Indonesia | Lulus statis | `tsc -p apps/web/tsconfig.json --noEmit`, form memakai null dan `normalisasiAngka` |
| Alasan Cek Harga | Lulus statis | `0b542177`, field alasan dan payload RPC |
| Modal stok awal + pembelian berharga | Belum dieksekusi | pgTAP ditambah di `58575d62`, runner Supabase belum tersedia di PATH |
| PO parsial/penuh dan kartu PO | Belum dieksekusi | RPC, kartu, dan pgTAP sudah ditambah |
| Hak Crew dan Finance | Lulus statis | `c680fb10`, filter aksi daftar/detail |
| Lint dan TypeScript area berubah | Lulus | ESLint lokal tanpa error, `tsc` lokal lulus |
| Browser 360/1280, unggah, sesi lokal, dan layanan OCR | Belum dieksekusi | Memerlukan jalur lokal dan browser. OCR asli tidak dipanggil |
