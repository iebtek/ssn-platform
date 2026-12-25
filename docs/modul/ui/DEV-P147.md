# DEV-P147 · Tabel belang dan warna filter Status

Cabang `codex/p147`. Hanya tampilan, tanpa migrasi, pustaka baru, atau perubahan data.

## P147 · Tabel tidak belang di mode gelap
- CSS acuan `referensi-p147/tabel-beku.css.txt` disalin ke `apps/web/app/central-kitchen/_bersama/tabel-beku.css` (hanya komentar judul yang disesuaikan) dan diimpor sekali di `globals.css`.
- `stok-opname/rincian-opname.css`: pembungkus `.opname-tabel` mengecat latarnya sendiri, jadi diberi `--latar-tabel` yang sama. Tanpa ini sel bekunya mengikuti warna kartu.
- Sumber lain yang diaudit (`tabel-geser.css`, `isian.css`, `tabel.tsx`, `kartu-ringkas-bertab.tsx`, inventori-stok, bahan-baku, `tabel-pola.tsx`, `stock-table.tsx`) tidak diubah.
- Layar contoh: CSS mockup yang disetujui. Tidak ada tata letak, tombol, atau dialog baru.
- Hub: `design-system/tabel.html`.
