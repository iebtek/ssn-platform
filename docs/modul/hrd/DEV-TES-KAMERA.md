# DEV TES-KAMERA · Stabilkan kamera tiruan

## P46 · Telusuri selfie kedua

Pada run CI WebKit 360, tes P46 dan retry-nya gagal di selfie kedua saat luring. Video punya track `live`, `paused: false`, dan waktu putar sudah mencapai sekitar 5 detik. Nilai `readyState` masih 0 dan belum ada `loadedmetadata` atau `playing`. Titik macetnya ada sebelum video menerima data dari kamera tiruan. Kode aplikasi sudah memanggil `play()` setelah memasang setiap stream. [Log job CI](https://github.com/iebtek/ssn-platform/actions/runs/52317183501/job/161829155994)

Pola lama mengatur permintaan bingkai dan penggambaran dengan dua timer terpisah. WebKit memeriksa apakah bingkai sudah diminta saat hendak menangkap perubahan kanvas. P46 kini memakai `captureStream(0)` dan memanggil `requestFrame()` tepat sebelum melukis setiap 100 ms, agar keduanya dijadwalkan bersama. Interval dihentikan saat track ditutup. [Implementasi WebKit](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/Modules/mediastream/CanvasCaptureMediaStreamTrack.cpp)

Percobaan awal di WebKit macOS dengan kode lama lulus 20 dari 20 untuk kasus P46 yang gagal di CI dan kasus P123 yang membuka kamera dua kali. Log CI mengonfirmasi gejala pada aliran bingkai. Pemicu internal pada runner CI belum terulang secara lokal.

## P46, P51, P123 · Satu pembantu (UT-4)

`tests/kamera-tiruan.ts` menjadi sumber bersama untuk kamera sintetis Absen, Freelance, dan alur pulang cepat dari Absen serta Beranda. Ketiganya memakai gambar sintetis P46. P46 tetap menolak permintaan pertama pada skenario izin, sementara pengaturan GPS dan asersi tiap tes tetap berada di berkas asal.
