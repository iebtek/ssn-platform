# QA P9s — Ulang tes CI sekali saat browser crash

- Kelima unit penggolong lulus. Cakupan meliputi semua galat crash, campuran crash dan kegagalan biasa, timeout, interupsi, daftar ulangan yang berbeda, serta laporan kosong, hilang, atau rusak.
- Typecheck, lint, unit repo, dan build lulus. Lint membawa satu peringatan lama pada `tests/p8g3-kelompok-wa.spec.ts`.
- Spec Komponen Bersama lulus di tiga proyek lewat runner CI dengan `CI=true` di jalur 1. Tes cepat Chromium 360 lulus lewat perintah lokal.
- Simulasi memakai Playwright sungguhan di jalur 1. Tes sementara menutup WebKit lalu mencoba memakai halamannya. Berkas simulasi dihapus setelah uji.

| Simulasi | Hasil |
| --- | --- |
| Semua tes normal | Sekali jalan, status akhir 0. |
| WebKit tertutup sekali | Hanya tes WebKit yang gagal dijalankan kembali. Tes sehat tetap berjalan sekali per proyek. Status akhir 0. Log dan ringkasan mencatat `[webkit-360] … browser tertutup — Target page, context or browser has been closed`. |
| WebKit tertutup dan `expect` gagal di Chromium | Satu putaran, status akhir 1, tanpa ringkasan pemulihan. |
| WebKit selalu tertutup | Dua percobaan total, status akhir 1, galat putaran kedua terlihat di log. |
| WebKit tertutup dengan `CI=false` | Satu putaran, status akhir 1, tanpa reporter tambahan. |

Run cabang GitHub Actions belum dijalankan. PM yang menjalankannya setelah push. Simulasi lokal menguji pesan target tertutup, sedangkan pesan protokol WebKit dari brief diuji melalui unit test.
