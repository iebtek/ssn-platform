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
