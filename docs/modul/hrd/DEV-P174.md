# DEV P174 · Stabilkan tes absen P104

## Butir 1 — diagnosis WebKit

[CI P173, WebKit (2/3)](https://github.com/iebtek/ssn-platform/actions/runs/52019813217/job/160841460403) mencatat percobaan pertama P104 gagal di `expect(potret).toBeEnabled()` setelah 5.000 ms. Diagnosis `P131-P46` mencatat `events: []`, `readyState: 0`, `paused: true`, dan `tracks: ["live"]`. Percobaan kedua lulus. Pada skenario P46 yang lulus di job yang sama, `loadedmetadata` diikuti `playing` dan `readyState` mencapai 3 atau 4.

Track `live` menunjukkan izin kamera tiruan berhasil dan aliran sudah terpasang pada video. Pada percobaan gagal, video belum menerima data untuk memulai playback sehingga `onPlaying` belum mengaktifkan Potret. Sejak P160, kamera tiruan mengisi kanvas sebelum `captureStream()` dan mengganti warna latar setiap bingkai. Setelah pemanggilan `captureStream()`, lukisan selanjutnya masih bergantung pada `requestAnimationFrame`. Log CI menunjukkan titik macet sebelum `playing`, tetapi tidak merekam jadwal penggambaran kanvas.
