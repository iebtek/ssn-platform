# QA P78 · Kamera tiruan Freelance

Uji lokal C#2 memakai macOS arm64, Playwright 1.65.1 dan Supabase jalur 2 dengan Storage aktif. Semua data dibuat oleh fixture lokal.

| Kriteria | Hasil dan bukti |
| --- | --- |
| Diagnosis log lama | Terverifikasi. CI P56 #48999878765 gagal saat membuka kamera untuk selfie pulang. CI P56 #48997415163 dan pembanding `main` lulus tes ini. Bukti per job ada di [DEV P78](DEV-P78.md). |
| Reproduksi versi awal | Gejala Potret belum terulang pada 20 putaran lokal dengan enam worker. Ada 10 kegagalan fokus kolom formulir sebelum kamera dibuka. Percobaan media terisolasi menunjukkan video versi lama belum menerima gambar saat lukisan ditahan. |
| Alur kamera dan pemeriksaan | Lulus. Tes formulir memeriksa selfie masuk dan pulang. Tes offline memeriksa kedua selfie dan sinkronisasi. Potret tetap harus aktif sebelum diklik, lalu foto dipakai dan Ringkasan muncul. Pemeriksaan memakai batas 5 detik dan retry sesuai konfigurasi semula. |
| WebKit 360, seluruh spesifikasi 20 putaran berurutan | Lulus tanpa retry. 120 lulus, 0 gagal dalam 3,6 menit. Empat tes yang sejak awal hanya untuk Chromium 360 tercatat 80 kali sebagai dilewati dan dijalankan pada Chromium 360. |
| Chromium 360 dan 1280 | Lulus. Chromium 360 mencatat 10 lulus dalam 9,7 detik, termasuk cek SQL dan daftar rute. Chromium 1280 mencatat 6 lulus dalam 7,5 detik dan 4 dilewati oleh pembatas yang sudah ada. |
| Typecheck, lint, unit, dan build | Lulus. Typecheck 4 paket, lint 0 error dan 2 peringatan lama pada berkas mockup HRD, 386 tes unit lulus dan 2 tes bawaan dilewati, build 68 halaman statis. |
| CI `codex/p78` termasuk WebKit (3/3) | Menunggu pemeriksaan PM setelah push. |
| CI P56 setelah menerima perubahan P78 | Menunggu integrasi dan pemeriksaan PM. |

```sh
SSN_JALUR=2 pnpm jalur test tests/p51-freelance.spec.ts --project=webkit-360 --repeat-each 20 --workers 1 --retries 0
SSN_JALUR=2 pnpm test:e2e:cepat tests/p51-freelance.spec.ts
SSN_JALUR=2 pnpm jalur test tests/p51-freelance.spec.ts --project=chromium-1280
```

Kamera HP asli di luar pengujian ini. Penyebab internal video gagal mulai di runner Linux belum terlihat pada log lama. Percobaan lokal membuktikan ketergantungan kamera tiruan lama pada lukisan pertama.
