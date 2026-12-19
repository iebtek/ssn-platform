# DEV P126 · CI fixture P90 dan image Docker

## Butir 1 · Diagnosis fixture P90

Brief meminta bukti log CI yang mengaitkan pesan `could not obtain lock on public.undangan` atau `could not obtain lock on hrd.kerusakan` dengan run dan job tertentu sebelum berkas tes P90 diubah.

Pemeriksaan yang dilakukan:

- `docs/modul/ui/QA-P123.md` memuat catatan bahwa run `50229378711` mengalami dua pesan kunci tersebut saat pengisian fixture P90.
- Akses langsung ke halaman run `50229378711` dan dua run pembanding melalui GitHub tidak tersedia di sandbox.
- Percobaan `gh run view 50229378711 --repo iebtek/ssn-platform --log-failed` juga gagal karena API GitHub tidak dapat diakses.

Setelah dua upaya akses log, gejala belum dapat dibuktikan dari log CI yang dapat diverifikasi dengan run, job, dan kutipan pesan. Sesuai brief, tidak ada perubahan pada tes P90, skrip fixture P90, atau SQL kunci. Asersi, pemeriksaan `NOWAIT`, dan cakupan tes tetap dipertahankan.

## Butir 2 · Ketahanan unduhan image

Dilanjutkan setelah diagnosis butir 1. Rincian perubahan dan hasil uji akan ditambahkan setelah implementasi.

## Sisa untuk PM

PM perlu menyediakan atau memeriksa ulang log CI yang dapat diakses untuk memastikan apakah pesan kunci P90 benar-benar berasal dari run dan job yang dicatat di `QA-P123.md`.
