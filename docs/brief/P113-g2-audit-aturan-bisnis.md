# P113 · Audit bukti aturan bisnis sebelum refaktor G3

**Tujuan:** memperkuat bukti aturan bisnis dan regresi sebelum Gelombang 3 dengan merekonsiliasi cakupan Domain/Vitest dan Node, memetakan celah Telat Input setelah stocktake, membandingkan konflik transaksi keuangan/gaji, dan memilih regresi pelindung yang aman tanpa mengubah perilaku aplikasi.

## Yang dibuat

1. Matriks cakupan aktual Domain/Vitest, Node, SQL Supabase, Playwright, dan pemanggil CI terhadap kontrak PRD yang dipilih.
2. Peta aturan Telat Input setelah stocktake: bukti yang sudah ada, bukti yang hanya UI/SQL, dan kombinasi yang belum terbukti. Celah uji tidak boleh disebut fitur hilang.
3. Matriks konflik transaksi keuangan dan gaji: retry, respons terputus, idempotensi, revisi bersamaan, penolakan revisi lama, serta konsistensi riwayat/ringkasan.
4. Daftar kandidat regresi pelindung berisiko rendah untuk tugas lanjutan. Setiap kandidat mencantumkan lokasi, kontrak, fixture fiktif, isolasi, cleanup dan alasan tidak mengubah perilaku.
5. Laporan audit dengan fakta terverifikasi dan hipotesis/celah audit yang dipisahkan, disertai file:baris atau simbol.

## Tidak termasuk

- Perubahan perilaku aplikasi, UI, aturan bisnis, skema/migrasi, hak akses, data asli, Production, atau Staging di luar verifikasi yang sudah disetujui.
- Refaktor G3, pengurangan duplikasi besar, perubahan arsitektur, dependensi/lockfile, atau perluasan area di luar brief.
- Menganggap celah test sebagai fitur hilang.
- Perubahan kode aplikasi, tes, migrasi atau konfigurasi selama tahap audit ini. Kandidat regresi hanya ditulis sebagai usulan terpisah dan belum dijalankan.

## Lingkup sumber

- `packages/domain/src/**/*.test.ts`, `packages/domain/test/coverage.mjs`, `packages/domain/test/*.mjs`, `packages/domain/package.json`, `turbo.json`, `package.json`, dan pemanggilnya di `.github/workflows/ci.yml`.
- Telat Input dan stocktake: `apps/web/app/central-kitchen/stok-opname/`, `apps/web/app/central-kitchen/inventori-stok/`, `apps/web/app/central-kitchen/_bersama/info-telat-input.tsx`, fungsi/RPC CK yang dipanggil, `supabase/tests/p7t_pratinjau_telat_input.test.sql`, `tests/p5-stok.spec.ts`, `tests/p7t-telat-input.spec.ts`, `docs/modul/produksi-ck/PRD.md`, dan `docs/modul/produksi-ck/QA-P7t.md`.
- Transaksi keuangan: `supabase/functions/wallet-kirim/`, migrasi `fin_*`, `supabase/tests/p14c*.test.sql`, `p37_wallet.test.sql`, `p44_wallet_pemulihan.test.sql`, `p58_payslip.test.sql`, serta Playwright P14c/P37/P40/P44/P57/P58.
- Gaji: `tests/p55-kunci-bersamaan.mjs`, `tests/p55-upgrade.mjs`, `supabase/tests/p55_penyesuaian_gaji.test.sql`, test Domain P53/P55 dan `docs/modul/hrd/QA-P55.md`.
- Konteks G1: brief P109–P112 dan audit bahan lokal; klaim wajib dicocokkan lagi dengan `origin/main`.

## Cara kerja audit

