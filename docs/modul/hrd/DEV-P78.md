# DEV P78 · Kamera tiruan P51

## Diagnosis

| CI | Commit | Hasil tes formulir P51 |
| --- | --- | --- |
| [`main` #48962137134, WebKit 3/3](https://github.com/iebtek/ssn-platform/actions/runs/48962137134/job/150593541921) | `3e2ed09a` | Lulus pada percobaan pertama, 7.804 ms. |
| [P56 #48997415163, WebKit 3/3](https://github.com/iebtek/ssn-platform/actions/runs/48997415163/job/150705971443) | `3dcc0f12` | Lulus pada percobaan pertama, 5.178 ms. Job WebKit 1/3 gagal di tes lain. |
| [P56 #48999878765, WebKit 3/3](https://github.com/iebtek/ssn-platform/actions/runs/48999878765/job/150713802623) | `dee690d9` | Gagal dua kali dalam satu job Playwright. Potret masih nonaktif setelah 5.000 ms pada panggilan selfie kedua, saat absen pulang di baris 316. |
| [P56 #48999878765, job ulang](https://github.com/iebtek/ssn-platform/actions/runs/48999878765/job/150721035741) | `dee690d9` | Unduhan image Supabase gagal sebelum tes dimulai. |

PM mengonfirmasi acuan diagnosis adalah pembukaan kamera kedua pada job awal #48999878765. Pada kedua percobaan Playwright, alur berhasil melalui selfie masuk dan penyimpanan absen. Saat selfie pulang, dialog muncul tetapi tombol Potret masih nonaktif. Karena aksi Potret belum dipanggil, ini mengarah ke `siap` yang belum pernah disetel oleh `onPlaying` dalam jendela pengamatan. Log tidak merekam `loadedmetadata`, frame pertama, atau hasil autoplay. Kondisi lewat 5 detik juga tidak terekam.

Setiap pembukaan membuat kanvas dan stream baru. Penutupan dialog menghentikan track dan interval lama. Kamera tiruan lama mengembalikan aliran dari kanvas yang belum dilukis, lalu menggambar bidang yang sama setiap 100 ms. Pengiriman frame mengandalkan jadwal tangkap 8 fps dan jadwal lukis yang berbeda. Ini kandidat titik rapuh yang akan diuji.

## Reproduksi lokal

- Jalur C#2, macOS arm64, Playwright 1.65.1, WebKit 360. Versi awal: `SSN_JALUR=2 pnpm jalur test tests/p51-freelance.spec.ts --project=webkit-360 --repeat-each 20 --workers 6 --retries 0`. Hasilnya 110 lulus, 80 dilewati oleh pembatas Chromium yang sudah ada, dan 10 gagal di pemeriksaan fokus kolom formulir sebelum pembukaan kamera. Tidak ada kegagalan Potret dalam percobaan lokal ini.
- Percobaan media terisolasi pada WebKit yang sama, dengan dua pembukaan video `muted autoplay playsInline` dan penghentian track di antara keduanya. Kamera lama (interval lukis 100 ms) mencapai `loadedmetadata`, `loadeddata`, dan `playing` pada 288 ms dan 202 ms, keduanya sesudah gambar pertama. Saat interval lukis sengaja ditahan 30 detik, kedua video masih pada `readyState=0` tanpa tiga kejadian itu setelah 1 detik. Kanvas yang langsung diisi lalu melukis melalui `requestAnimationFrame` membuat kedua video mencapai `playing` pada 6 ms dan 25 ms. Ini menunjukkan ketergantungan yang bisa dihindari pada jadwal lukis awal. Alasan jadwal atau pemutaran gagal di Linux GitHub belum terverifikasi.
- Setup menjalankan Supabase lokal dengan Storage. Seed contoh CK gagal pada pemeriksaan peran pembelian. P51 menyiapkan data uji sendiri dan bisa dijalankan setelah build jalur 2.

## Bukti verifikasi

Dengan versi baru, `webkit-360 --repeat-each 20 --workers 1 --retries 0` lulus 20 putaran berurutan. Total 120 pemeriksaan lulus dan 0 gagal. Chromium 360 lulus 10 tes, termasuk empat tes khusus proyek itu, dan Chromium 1280 lulus 6 tes. Rincian perintah dan hasil ada di [QA P78](QA-P78.md).
