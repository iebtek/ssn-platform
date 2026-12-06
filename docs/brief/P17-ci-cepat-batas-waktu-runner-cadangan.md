# P17 — CI lebih cepat: batas waktu, runner GitHub cadangan, sebab uji browser lambat

> Dibuat PM 6 Des 2026. Owner Q4 A, Q9 A, Q10 A. Untuk **C#2**, cabang `codex/p17` dari `origin/main` (`.worktrees/p4`, jalur 2). Tidak menyentuh `apps/`.

## Latar
Satu revisi pada 6 Des sore makan waktu ±4 jam. Penyebab utamanya waktu tunggu CI, bukan kodenya. Data dari log run:

| Run | Cabang | Antre (dibuat → job mulai) | Uji browser | Hasil |
|---|---|---|---|---|
| 47617166107 | `codex/p0g` | 33 mnt (+15 mnt antre `uji-cadangan`) | 38 mnt | hijau, total 95 mnt |
| 47623583746 | `codex/p14z3` | 74 mnt | 51 mnt | merah |
| 47620859311 | `main` | 107 mnt | 52 mnt | merah |

Run normal hanya butuh 3–21 menit. Kedua runner laptop (`laptop-owner` jalur `ci`, `laptop-owner-2` jalur `ci2`) ada di satu laptop. Belum ada `timeout-minutes` di `ci.yml`, jadi job yang macet bisa menggantung sampai batas bawaan 360 menit.

## Lingkup

### 1. Batas waktu
- `ci.yml` job `check`: `timeout-minutes: 35`. Job lain di `ci.yml` dan `staging.yml` yang belum punya batas: kira-kira 2× durasi normal (lihat `gh run list`). Tulis angkanya beserta alasan di komentar.
- Workflow cadangan/Prod/uji-pulih yang sudah punya batas tidak diubah.

### 2. Runner GitHub sebagai runner ke-3 (hanya saat 2 runner laptop sibuk)
- **Langkah 0, wajib sebelum yang lain:** pada 29 Nov server GitHub menolak job Ubuntu karena pembayaran/batas belanja (lihat memori PM di STATUS dan `P6r`). Buat satu `workflow_dispatch` kecil di cabang (mis. `echo` di `ubuntu-24.04`), jalankan, dan catat hasilnya di DEV.
  - Bila **ditolak**: tetap kerjakan bagian 1 dan 3. Untuk bagian 2, tulis kodenya tetapi biarkan **mati** (lihat sakelar di bawah), lalu laporkan pesan penolakannya apa adanya. Owner yang memutuskan langkah berikutnya.
- **Sakelar:** repository variable `CI_LIMPAH` (`on`/kosong). Kosong = perilaku sekarang (semua di laptop, tanpa job tambahan). `CI_RUNNER=github` tetap berlaku seperti sekarang dan menang atas `CI_LIMPAH`.
- **Saat `CI_LIMPAH=on`:** job kecil `pilih-runner` di `ubuntu-24.04` (harus di GitHub, karena kalau di laptop ia ikut antre) memutuskan `runs-on` untuk job `check`:
  - Baca status runner `ssn` lewat API (`/repos/{owner}/{repo}/actions/runners`) dan hitung run CI/Migrasi yang sedang antre atau jalan di laptop.
  - Bila ada runner laptop online yang tidak sibuk dan tidak ada run lain yang sedang menunggu runner laptop → laptop. Selain itu → `ubuntu-24.04` dengan jalur `ci`.
  - **Batas menit:** baca pemakaian Actions bulan berjalan lewat API billing. Bila ≥ 1.500 menit, atau API gagal dibaca, pilih **laptop** (lebih baik antre daripada jatah habis). Tulis angkanya ke `$GITHUB_STEP_SUMMARY`.
  - Bila API runner gagal dibaca → laptop.
  - Logika pemilihan ditulis sebagai skrip Python di `scripts/ci/` dengan unit test (ikut `python3 -m unittest discover -s scripts/ci`): semua runner sibuk → github; ada runner kosong → laptop; menit ≥ 1.500 → laptop; API galat → laptop; `CI_RUNNER=github` → github.
