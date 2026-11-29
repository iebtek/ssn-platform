# P9s — CI mengulang sekali tes yang gagal karena browser crash

> Dibuat PM 1 Des 2026. Owner 1 A. Untuk **C#1**, cabang `codex/p9s` dari `origin/main` (`.worktrees/p3`, jalur 1).

## Latar
Pada 30 Nov malam, CI merah 3 kali karena browser WebKit crash di tengah tes, bukan karena kode aplikasi salah. Setiap kali, PM harus menjalankan ulang secara manual dan menunggu 10–15 menit.
- `p7t-telat-input.spec.ts` [webkit-360] (run 46296328669).
- `isian-angka-semua-menu.spec.ts` Penjualan Harga Jual [webkit-360] (run 46297351447).
- Pesan galat: `Cannot find parent object browser@… to create debugger@…`.
- Penyebabnya laptop runner kelebihan beban: load 1 menit sekitar 23 saat CI berjalan bersamaan dengan 2 agent yang sedang menguji.

## Lingkup
1. **Ulang otomatis hanya untuk crash browser** di langkah uji browser CI (`scripts/ci/playwright.mjs` dan/atau `tests/run-e2e.mjs`):
   - Jalankan Playwright seperti sekarang, dengan reporter tambahan JSON agar galat bisa dibaca mesin.
   - Bila ada yang gagal, periksa **semua** galatnya.
     - Bila **semuanya** cocok dengan daftar pola crash, jalankan ulang **hanya tes yang gagal** (mis. `--last-failed`) **satu kali**.
     - Bila ada satu saja kegagalan biasa, misalnya `expect` gagal atau timeout locator, **jangan ulang** dan CI langsung merah seperti sekarang.
   - Daftar pola crash ditulis eksplisit dalam satu konstanta beserta komentar asal-usulnya. Contohnya:
     - `Cannot find parent object browser`
     - `Target page, context or browser has been closed` yang muncul tanpa didahului kegagalan `expect`
     - `browser has disconnected`
     - `Browser closed`
     - Tambahkan pola lain hanya bila ada bukti log CI.
2. **Tetap terlihat, tidak disembunyikan**:
   - Tes yang lulus setelah diulang ditulis ke **GitHub job summary** (`$GITHUB_STEP_SUMMARY`) dengan judul "Diulang karena crash browser". Isinya nama tes, proyek, dan pesan crash.
   - Baris yang sama juga dicetak di log.
   - Bila hasil ulang tetap gagal, CI merah dan menampilkan galat ulangan.
3. **Tidak mengubah** `retries` global Playwright, jumlah worker, atau perilaku agent di laptop (`test:e2e:cepat`). Ulang otomatis hanya aktif di CI, dengan penanda env `CI` / `GITHUB_ACTIONS`.
4. **Tes**:
   - Unit test untuk fungsi penggolong galat (`scripts/ci/…test.mjs`, ikut `python3 -m unittest`/`node --test` yang sudah ada di CI). Kasus yang diuji:
     - semua crash → ulang;
     - campuran crash + `expect` → tidak ulang;
     - tanpa kegagalan → tidak ulang;
     - JSON rusak atau tidak ada → tidak ulang, aman.
   - Bukti di QA: satu putaran CI cabang yang lulus normal. Bila memungkinkan, tunjukkan juga simulasi crash lokal, misalnya tes dummy yang menutup browser hanya saat env khusus aktif, lalu hapus tes dummy itu sebelum commit.

## Wilayah berkas
`scripts/ci/playwright.mjs`, `tests/run-e2e.mjs` (bila perlu), berkas penggolong baru dan tesnya di `scripts/ci/`, `.github/workflows/ci.yml` (hanya bila perlu langkah tambahan), `docs/modul/platform/DEV-P9s.md`, `QA-P9s.md`. Tidak menyentuh `apps/`.

## Kriteria selesai
- Unit penggolong lulus.
- Lint lulus.
- Penjelasan di DEV memuat pola crash dan alasan tiap pola.
- DEV memuat bagian "Sisa untuk PM".
- Commit, push, lapor singkat, berhenti. PM yang menjalankan CI cabang.
