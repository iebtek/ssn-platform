# DEV P126 · CI fixture P90 dan image Docker

## Butir 1 · Diagnosis fixture P90

Brief meminta bukti log CI yang mengaitkan pesan `could not obtain lock on public.undangan` atau `could not obtain lock on hrd.kerusakan` dengan run dan job tertentu sebelum berkas tes P90 diubah.

Pemeriksaan yang dilakukan:

- `docs/modul/ui/QA-P123.md` memuat catatan bahwa run `50229378711` mengalami dua pesan kunci tersebut saat pengisian fixture P90.
- Akses langsung ke halaman run `50229378711` dan dua run pembanding melalui GitHub tidak tersedia di sandbox.
- Percobaan `gh run view 50229378711 --repo iebtek/ssn-platform --log-failed` juga gagal karena API GitHub tidak dapat diakses.

Setelah dua upaya akses log, gejala belum dapat dibuktikan dari log CI yang dapat diverifikasi dengan run, job, dan kutipan pesan. Sesuai brief, tidak ada perubahan pada tes P90, skrip fixture P90, atau SQL kunci. Asersi, pemeriksaan `NOWAIT`, dan cakupan tes tetap dipertahankan.

## Butir 2 · Ketahanan unduhan image

Kondisi sebelum perubahan:

- `scripts/lokal/image-edge.mjs` mencoba `docker pull` sekali lagi secara langsung setelah percobaan pertama gagal.
- Image tetap `public.ecr.aws/supabase/edge-runtime:<versi dari Supabase CLI>`. Tidak ada nama atau versi image yang diganti.
- Log CI pada run `50226393631` dan `50179597081` memuat `toomanyrequests: Rate exceeded` saat unduhan image Supabase.

Perubahan pada commit butir 2:

- Menunggu 5 detik sebelum retry kedua `docker pull` agar pembatasan registry punya jeda singkat untuk pulih.
- Percobaan kedua tetap melempar error terakhir bila gagal. Tidak ada cache, login registry, akun, kunci, token, atau rahasia baru.
- Hanya `scripts/lokal/image-edge.mjs` yang berubah. Workflow tidak perlu diubah karena helper itu sudah menjadi jalur unduhan yang dipakai pemeriksaan lokal/CI.

Hasil uji lokal:

- `node --test scripts/lokal/image-edge.test.mjs` lulus 3/3.
- `PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s scripts/ci` lulus 22/22.
- `git diff --check` lulus.

CI branch `codex/p126` belum dapat diverifikasi pada saat dokumen ini dibuat. Tiga run CI berurutan pada SHA tugas masih menjadi pemeriksaan PM setelah push.

## Sisa untuk PM

PM perlu menyediakan atau memeriksa ulang log CI yang dapat diakses untuk memastikan apakah pesan kunci P90 benar-benar berasal dari run dan job yang dicatat di `QA-P123.md`.

Pemeriksaan wajib `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, dan `pnpm test:e2e:cepat` belum dapat dijalankan karena `pnpm` tidak terpasang di sandbox. Tidak ada layar yang berubah, sehingga uji layar cepat tidak memiliki berkas tes yang relevan.
