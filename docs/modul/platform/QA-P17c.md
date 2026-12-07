# QA P17c — C#2

- `actionlint`, `git diff --check`, 14 tes Python pemilih/cakupan, 7 tes Node reporter/worker, serta `pnpm typecheck`, `pnpm lint`, `pnpm test` dan `pnpm build` lulus.
- Pemeriksaan argumen membuktikan suite laptop mendapat batas 45 menit dan tetap memakai semua profil. Chromium hosted tetap per profil. WebKit hosted tetap shard 1/3 dengan batas 18 menit.
- `playwright test --list --grep-invert 'alamat kosong'` memuat 1.159 kasus. Hanya daftar tes yang dibaca supaya laptop agent lain tidak terbebani suite penuh.
- Cek baca-saja menemukan `CI_LIMPAH=on`, 336/1.500 menit dari akun CLI Owner, dan keputusan laptop dengan satu runner kosong. Keputusan positif mengalihkan ke Ubuntu dan kondisi API gagal diperiksa dengan unit test. Token workflow perlu dibuktikan lewat log baru saat PM menjalankan CI.
- CI penuh sesudah revisi, durasi nyata laptop, dan rincian kegagalan yang dulu terpotong masih menunggu run PM. [Pengukuran DEV](DEV-P17c.md)
