# QA P67 · CI cabang lebih ringan

| Kriteria brief | Hasil | Bukti |
| --- | --- | --- |
| 1. Ukur P46, P52, P59 | Lulus | Tiga diff historis dan daftar spec di revisi masing-masing menghasilkan suite penuh sebelum perubahan. Rinciannya ada di [DEV-P67](DEV-P67.md). |
| 2. Browser cabang fokus, SQL tetap penuh | Lulus lokal | `test_checks.py` lulus 5 tes. Replay menghasilkan P46 7/130, P52 7/130, P59 13/131 spec. Tes memastikan migrasi dan spec SQL satu modul menyalakan job database dan memilih browser terkait. Jalur bersama atau tanpa padanan tetap memilih suite penuh. |
| 3. Push kode ke main tetap penuh | Lulus lokal | Tes memakai `PUSH_BEFORE` yang valid dengan diff modul Absen dan migrasi, lalu mendapat semua pemeriksaan dan daftar spec kosong (suite penuh). Skenario push dokumen saja masih melewati pemeriksaan. |
| 4. Tes goyah | Lulus lokal | Lima spec menjalankan 17/17 kasus Chromium 360 tanpa retry, dengan Storage dan fungsi Edge contoh aktif di jalur 3. Kasus alur Stok juga lulus 2/2 di Chromium 1280 dan WebKit 360 tanpa retry. Temuan lama dan yang belum terkonfirmasi ada di DEV. |
| 5. Runner GitHub dan cadangan laptop | Lulus pemeriksaan sintaks | `actionlint` memeriksa CI, Staging, dan Cadangan, dengan pengecualian label lokal `ssn`. Tes utilitas pembagian profil dan laporan browser lulus 10/10. Eksekusi di Ubuntu dan pemindahan ke satu laptop belum diuji di Actions. |
| 6. Catat durasi CI cabang | Lulus | Run 48824197273 pada `895a4e94` hijau dengan suite penuh. Rincian durasi ada di bawah. |

| Run pembanding | Durasi sebelum | Durasi sesudah |
| --- | ---: | --- |
| P46 | 67 menit | Belum diukur ulang |
| P52 | 42–85 menit | Belum diukur ulang |
| P59 | 87 menit | Belum diukur ulang |
| P66 | 63 menit | Belum diukur ulang |
| main | 106 menit | Belum diukur ulang |
| P67 | Cabang baru | 61 menit 37 detik · suite penuh · run 48824197273 hijau |

[Run 48824197273](https://github.com/iebtek/ssn-platform/actions/runs/48824197273) pada `895a4e94` hijau dalam 61 menit 37 detik sejak dibuat sampai selesai (16:22:25–17:24:02 UTC). Total mencakup antre awal sekitar 3 menit dan antre tambahan job `check` sekitar 5 menit. Job `check` berjalan 41 menit 32 detik, WebKit (laptop) 19 menit 29 detik, dan `uji-cadangan / bukti` sekitar 1 menit.

Run ini menjalankan suite browser penuh karena P67 mengubah `.github/workflows/` dan `scripts/ci/`. Bukti pengurangan cakupan berasal dari replay `checks.py`: P46 dan P52 masing-masing 7 dari 130 berkas spec, dan P59 13 dari 131. Penghematan waktu CI per modul belum diukur.

`pnpm typecheck`, `pnpm lint`, `pnpm test`, dan build lewat `pnpm jalur build` lulus. Lint mencatat dua peringatan lama di mockup HRD. Suite Python `scripts/ci` lulus 17/17. Percobaan Playwright pertama dihentikan setelah ditemukan Storage jalur 3 belum aktif. Uji diulang dengan konfigurasi contoh yang sama dengan CI. Cakupan perubahan berupa pemilih CI, workflow, dan tes, jadi tidak ada tangkapan layar baru.

Tes penjaga Auth Staging lulus 11/11 dengan data contoh. pgTAP penuh lulus 2.642 pemeriksaan dari 72 berkas pada database sementara bersih di port jalur 3. Run pertama di volume jalur 3 yang telah berisi data uji menghasilkan kegagalan fixture, termasuk benturan data unik. Database sementara dibuat dari migrasi di cabang ini. Volume jalur 3 lama dipertahankan.

Eksekusi saklar pada GitHub-hosted, migrasi Staging di Ubuntu, dan fallback ke satu laptop belum diuji langsung.
