# DEV P94 · Checkpoint Logistik di WebKit 360

## 1. Reproduksi awal

Worktree `codex/p94` mulai dari `c0da4181`, dengan gabungan P91 `4d296077` sebagai induk. Perbandingan `babde9d6..4d296077` hanya menunjukkan dua berkas brief. Kode, fixture, konfigurasi Playwright, dan workflow sama pada kedua revisi.

Metadata GitHub menunjukkan WebKit (3/3) gagal dua kali pada [CI main #49530864185](https://github.com/iebtek/ssn-platform/actions/runs/49530864185) dan lulus pada [CI P91 #49519755453](https://github.com/iebtek/ssn-platform/actions/runs/49519755453). Ketiga job memakai instance GitHub Actions yang berbeda. Rincian galat awal berasal dari brief PM karena unduhan log tanpa autentikasi ditolak GitHub dengan HTTP 403.

Di macOS ARM64, Node 26.15.0 dan Playwright 1.65.1 memakai Supabase lokal jalur 2. Runner GitHub memakai Ubuntu 24.04 x64. Tiga kasus lama lulus **36/36** di WebKit 360 dengan `--repeat-each=12 --workers=3`, tanpa retry. Kasus penolakan duplikat dan dua kasus goyah masing-masing lulus 12 kali. Shard pembanding memakai `CI=true node scripts/lokal/jalur.mjs test --grep-invert 'alamat kosong' --project=webkit-360 --shard 3/3`. Hasil shard dicatat di QA.
