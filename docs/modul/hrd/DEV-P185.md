# DEV-P185 · Kamera tiruan WebKit CI

## Tujuan

Menjaga tes kamera tiruan P46, P51, dan P123 tetap tegas pada WebKit CI tanpa mengubah aplikasi.

## Diagnosis

CI `main` #52414727320, job WebKit (2/3) #162135247544, gagal pada `tests/p46-absen.spec.ts:427` saat `selfie()` menunggu video mulai memutar bingkai selama batas waktu yang sudah ada. P183 sudah mengubah helper bersama menjadi `captureStream(0)` dengan `requestFrame()` manual. Log diagnosis P183 menunjukkan track tetap `live` dan video `paused: false`, tetapi `readyState` tetap `0` tanpa `loadedmetadata` atau `playing`. Ini menempatkan kegagalan di pengiriman bingkai dari kamera tiruan sebelum asersi aplikasi berjalan.

WebKit runner CI memakai Ubuntu 24.04 pada job `browser-webkit`, sementara uji lokal P183 memakai WebKit macOS. Jalur `captureStream(0)` membutuhkan dukungan `requestFrame()` manual. Perbedaan implementasi WebKit runner dan macOS menjadikan jalur manual ini tidak cocok sebagai satu-satunya sumber bingkai.

## Perubahan

`tests/kamera-tiruan.ts` kini memakai `captureStream(10)`, sesuai interval gambar 100 ms yang sudah ada. Stream meminta bingkai otomatis, sehingga helper tidak bergantung pada `requestFrame()` manual. Bingkai awal tetap dilukis sebelum stream dibuat. Perubahan hanya berlaku untuk test helper yang dipakai P46, P51, dan P123.

Asersi `!paused && readyState >= HAVE_CURRENT_DATA`, `currentTime > 0`, batas waktu 5 detik, dan pengaturan retry tetap sama. Tidak ada perubahan pada `apps/`, Supabase, migrasi, RLS, workflow, atau data.

## Bukti dan batas diagnosis

- Baseline P183 ada pada SHA `623ac2bc`.
- Bukti pemicu berasal dari CI `main` #52414727320 dan job WebKit (2/3) #162135247544.
- Riwayat P183 mencatat `readyState: 0`, tanpa event `loadedmetadata`/`playing`, pada kegagalan kamera.
- Probe WebKit lokal di mesin ini tidak bisa dipakai sebagai pembanding karena proses WebKit macOS abort oleh sandbox sebelum halaman dibuka.
- Bukti akhir lint dan tipe lokal ada pada commit perubahan. Validasi hosted WebKit harus dilihat pada CI cabang SHA baru.

## Commit

- `567bc98d` — `test(p185): pakai laju bingkai otomatis untuk WebKit`

## Sisa untuk PM

- Periksa CI cabang pada SHA dokumentasi terbaru, terutama WebKit (2/3), P46, P104, P51, dan P123.
- Jangan mengulang workflow P179. Gerbang main sesudah penggabungan tetap menjadi keputusan PM dan Owner.
