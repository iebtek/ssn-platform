# QA P70 · Effort agent per tugas

| Kriteria | Hasil dan bukti |
| --- | --- |
| Tugas baru bawaan memakai `medium` | Lulus. Rekaman argumen Codex tiruan memuat `-m gpt-6.2-sol -c model_reasoning_effort=medium` pada pembuatan sesi dan peluncuran tugas. Entri agent menyimpan `"effort": "medium"`. |
| Tugas baru dengan `--effort high` memakai `high` | Lulus. Rekaman pembuatan sesi dan peluncuran memuat `-m gpt-6.2-sol -c model_reasoning_effort=high`. Entri agent menyimpan `"effort": "high"`. |
| Lanjutan mempertahankan effort | Lulus. Rekaman lanjutan tanpa opsi memuat `model_reasoning_effort=medium` atau `model_reasoning_effort=high` sesuai penugasan awal. Tes juga membuktikan cadangan `high` untuk sesi lama, penyimpanan pilihan eksplisit, pesan berawalan tanda hubung, dan pemulihan effort sebelumnya jika peluncuran gagal. |
| CI merah mempertahankan effort | Lulus. Tes memeriksa argumen `codex exec resume` yang diterima proses tiruan. Entri dengan `medium` mengirim `model_reasoning_effort=medium`. Entri lama mengirim `model_reasoning_effort=high`. Batas dua penerusan dan pencegahan duplikasi tetap diperiksa. |
| Label terminal dan cek PM | Lulus. Tes keluaran panel sempit, kartu panel lebar, dan `cek-pm` memeriksa `6.2sol·M` serta `6.2sol·H`. |
| Validasi dan batas berkas | Lulus. Tugas baru dan lanjutan menolak `low` sebelum mengubah status. CI menolak effort tercatat yang rusak sebelum mencatat atau menjalankan penerusan. Diff bersih untuk `apps/`, `supabase/`, dan berkas panel web P68. |
| Regresi alat PM dan pemeriksaan repo | Lulus. 99 tes alat PM serta `bash -n`, `git diff --check`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build`. Turbo memakai cache untuk `test` dan `build`. Lint mencatat dua peringatan lama di `hrd-review.js`. |

```sh
bash -n docs/brief/referensi-papan-tugas/siapkan-tugas.sh
python3 -B -m unittest discover -s docs/brief/referensi-papan-tugas -p 'tes_*.py'
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

Codex dan CI sungguhan, pemasangan di folder alat PM, serta tampilan di terminal yang sedang dipakai Owner belum diuji. P70 mengubah alat terminal, sehingga QA layar aplikasi, Playwright, dan Supabase lokal tidak diperlukan.
