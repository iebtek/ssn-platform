# QA P74 · Status tugas Panel Monitoring

| Butir | Hasil dan bukti |
| --- | --- |
| 1. Logika | Lolos. Python memeriksa To Do bernomor dan tanpa nomor, bug tampungan, bug yang masuk antrean, bug mendesak dengan dan tanpa nomor, serta tiga pemicu Menunggu aba-aba. Snapshot memuat baris `ide`, `bug`, `tugas`, modul, catatan, dan pipa yang di-escape. Sumber hilang, UTF-8 rusak, tabel hilang, dan baris rusak memicu peringatan tanpa menghilangkan tugas papan. |
| 2. Tampilan | Lolos di Chrome 1280 dan 360 px. Opsi To Do dan Menunggu aba-aba masing-masing muncul satu kali, hitungan tab mengikuti filter, antrean tetap bernomor, dan baris Backlog Markdown tampil dengan `–` tanpa tautan. Status tetap kolom kedua di HP dan gulir horizontal terbatas pada tabel. |
| 3. Konsistensi | Lolos. Data contoh web dan ringkasan terminal memakai label baru. `ringkas_pm.py` dan `cek-pm.sh` diperiksa. Referensi `queued` pada job GitHub Actions tetap berlaku. |
| 4. Tes dan tangkapan | Lolos lokal. **128 tes Python** alat PM, **2 tes Chrome P74**, dan **2 tes regresi judul P73** di Chromium dan WebKit. Tangkapan memakai data fiktif dan tema gelap bawaan panel. |

`pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus. `pnpm test` dan `pnpm build` memakai hasil cache. Lint mencatat dua peringatan lama pada mockup HRD. Playwright untuk panel dijalankan langsung melalui tes alat PM.

[Chrome 1280 px](qa-screenshot/p74/tugas-status-1280.png) · [Chrome 360 px](qa-screenshot/p74/tugas-status-360.png)

## Belum terbukti

Data papan live, pemasangan pada salinan alat PM, HP fisik, dan hasil CI cabang. CI cabang dijalankan PM setelah push.
