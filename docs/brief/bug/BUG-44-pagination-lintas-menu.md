# BUG-44 · Kontrol halaman terpotong lintas menu

Locked 14 Des 2026 · [P88 — Alur 3](../P88-revisi-uji-alur3.md).

**Cara melihat:** Buka Rekap dengan 117 baris sebelum klik otomatis. Pada 1280×720 kontrol terbawah melewati tepi 59 px, lalu tersisa 16 px setelah gulir. Tes lama mengukur ujung isi, bukan batas terlihat.

**Hasil diminta:** Perbaiki tata letak bersama. Buktikan setiap kontrol dan semua pemakai, termasuk tab, kartu, dialog dan rincian, data ambang/lebih satu/panjang, HP dan laptop. Uji gagal sebelum dan lulus setelah perbaikan.

**Acuan:** `apps/web/app/central-kitchen/_bersama/tabel.tsx:120,192,209`, `tests/p84-jarak-bawah.spec.ts:19`.

## Tangkapan

Lampiran Owner #414 tetap di luar repo publik; belum ada izin distribusi gambar.
