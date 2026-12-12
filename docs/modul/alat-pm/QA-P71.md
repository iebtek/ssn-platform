# QA P71 · Agent C#4

| Butir | Hasil dan bukti |
| --- | --- |
| 1. Skrip dan berkas C#4 | Lulus. Parser menerima `4`, `C4`, dan `C#4`. Tes memeriksa worktree dan kedua nama berkas, tugas aktif C#4 di papan, dan C#4 Siaga di ringkasan PM saat entri belum ada. |
| 2. Jalur 4 | Lulus. Dua tes Node memeriksa port baru, port yang sudah dipakai, dan pembatasan jalur CI. Playwright Chromium 360 menjalankan `tests/p10c-detail-stok.spec.ts` pada jalur 4 dan lulus 3/3. Tes membuka Detail Stok, termasuk alur unggah foto, melalui API 60601 dan server tes 4261. Supabase jalur 4 sudah dihentikan. |
| 3. Panel terminal | Lulus. Tes pada lebar render 24, 100, dan 188 kolom menemukan empat kotak dengan susunan 2×2, 2×2, dan 4 sejajar. Label nama chat hilang dari tampilan agent, antrean, dan daftar tugas. Label modul di daftar dan label epic di papan tetap terbaca dalam tes. |
| 4. Panel web | Lulus. Tes data menemukan empat agent dengan maupun tanpa entri C#4. Chrome mode contoh memeriksa jumlah kartu, baris dan kolom, serta lebar halaman pada 360, 900, 1279, dan 1280 px. C#4 tanpa tugas bertulisan Siaga. Tangkapan memakai palet panel yang sudah ada. [360 px](qa-screenshot/p71/runner-ci-360.png) · [1280 px](qa-screenshot/p71/runner-ci-1280.png) |
| 5. AGENTS.md dan catatan | Lulus pemeriksaan berkas. Petunjuk mencakup empat agent, jalur 1–4, serta nomor pada nama berkas progres dan laporan. DEV memuat langkah salin, pembuatan worktree, dan contoh entri. |

Seluruh 103 tes Python alat PM dan dua tes port Node lulus. Sesudah menyusul P47 dari `origin/main`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, dan tiga tes Playwright Detail Stok lulus. Lint melaporkan dua peringatan lama di `hrd-review.js`.

```sh
python3 -B -m unittest discover -s docs/brief/referensi-papan-tugas -p 'tes_*.py'
node --test scripts/lokal/port.test.mjs

export SSN_JALUR=4
export NEXT_PUBLIC_APLIKASI_LAMA_URL=https://example.org/
NOTA_AI_MODE=contoh pnpm jalur start
pnpm jalur build
pnpm test:e2e:cepat tests/p10c-detail-stok.spec.ts
pnpm exec supabase stop --project-id ssn-ck-jalur-4
```

Percobaan awal `pnpm jalur seed` tertolak oleh aturan peran pembelian pada data contoh lama. QA dilanjutkan dengan Detail Stok yang menyiapkan datanya sendiri. Percobaan Detail Stok tanpa Storage sempat gagal saat unggah foto. Pengulangan dengan Storage aktif lulus.

Belum diuji pada iPhone fisik atau runner GitHub. Pemasangan alat PM dan peluncuran sesi C#4 pertama dilakukan PM setelah penggabungan.
