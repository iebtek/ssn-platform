# P39: Uji browser CI cabang lewat batas 45 menit

> Dibuat PM 10 Des 2026 (tugas teknis, wewenang PM sesuai aturan Owner 10 Des). Cabang `codex/p39` dari `origin/main`. Tidak mengubah perilaku `apps/` maupun aturan bisnis.

**Tujuan:** CI cabang harus bisa hijau di percobaan pertama walau dua atau tiga cabang jalan bersamaan. Sekarang setiap cabang kena batas waktu, padahal tesnya lulus. Akibatnya gabung tertunda berjam-jam dan jatah penerusan otomatis agent habis untuk masalah yang bukan kode.

**Bukti (10 Des):**
- CI `48443183186` (P37) dan `48449163925` (P38): 1.309 lulus, 1 flaky lulus saat ulang, tetapi langkah "Uji browser sesuai profil dan cakupan" gagal karena `--global-timeout 2700000` (45 mnt) tercapai.
- Durasi CI cabang 45–88 menit. Job `check` sempat antre 30 menit menunggu runner.
- Batas job `check` 55 mnt di runner laptop (`ci.yml` baris ±52), sedangkan batas global Playwright 45 mnt.
- Satu penyebab lambat sudah diperbaiki di P36: view `ck_stok_saldo` memanggil `boleh_lihat_harga()` per baris (katalog Acuan 4 dtk → 6,5 ms, migrasi `20261210002300`).

**Diminta:**
1. Ukur dari log CI tadi dan dari `main` setelah P36: waktu per proyek (chromium-360, chromium-1280, webkit-360), 20 tes terlama, jumlah worker yang dipilih `jumlahWorker`, waktu antre.
2. Cari kueri atau view lain yang dipanggil per baris seperti `ck_stok_saldo`, terutama yang sering dibuka tes. Perbaiki dengan pola yang sama: aturan akses tetap sama dan dibuktikan dengan tes SQL.
3. Buat uji browser CI cabang selesai dengan cadangan waktu yang wajar, mis. bagi rangkaian Chromium seperti WebKit (shard), atur ulang batas global supaya selaras dengan batas job, kurangi tes yang menguji hal sama di tiga proyek. **Jangan membuang pemeriksaan atau melemahkan asersi.** Tes yang dipindah ke satu proyek saja harus disebut di DEV beserta alasannya.
4. Biaya tetap Rp0: jangan melewati 1.500 menit GitHub per bulan.

**Wilayah berkas:** `.github/workflows/ci.yml`, `playwright.config.ts`, `scripts/ci/**`, `scripts/ck/**`, `tests/**` (hanya penataan, bukan pelemahan), `supabase/migrations/` (hanya percepatan kueri/view, rentang P39), `supabase/tests/`, `docs/modul/platform/DEV-P39.md`.

**Selesai bila:**
- Angka sebelum/sesudah tercatat di `docs/modul/platform/DEV-P39.md`.
- Satu CI cabang `codex/p39` hijau di percobaan pertama, dengan uji browser di bawah ±30 menit saat runner tidak dipakai cabang lain.
- Lint, typecheck, unit, SQL, dan uji bersamaan lulus.
