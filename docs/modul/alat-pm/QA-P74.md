# QA P74 · Status tugas Panel Monitoring

| Butir | Hasil dan bukti |
| --- | --- |
| 1. Logika | Lolos. Python memeriksa To Do bernomor dan tanpa nomor, bug tampungan, bug yang masuk antrean, bug mendesak dengan dan tanpa nomor, serta tiga pemicu Menunggu aba-aba. Snapshot memuat baris `ide`, `bug`, `tugas`, modul, catatan, dan pipa yang di-escape. Sumber hilang, UTF-8 rusak, tabel hilang, dan baris rusak memicu peringatan tanpa menghilangkan tugas papan. |
| 2. Tampilan | Lolos di Chrome 1280 dan 360 px. Opsi To Do dan Menunggu aba-aba masing-masing muncul satu kali, hitungan tab mengikuti filter, antrean tetap bernomor, dan baris Backlog Markdown tampil dengan `–` tanpa tautan. Status tetap kolom kedua di HP dan gulir horizontal terbatas pada tabel. |
| 3. Konsistensi | Lolos. Data contoh web dan ringkasan terminal memakai label baru. `ringkas_pm.py` dan `cek-pm.sh` diperiksa. Referensi `queued` pada job GitHub Actions tetap berlaku. |
| 4. Tes dan tangkapan | Lolos lokal. **128 tes Python** alat PM, **2 tes Chrome P74**, dan **2 tes regresi judul P73** di Chromium dan WebKit. Tangkapan memakai data fiktif dan tema gelap bawaan panel. |

`pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus. `pnpm test` dan `pnpm build` memakai hasil cache. Lint mencatat dua peringatan lama pada mockup HRD. Playwright untuk panel dijalankan langsung melalui tes alat PM.

[Chrome 1280 px](qa-screenshot/p74/tugas-status-1280.png) · [Chrome 360 px](qa-screenshot/p74/tugas-status-360.png)

## Tambahan (Owner 12 Des)

| Butir | Hasil dan bukti |
| --- | --- |
| 5. Logika dependensi | Lolos. Kartu bertanda ⏸ dan kartu siap antre tetap Terhambat ketika cabang dependensi baru masuk `main` lokal. Setelah `origin/main` maju, kartu pertama menjadi Menunggu aba-aba dan kartu kedua masuk antrean To Do. Urutan status terjaga. |
| 6. Tes | Lolos. Repo Git sementara membuktikan pemeriksaan leluhur, cabang riwayat agent, dan rujukan remote `codex/bug-n`. Teruji juga bukti dari `prod` dan Selesai, daftar dengan kode tak dikenal dan duplikat, batas tiga kode dengan `+n`, dan snapshot tetap tersedia saat Git atau rujukan gagal. |
| 7. Tampilan dan bukti | Lolos. Chrome 1280 dan 360 px memeriksa filter Terhambat dan teks `Menunggu P49 digabung` dari data contoh. Tabel HP digeser sampai kolom Menunggu siapa. Kode tetap beku. |

Uji ulang setelah tambahan P74 mencakup **132 tes Python**, **2 tes Chrome P74**, dan **2 tes regresi judul P73**. Keempat pemeriksaan pnpm lulus.

[Dependensi Chrome 1280 px](qa-screenshot/p74/tugas-dependensi-1280.png) · [Dependensi Chrome 360 px](qa-screenshot/p74/tugas-dependensi-360.png)

## Regresi bukti Git P74.5

Repo sementara mereproduksi dua kegagalan awal. Cabang tanpa commit sendiri keliru dianggap sudah beres saat berada tepat di kepala `origin/main` maupun saat `origin/main` maju. Setelah perbaikan, kedua keadaan tetap **Terhambat**, dan cabang berisi commit yang sudah digabung dengan `--no-ff` membuka dependensi. Kegagalan membaca jalur induk pertama atau memeriksa leluhur tetap menghasilkan peringatan dan snapshot yang bisa dibuka. Daftar `prod` tetap menjadi bukti langsung. Seluruh **133 tes Python** alat PM lulus.

## Belum terbukti

Data papan live, pemasangan pada salinan alat PM, HP fisik, dan hasil CI cabang. CI cabang dijalankan PM setelah push.
