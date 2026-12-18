# DEV P125 — Batas waktu Chromium (1280)

Batas job `browser-chromium` di `.github/workflows/ci.yml` naik dari 24 ke 40 menit. Perubahan workflow hanya mencakup nilai itu dan dua baris komentar dalam job tersebut.

## Dasar perubahan

| Run rujukan dari brief | Durasi Chromium (1280) | Hasil |
| --- | ---: | --- |
| `main` `24837b39` | 20 menit | Lulus |
| `main` `e606dc9c` | 22 menit | Lulus |
| `codex/p119` | 16 menit | Lulus |
| `codex/p124` | 17 menit | Lulus |
| `codex/p122` `55b0dd16` | 24,5 menit | Dibatalkan oleh batas waktu |

## Usulan lanjutan

Evaluasi pembagian tes Chromium ke beberapa job paralel seperti WebKit. Usulan ini perlu pengukuran durasi per bagian dan biaya waktu persiapan sebelum diterapkan.

## Sisa untuk PM

Jalankan CI manual untuk SHA yang dipush. Tambahkan tautan run, hasil CI, dan durasi aktual Chromium (1280) ke [QA-P125.md](QA-P125.md) setelah run selesai.
