# QA P2a · Aturan stok dan harga

Cabang `codex/p2a`, brief setelah koreksi PM `d7743ae`. Data uji fiktif. Semua hasil lokal di bawah diperoleh dengan Node 26 dan pnpm 12.

| Kriteria brief | Hasil | Bukti |
|---|---|---|
| Instalasi terkunci, pemeriksaan tipe, lint, tes, build | Lolos lokal | `pnpm install --frozen-lockfile` memakai penyimpanan paket lokal. `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` berhasil. Build mengekspor 39 halaman. |
| CI cabang | Lolos | Commit implementasi `5e1dc95` lulus seluruh langkah, termasuk 15 tes Playwright (Chromium dan WebKit). [GitHub Actions](https://github.com/iebtek/ssn-platform/actions/runs/45735463723) |
| Contoh bersama bagian 2–6 | Lolos | 81 kasus JSON, terdiri dari 45 stok, 9 PO, dan 27 aturan mandiri. Vitest meluluskan 79 kasus bersama dan 6 tes lama. Dua kasus Fase 2 berstatus dilewati. |
| Tabel 6.4 | Lolos untuk Fase 1 | Baris 1–4 menghasilkan −20, +5, +20, −5. Baris 5 membalik kedua jenis dokumen telat. Baris 6 diuji dengan dan tanpa patokan pengganti. Lima kondisi tabel “Telat Input tetap 0” diuji. Baris 7 dan 8 ditandai dilewati dalam JSON karena membutuhkan Penjualan CK dan Log Produksi. |
| Keputusan 144 | Lolos | Stok sistem 100 g, fisik 90 g, Faktur telat +20 g. Pada tanggal opname, Selisih Hitung −10 g ditambah Telat Input −20 g menghasilkan Selisih Opname −30 g dan saldo akhir 90 g. Periode sebelum dan tepat pada tanggal opname juga diuji. |
| Keputusan 124 | Lolos | Tiga Faktur 100 g seharga 10, 20, 30 menghasilkan modal 20. Setelah Faktur tengah di-Void, modal tetap 20 dan riwayat identik dengan kasus tanpa Faktur tengah. Ada pembanding dengan opname, harga awal, faktur mundur, saldo nol atau negatif, dan pecahan berulang. |
| Cakupan baris minimal 90% | Lolos | Node menjalankan pemeriksaan JSON yang sama terhadap tujuh berkas sumber `packages/domain/src`. Hasil lokal dan CI 100% baris, 91,57% cabang kondisi, 100% fungsi. Perintah `pnpm --filter @ssn/domain coverage` gagal jika baris di bawah 90%. |
| Batas berkas | Lolos pada pemeriksaan jalur | Implementasi, tes dan contoh ada di `packages/domain/`. Dua laporan modul adalah `DEV-P2a.md` dan `QA-P2a.md`. Hasil `git diff --stat main...codex/p2a` menunjukkan tepat 16 berkas pada jalur yang diizinkan. |
| Dokumentasi pengembangan | Lolos | [DEV-P2a.md](DEV-P2a.md) memuat fungsi, urutan hitung, ketelitian, format contoh bagi P2b dan pertanyaan lintas transaksi. |
| Laporan QA dan tampilan | Lolos | Lima fungsi pemanggilan lama masih lulus tes. P2a tidak meminta layar atau pratinjau lokal. |

## Bukti tambahan

- Keputusan 134 diuji saat saldo langsung kurang, saat minus baru terjadi kemudian, serta sebelum penyesuaian pada hari yang sama. Galat Terbuang dalam kg memuat jumlah diminta dan tersedia dalam kg dan g. Void Faktur yang ditolak mempertahankan stok dan harga.
- Dua opname dengan selisih +5 dan −3 menghasilkan +2. Void Terbuang 120 mengembalikan Keluar ke nol. Batas Min diuji di bawah, tepat sama, dan di atas Min sesuai keputusan 89.
- Penerimaan PO diuji saat belum ada Faktur, sebagian, lengkap, Draf, Void, kelebihan di satu dari dua baris, dan pembatalan Faktur terakhir. Sisa dan status diperiksa terpisah dari isian yang sedang disunting.

## Batas bukti

Kesetaraan fungsi Postgres dengan contoh P2a, penyimpanan bersamaan, dan transaksi dokumen lintas barang baru dapat diuji di P2b. Uji manual di HP asli dan uji operasional dengan data nyata berada di luar lingkup brief ini.
