# DEV P174 · Stabilkan tes absen P104

## Butir 1 — diagnosis WebKit

[CI P173, WebKit (2/3)](https://github.com/iebtek/ssn-platform/actions/runs/52019813217/job/160841460403) mencatat percobaan pertama P104 gagal di `expect(potret).toBeEnabled()` setelah 5.000 ms. Diagnosis `P131-P46` mencatat `events: []`, `readyState: 0`, `paused: true`, dan `tracks: ["live"]`. Percobaan kedua lulus. Pada skenario P46 yang lulus di job yang sama, `loadedmetadata` diikuti `playing` dan `readyState` mencapai 3 atau 4.

Track `live` menunjukkan izin kamera tiruan berhasil dan aliran sudah terpasang pada video. Pada percobaan gagal, video belum menerima data untuk memulai playback sehingga `onPlaying` belum mengaktifkan Potret. Sejak P160, kamera tiruan mengisi kanvas sebelum `captureStream()` dan mengganti warna latar setiap bingkai. Setelah pemanggilan `captureStream()`, lukisan selanjutnya masih bergantung pada `requestAnimationFrame`. Log CI menunjukkan titik macet sebelum `playing`, tetapi tidak merekam jadwal penggambaran kanvas.

## Butir 2 — kirim bingkai dan tunggu video siap

Di `tiruanHP()`, pembaruan kanvas berjalan tiap 100 ms dan berhenti saat track ditutup. Kamera tiruan jadi bisa mengirim bingkai walau browser menunda jadwal animasi halaman. Pembantu `selfie()` menunggu video memutar bingkai yang tersedia, lalu menjalankan asersi `toBeEnabled()` pada Potret dengan batas yang sama. Klik Potret, pratinjau selfie, dan pengiriman absen tetap diperiksa oleh alur P104.

Untuk menguji dugaan pada kamera tiruan, percobaan sementara menunda callback penggambar yang dijadwalkan lewat `requestAnimationFrame` selama 6.500 ms. Versi awal mengulang gejala CI pada 1 dari 3 pengulangan: track hidup, video tanpa data dan tanpa `playing`, lalu Potret gagal aktif pada 5.000 ms. Penundaan hanya dipakai selama pengujian.

## Butir 3 — batas diagnosis

Bukti percobaan menunjukkan kamera tiruan dapat memicu gejala tersebut. Perubahan terbatas di berkas tes dan catatan P174. Kamera fisik berada di luar bukti pengujian ini.
