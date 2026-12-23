# QA-BUG-80

## Kriteria

| Kriteria | Hasil | Bukti |
| --- | --- | --- |
| Popup bisa dihapus memiliki judul jenis dan dl identitas | Lulus statis | DialogHapus dan tests/bug-80-popup-hapus.spec.ts |
| Popup ditolak memiliki judul penolakan, penyebab muted, dan Tutup | Lulus statis | DialogHapus, IsiPemakaian, tes BUG-80 |
| Tautan stok, PO, dan Faktur memakai rute yang sudah ada | Lulus statis | tautanPemakaian dan parser pemakaian bersama |
| Hapus dari detail Bahan Baku dan Supplier | Lulus statis | BilahAksi, RPC bersama, dan tes BUG-80 |
| Purchasing tidak mendapat Hapus | Lulus statis | Syarat peran Owner/Manager pada halaman dan form |
| Hub mendokumentasikan ukuran, tema, laptop, HP, dan pemakai | Lulus | Bagian popup-hapus di Design Hub |

## Bukti yang dijalankan

- tsc --noEmit -p apps/web/tsconfig.json lulus.
- ESLint berkas kode dan tes yang berubah lulus.
- git diff --check lulus.

## Belum terbukti

- Playwright BUG-80 belum dijalankan karena pnpm tidak tersedia dan Supabase lokal tidak dijalankan oleh agent ini.
- Tangkapan layar 1280×720, 360×800, dan 360×520 terang/gelap belum dibuat.
- iPhone asli, browser WebKit asli, Staging, dan login Google sungguhan belum diuji.

## Catatan perbandingan mockup

- Perbandingan visual langsung belum dapat dilakukan tanpa menjalankan aplikasi dan mengambil tangkapan layar. Implementasi mengikuti ukuran dan susunan yang tertulis di Design Hub serta mockup BUG-80.