1. Mulai dari `origin/main` SHA `712cab1b6f702c69c1c91917e02dc02498fd3527`, baca `AGENTS.md` serta pedoman lokal yang berlaku, dan catat versi Node/Vitest/Playwright/Supabase yang dipakai jalur resmi.
2. Inventaris test berdasarkan pemanggil aktual, bukan nama file. Tandai Domain/Vitest, Node, SQL, Playwright atau manual-only.
3. Rekonsiliasi `packages/domain/test/coverage.mjs`, test Vitest, test Node, input Turbo dan skrip CI. Jelaskan setiap selisih dan apakah berkas terpilih lewat agregator, relevan/tidak relevan, atau belum terbukti.
4. Telusuri Telat Input dari PRD → migrasi/RPC → fungsi server → komponen → SQL → Playwright. Minimal petakan Faktur telat, Terbuang telat, Void dokumen masuk, Void dokumen yang sendiri telat, Void opname, tanggal sama/sesudah opname, draf, barang belum pernah diopname, serta Penjualan CK dan Log Produksi bila memang fitur tersedia.
5. Telusuri Wallet, pembayaran, kompensasi, transfer, P53/P55 dari pemanggil UI/server ke RPC, tabel, riwayat. Bandingkan kontrak retry/idempotensi dan konflik antar-tab; catat pasangan jalur tanpa bukti regresi.
6. Nilai kandidat regresi: fixture fiktif, DB lokal/CI terisolasi, cleanup terukur, tanpa Production, assertion tidak dilonggarkan.
7. Jalankan hanya pemeriksaan baca-saja yang relevan. Catat perintah, SHA, status, durasi bila tersedia, cache hit/miss bila terlihat, batas lingkungan, dan kegagalan tanpa menyamarkan.

## Kriteria selesai

- Semua sumber test dan pemanggil CI di lingkup terpetakan dengan status bukti.
- Selisih angka, jalur pemanggil, relevansi dan area belum tercakup terdokumentasi.
- Setiap aturan Telat Input dari PRD memiliki status bukti dan rujukan kode/test; celah kombinasi setelah stocktake dipisahkan dari dugaan fitur hilang.
- Matriks konflik memuat operasi, peran uji, titik konkurensi/putus, hasil harapan, sumber bukti dan sisa bukti.
- Kandidat regresi memiliki skenario gagal, hasil harapan, isolasi dan lokasi yang disarankan; kandidat ditolak diberi alasan teknis.
- Laporan tidak memuat data pribadi, rahasia, `.env`, token, kredensial atau data asli.
- Tidak ada kode aplikasi, tes, migrasi, UI, aturan bisnis, dependensi atau Production yang diubah.
- G1 tetap green pada SHA yang sama sebelum audit ditutup. Tugas implementasi regresi berikutnya harus menjadi brief/Lock terpisah bila diperlukan.

## Dependensi dan review

- G1 P109–P112 sudah tergabung dan CI main #49889844157, migrasi #49889843971, serta Workers Builds Staging hijau pada `712cab1b6f702c69c1c91917e02dc02498fd3527`.
- Pedoman `CLAUDE.md`, `docs/orchestrator/brief.md`, `review.md`, `agent.md`, serta Night Plan v4 tersedia.
- Bila tahap berikutnya menyentuh `apps/` atau `supabase/`, harus ada peninjauan Orchestrator dan peninjau kedua independen sebelum siap uji/gabung. Peninjau kedua menerima brief dan diff tanpa kesimpulan awal.

## Cara uji Owner

Tidak ada uji manual Owner baru untuk audit baca-saja. Owner kelak meninjau matriks, status bukti, celah yang masih hipotesis dan kandidat regresi sebelum menyetujui tugas lanjutan. Jika tugas lanjutan diaktifkan, uji Owner hanya memakai data uji Staging yang disetujui; uji Owner bukan izin Production.

## Bukti wajib dilaporkan

- SHA `origin/main`, waktu, status G1 CI/migrasi/build Staging.
- File:baris/simbol untuk setiap klaim dan pemanggil test.
- Matriks cakupan berdasarkan pemanggil aktual, matriks Telat Input, dan matriks konflik keuangan/gaji.
- Kandidat regresi aman, kandidat yang ditolak dan alasannya.
- Perintah baca-saja, hasil, batas lingkungan, cache dan kegagalan.
- Pernyataan eksplisit bahwa tidak ada kode aplikasi, tes, migrasi, data asli, UI, aturan bisnis, dependensi, konfigurasi akun atau Production yang diubah.

## Fakta vs hipotesis awal

- Fakta: jalur Telat Input dan test P7t tersedia; agregator Domain dan jalur test tambahan G1 tersedia; test konflik Wallet/P55 tersedia.
- Hipotesis: kombinasi Telat Input setelah stocktake belum seluruhnya terbukti; cakupan agregator Domain/Vitest, Node, SQL dan Playwright mungkin tidak seragam; jalur transaksi keuangan, kompensasi Wallet dan gaji mungkin belum memiliki matriks retry/konkurensi yang seragam.
- Semua hipotesis harus diuji dari pemanggil dan kontrak aktual sebelum menjadi temuan.
