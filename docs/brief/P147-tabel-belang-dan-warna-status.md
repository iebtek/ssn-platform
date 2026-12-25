# P147 + P148 · Tabel tidak belang di mode gelap, warna filter Status seragam (cabang `codex/p147`)

**Tujuan:** tampilan Staging sama dengan mockup yang sudah disetujui. **LOCK P147 dan P148** (Owner 25 Des 2026; keputusan 222 A dan 230 A). Hanya tampilan; tanpa database, aturan, atau data.

## Butir (satu commit per butir)
1. **P147 tabel belang (mode gelap).** Sel/kolom beku memakai `--background`, padahal kartu dan popup berlatar lain. Sel beku dan baris mengikuti warna wadahnya, termasuk sorotan baris, menu terbuka, dan baris terpilih; tabel di popup/popover mengikuti warna bidang isian. Acuan: `docs/modul/ui/referensi-p147/tabel-beku.css.txt` (CSS mockup, jadikan satu tempat bersama di aplikasi). Audit sumber: `tabel-geser.css`, `isian.css`, `tabel.tsx`, `kartu-ringkas-bertab.tsx`, inventori-stok, bahan-baku, tabel-pola, stock-table. Mode terang tidak boleh berubah.
2. **P148 warna filter Status.** Setiap nama status yang muncul di popup filter Status di menu aplikasi harus punya warna dan ikon sama dengan labelnya di tabel: daftarkan yang belum ada di `apps/web/app/central-kitchen/_bersama/status.tsx`. Cek dulu; sebagian sudah ditambahkan P139. Jangan mengubah warna status yang sudah ada.

## Aturan UI
Hub (`docs/panduan/design-system/`) diperbarui bila komponen bersama berubah. Status, galat, dan bahaya tidak ikut tone.

## Cara uji Owner
Mode gelap, HP dan laptop: geser tabel di Inventori Stok, Bahan Baku, Pengantaran barang, dan satu popup berisi tabel; tidak ada kotak belang. Buka filter Status di beberapa menu; semua pilihan berwarna.

## Selesai bila
typecheck, lint, tes unit, build, tes browser terkait 360 dan 1280 lulus; tangkapan sebelum/sesudah mode gelap di `docs/modul/ui/qa-screenshot/p147/`; DEV/QA-P147 di `docs/modul/ui/`; cabang di-push.
