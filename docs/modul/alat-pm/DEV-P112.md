# DEV P112 · Pemeriksaan tipe server dan tes

Dasar evaluasi `3a8a610f`. Cabang berangkat dari `0ce294bc`, yaitu `origin/main` yang sudah memuat brief. P112 menambah dua langkah di job `check` saat pemilih yang ada menandai perubahan kode.

## Cara menjalankan

| Perintah | Cakupan |
| --- | --- |
| `pnpm typecheck` | Pemeriksaan empat paket yang sudah ada |
| `pnpm exec node scripts/ci/cek-tipe-tambahan.mjs` | Konfigurasi dan reporter Playwright, serta tiga tes Node untuk Edge dan modul yang mereka impor |
| `pnpm exec node scripts/ci/cek-tipe-tambahan.mjs audit-playwright` | Semua tes dan pembantu TS/TSX di `tests/`. Kode keluar 1 pada dasar P112 |
| `pnpm exec node scripts/ci/cek-tipe-tambahan.mjs audit-edge-node` | Diagnostik semua implementasi dan tes Edge dengan tipe Node dan Web. Kode keluar 1 pada dasar P112 |
| `pnpm exec node --test scripts/ci/cek-tipe-tambahan.test.mjs` | Regresi galat tipe pada salinan server dan tes, sebelum dan sesudah pemulihan |

Cek lokal memakai Node 26.15.0, pnpm 12.23.0, dan `tsc` 7.0.2 yang sudah terpasang. CI memasang Node 26 dan mengambil pnpm serta TypeScript dari paket dan lockfile yang ada. Pemeriksaan mewarisi `strict` dan `noEmit` dari konfigurasi dasar. Konfigurasi runner memakai tipe Node. Audit Playwright menambah DOM, JSX React, dan deklarasi CSS milik Next. Impor JavaScript pada cek TypeScript memakai inferensi dari kode yang ada. Audit Edge juga memeriksa JavaScript secara eksplisit untuk tes Nota.

Setelah `pnpm typecheck`, CI menjalankan pemeriksa nyata runner dan Edge satu kali, lalu memanggil `node --test scripts/ci/cek-tipe-tambahan.test.mjs` satu kali sebagai langkah terpisah. Pemeriksa meneruskan status gagal dari kompiler. Kegagalan asersi membuat `node --test` keluar dengan kode 1 dan menggagalkan langkah CI. Empat kompilasi di dalam tes memakai salinan sementara untuk membuktikan kondisi bersih awal, galat pada implementasi server, galat pada tes, dan kondisi bersih setelah pemulihan. Pada revisi ini, pemeriksa nyata memerlukan 0,90 dtk dan langkah regresi menambah 0,92 dtk waktu lokal.

Audit yang masih gagal tersedia sebagai perintah lokal. Daftar tes Node untuk Edge menyebut tiga titik masuk pada batas lingkungan Node dan mengikuti impor masing-masing.

Laptop tidak menemukan CLI Deno atau pustaka tipe Deno yang lengkap. Image Edge Runtime lokal v1.79.5 menyediakan `start`, `bundle`, dan `unbundle`, tanpa perintah cek tipe. Konfigurasi CI saat ini juga tidak menyiapkan CLI Deno. Diagnostik Node/Web hanya menunjukkan galat yang bisa dilihat dengan lingkungan itu. Validasi fungsi sebagai Deno masih terbuka.

Untuk Edge, skrip menyalin sumber TS/TSX, MJS, dan konfigurasi Deno yang tercatat Git ke direktori sementara. Skrip persiapan terbitan menyalin 14 berkas domain ke sana. Peta `#domain` diambil dari `periode-gaji/deno.json`; seluruh 11 target cocok dengan salinan domain. Proses ini memeriksa sumber secara statis dan menghapus direktori sementara setelah selesai.

## Cakupan

Jumlah dari daftar berkas program TypeScript, dipetakan ke berkas yang tercatat Git. Kolom audit menghitung berkas yang masuk pemeriksaan diagnostik, termasuk saat pemeriksaan gagal. Salinan 14 berkas domain tidak dihitung dua kali.

