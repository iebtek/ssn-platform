# QA P9a2 — Aturan hitung Log Produksi

| Kriteria | Bukti |
| --- | --- |
| Masak, modal aktual, hasil sampingan | Fixture menguji takaran bawaan dan koreksi, susut sebagai informasi, hasil nol, batch dan toleransi, serta hasil sampingan Rp0. |
| Packing, modal kemasan, dan QC | Fixture menguji sisa Log, modal rata-rata dan snapshot per tahap, biaya bahan packing, gagal QC sebagian/seluruhnya, tanggal, catatan, dan jumlah foto. |
| Waste dan status | Fixture menguji selisih hasil, gagal QC, toleransi tepat batas, penyebut nol, dan syarat Selesaikan untuk Produk dan Sub Produk. |
| Stok minus, koreksi, Void | Fixture menguji peringatan saldo minus, tanggal mulai stok, mutasi selisih, pindah tanggal packing, pembalikan mutasi, dan pembatalan dokumen Gagal QC. |
| Prototipe Log dan tampilan | Spec P8b menguji masak, koreksi Sub Produk, dua packing, gagal QC, foto, Selesai, dan cetak pada 360 serta 1280 px. Struktur layar sama. |

Pengujian lokal mencakup prototipe dan fungsi domain. WebKit diuji lewat CI. Perangkat fisik dan penyimpanan mutasi nyata di database fase 2 belum diuji.

- `pnpm --filter @ssn/domain test` lolos dengan 64 fixture Log. Cakupan lama tetap 100% baris pada laporan domain. Cek V8 terpisah untuk `produksi/log.ts` mencapai 100% baris dan 96,69% cabang karena pola cakupan lama belum mencakup subfolder ini.
- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan build jalur 2 lolos. Tiga tes unit P8b lama juga tetap lolos.
- Playwright `p8b-produksi.spec.ts` lolos 2/2 di Chromium 360 dan 2/2 di Chromium 1280, dalam tema terang dan gelap.