- **Kunci akses:** `GITHUB_TOKEN` tidak bisa membaca daftar runner self-hosted maupun billing. Pakai secret `RUNNER_STATUS_TOKEN` (fine-grained token, repo ini saja). Di DEV, tulis **izin minimum yang tepat** (mis. Administration: read untuk runner, plus izin baca billing yang dibutuhkan endpoint itu; verifikasi ke dokumentasi GitHub, jangan menebak). Juga tulis langkah klik demi klik untuk Owner membuat token dan menempelnya di Settings → Secrets → Actions. **Jangan** membuat, meminta, atau mencetak token sendiri.
- Job `check` di Ubuntu harus lulus dengan perilaku sama seperti di laptop (jalur CI GitHub pernah dipakai sebelum 29 Nov; pastikan masih jalan: Docker/Supabase, Playwright tiga proyek, `uji-cadangan`).
- Komentar di bagian `on:` `ci.yml` diperbarui: CI cabang sekarang dijalankan PM begitu agent push (owner 6 Des), bukan setelah owner OK.

### 3. Sebab uji browser lambat dan gagal
- Baca log tiga run di atas. Jawab dengan bukti:
  1. Kenapa job antre 74–107 menit: apakah kedua runner benar-benar sibuk saat itu (run apa saja), atau runner menganggur tetapi tidak mengambil job (catatan lama: kadang perlu restart layanan runner)?
  2. Kenapa langkah "Uji browser di tiga proyek" butuh 38–52 menit (normal ±15) dan tes apa yang gagal di 47623583746 dan 47620859311. Apakah karena laptop kelebihan beban (dua job + agent lokal bersamaan) atau kegagalan nyata?
- Bila ada perbaikan murah yang jelas dan masih di wilayah berkas (mis. batas worker Playwright saat dua job jalan bersamaan), kerjakan dan ukur. Hal di luar wilayah cukup ditulis sebagai usulan di DEV.

## Wilayah berkas
`.github/workflows/ci.yml`, `.github/workflows/staging.yml` (hanya batas waktu), skrip dan tes baru di `scripts/ci/`, `scripts/ci/playwright.mjs` (hanya bila perlu untuk butir 3), `docs/modul/platform/DEV-P17.md`, `QA-P17.md`. Tidak menyentuh `apps/`, migrasi, atau workflow cadangan/Prod.

## Kriteria selesai
1. `timeout-minutes` terpasang. Semua job CI punya batas yang masuk akal.
2. Langkah 0 dijalankan dan hasilnya (diterima/ditolak, dengan pesannya) tercatat di DEV.
3. Dengan `CI_LIMPAH` kosong, CI berperilaku persis seperti sekarang. Bukti: satu run cabang hijau di laptop.
4. Skrip pilih-runner + unit test lulus. Bila langkah 0 diterima: bukti satu run yang memilih laptop dan satu run yang memilih Ubuntu (mis. dipaksa lewat input `workflow_dispatch` khusus uji), keduanya hijau.
5. DEV berisi: jawaban butir 3 dengan nomor run/baris log, izin token minimum, langkah klik untuk Owner, dan perkiraan menit Ubuntu per run.
6. `pnpm typecheck && pnpm lint && pnpm test && pnpm build` lulus. Commit dan push `codex/p17`, lalu kirim laporan.

## Cara uji (PM)
- Tinjau diff: tidak ada `apps/`, token tidak tercetak, logika gagal-aman selalu memilih laptop.
- Jalankan CI cabang. Setelah hijau, PM boleh menggabungkan (cabang tanpa `apps/`). `CI_LIMPAH` baru dinyalakan setelah Owner memasang `RUNNER_STATUS_TOKEN`.