| Direktori atau berkas | Sebelum | Sesudah, cek wajib | Sesudah, dengan audit lokal |
| --- | ---: | ---: | ---: |
| `apps/web` | 374/374 | 374/374 | 374/374 |
| `packages/db` | 6/6 | 6/6 | 6/6 |
| `packages/domain` | 72/72 | 72/72 | 72/72 |
| `packages/ui` | 25/25 | 25/25 | 25/25 |
| `playwright.config.ts` | 0/1 | 1/1 | 1/1 |
| `scripts/ci`, reporter TS | 0/1 | 1/1 | 1/1 |
| `tests/` | 0/230 | 0/230 | 230/230 |
| `supabase/functions/dokumen-sinkron` | 0/7 | 4/7 | 7/7 |
| `supabase/functions/logistik-retensi` | 0/3 | 2/3 | 3/3 |
| `supabase/functions/maintenance-retensi` | 0/1 | 0/1 | 1/1 |
| `supabase/functions/nota-baca` | 0/4 | 0/4 | 4/4 |
| `supabase/functions/periode-gaji` | 0/3 | 2/3 | 3/3 |
| `supabase/functions/wallet-kirim` | 0/3 | 0/3 | 3/3 |

Total cek wajib naik dari 477 ke 487 dari 730 berkas yang dihitung. Dari 313 TSX, 312 sudah tercakup di paket web/UI dan satu masuk audit Playwright. Di Edge, cek wajib mencakup 5 implementasi dan 3 tes. Audit menambahkan 11 implementasi dan 2 tes, termasuk satu tes MJS. Simulasi regresi membuktikan penolakan galat pada cakupan Edge yang sudah lulus, sehingga jumlah cek wajib tetap 487 berkas.

## Sisa untuk PM

- **Lingkungan Playwright.** Audit awal mendeteksi 23 galat `Promise.withResolvers` karena pustaka JavaScript terlalu lama. ES2024 mengatasinya. Deklarasi CSS Next dan jalur paket web juga menyelesaikan jenis galat resolusi masing-masing. Masih ada dua galat deklarasi TS7016 dari impor relatif `xlsx.mjs` di `tests/p11c-acuan.spec.ts:180` dan `tests/p12d-import-template.spec.ts:31`. Perbaikan minimal ialah memakai titik masuk paket yang menyertakan deklarasi tipe dari workspace web.
- **Kode tes Playwright.** Ada 35 diagnostik di 16 berkas setelah dua galat deklarasi dipisahkan. Beri `encoding: "utf8"` pada pembacaan nama berkas di `p12h-tombol-aksi.spec.ts:127`, `p14t-bilah-aksi.spec.ts:26`, dan `p14z-bilah-penjaga.spec.ts:14`. Selaraskan tipe data contoh di `area.spec.ts`, `bug-7-barang-di-nota.spec.ts`, `p11e-contoh-fixture.ts`, `p14c-2-finance.spec.ts`, `p14c-3-kirim-wallet.spec.ts`, `p38-checkpoint.spec.ts`, `p40-kompensasi-wallet.spec.ts`, `p42-checkpoint.spec.ts`, dan `p57-wallet.spec.ts`. Rapikan isian ganda di `p55-penyesuaian-gaji.spec.ts:59`. Persempit tipe DOM atau betulkan tipe nilai balik di `p91-bukti-visual.ts:40`, `p99-tabel-kosong.spec.ts:56`, dan `p9o-isian-angka-acuan.spec.ts:43`. Untuk `p99`, cek juga helper di baris 122 dan 151.
- **Lingkungan Edge.** Sediakan pemeriksa Deno 2 dan tipe Node yang kompatibel di lingkungan pengujian offline, lalu ulangi seluruh fungsi dengan peta impor terbitan. Enam `index.ts` memerlukan tipe `Deno.serve` dan `Deno.env`. Satu tes lain, `dokumen-sinkron/index.test.ts`, mengimpor fungsi yang memakai Deno. Implementasi `dokumen-sinkron/contoh.ts`, `nota-baca/baca-claude.ts`, `nota-baca/contoh.ts`, `wallet-kirim/kirim.ts`, dan `wallet-kirim/pembayaran.ts` juga baru masuk audit.
- **Kode Edge.** Di `wallet-kirim/pembayaran.ts:73` (TS7053), validasi bentuk data respons dan sempitkan kunci ke pilihan yang sah sebelum mengakses hasil. Di `nota-baca/baca-claude.test.mjs` (8 diagnostik), deklarasikan tipe parameter pembantu tes dan periksa nilai opsional sebelum dipakai.
