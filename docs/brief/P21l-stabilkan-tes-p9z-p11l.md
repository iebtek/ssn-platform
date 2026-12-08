# P21l: Stabilkan tes browser P9z dan P11l

> PM 8 Des 2026, ACC Owner (1 A). Cabang `codex/p21l` dari `origin/main`. **Tanpa `apps/`** dan tanpa migrasi.
> **Tujuan:** CI tidak lagi merah karena tes yang goyah, supaya cabang yang benar (sekarang P21k) tidak tertahan.

1. `tests/p9z-bahan-bisa-dijual.spec.ts:51` gagal di CI `main` run `48021500925` (percobaan 1, `webkit-360`, `toBeChecked` baris 119) dan CI P21k run `48041575558` (percobaan 4, `chromium-1280`).
2. `tests/p11l-alur-satu-hari.spec.ts:19` goyah di `webkit-360` (run `48041575558` percobaan 4).
3. Cari **akar penyebab** dulu dari log dan jejak (mis. form belum selesai memuat saat dibaca). Perbaiki dengan menunggu keadaan yang tepat. Jangan menambah `retries`, melewati tes, menghapus asersi, atau sekadar memperbesar timeout.
4. Bila ternyata penyebabnya bug aplikasi (mis. nilai tersimpan tertimpa saat dimuat), **jangan ubah `apps/`**: laporkan ke PM beserta cara mereproduksinya.
5. Buktikan dengan pengulangan (`--repeat-each` minimal 5) di `webkit-360` dan `chromium-1280`. Tulis `docs/modul/platform/DEV-P21l.md` dan `QA-P21l.md`. Commit dan push cabang.
