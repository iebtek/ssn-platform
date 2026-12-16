# DEV P109 · Cakupan tes CI cabang

Pemilih CI sekarang mengaktifkan browser ketika perubahan menyentuh fungsi Edge Wallet atau tiruannya. P14c-3 dan P40 memakai titik masuk Edge melalui `tests/fixture-wallet-edge.ts`. P14c-3, P14c-5, P37, P44, dan P57 memakai implementasi pengiriman dan tiruan Wallet. P57 dan P58 menguji fungsi pembayaran. Perubahan Supabase tetap mengaktifkan pemeriksaan DB. Tiruan Wallet mengaktifkan tes browser dan penyiapan DB yang dibutuhkan oleh browser. Perubahan port lokal memilih semua profil dan seluruh daftar sesuai penyaring masing-masing profil.

Pengaturan Gaji dan Komponen Gaji memilih P52 dan P101. P101 juga terpilih saat tarif domain berubah. Kelompok CheckPoint mempertahankan P38/P42 dan menambah P91 yang menguji tujuan, bukti, antrean, kirim ulang, dan layar terkait. Berkas yang belum dipetakan tetap memakai suite penuh ketika browser aktif. Dokumentasi murni tetap dilewati. Aturan cakupan `main` dan konfigurasi workflow tetap sama.

| Perubahan tunggal | Berkas Playwright terpilih sebelum → sesudah | Pemeriksaan DB tersendiri |
| --- | --- | --- |
| `supabase/functions/wallet-kirim/` | Browser mati → 10 | Aktif |
| `scripts/finance/wallet-tiruan.mjs` | Browser mati → 10 | Mati |
| `scripts/lokal/port.mjs` | Browser mati → penuh | Mati |
| `packages/domain/src/hrd/tarif-gaji.ts` | 4 → 5 | Aktif |
| Pengaturan Gaji | 4 → 5 | Mati |
| Komponen Gaji | Penuh → 5 | Mati |
| CheckPoint | 6 → 15 | Mati |
| Tarif domain + antrean CheckPoint + dokumen | 7 → 17 | Aktif |

Daftar di atas sudah termasuk tiga berkas tes bersama. Suite penuh memakai katalog 191 berkas sebelum penyaring profil dan shard. Wallet dan port kini mengaktifkan langkah penyiapan serta eksekusi browser pada job yang sudah ada. Perubahan gaji dan CheckPoint yang semula sudah menyalakan browser menambah berkas dalam job itu. CI cabang P109 sendiri meminta suite penuh dan uji cadangan karena menyentuh `scripts/ci/`. Durasi dan menit CI aktual menunggu hasil GitHub Actions.

## Daftar pilihan

- Wallet Edge dan tiruan memilih `p14c-3-kirim-wallet`, `p14c-5-label-wallet`, `p37-wallet`, `p40-kompensasi-wallet`, `p44-wallet-hapus`, `p57-wallet`, dan `p58-transfer`.
- Gaji memilih `p52-pengaturan-gaji` dan `p101-komponen-gaji`.
- CheckPoint memilih `p38-checkpoint`, `p38-pengambilan-faktur`, `p42-checkpoint`, `p91-alur4`, `p91-checkpoint-aman`, `p91-checkpoint-luar`, `p91-lebar-rute`, `p91-pagination`, `p91-panel-pengambilan`, `p91-rute-benturan`, `p91-rute-koreksi`, dan `p91-tujuan-checkpoint`.
- Ketiga pilihan menambahkan `akses-peran-ck`, `bersama-komponen`, dan `ck-tema-gelap`, lalu menerapkan penyaring profil yang sudah ada.

## Sisa untuk PM

- Pilihan sempit gaji belum memasukkan penjaga bilah dan pagination lintas modul di `tests/p14z-bilah-penjaga.spec.ts:30` serta `tests/p88-pagination.spec.ts:774`. P50 memeriksa tautan ke Komponen Gaji di `tests/p50-jam-kerja.spec.ts:54`.
- Pilihan sempit CheckPoint tetap melewatkan tes lintas modul P88/P89/P90/P98/P99 yang membuka layar ini. Contohnya `tests/p88-pagination.spec.ts:685`, `tests/p89-matriks-bulan.spec.ts:30`, `tests/p90-data-contoh.spec.ts:109`, `tests/p98-jadwal-po.spec.ts:110`, `tests/p98-pagination-bukti.spec.ts:145`, dan `tests/p99-tabel-kosong.spec.ts:143`. Perubahan panel pada `apps/web/app/central-kitchen/faktur-pembelian/pengambilan.tsx:1` masih memakai pilihan Pembelian, jadi P91 panel belum ikut saat berkas itu berubah sendiri.
- `tests/p57-transfer-karyawan.spec.ts:156` meniru respons endpoint di browser dan tetap tercakup di suite penuh. Skrip manual `scripts/finance/uji-antrean-wallet.mjs:2` memakai implementasi dan tiruan Wallet, serta tetap dijalankan terpisah dari Playwright.
