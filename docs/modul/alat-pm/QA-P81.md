# QA P81 · Status agent selesai

| Butir | Hasil | Bukti |
| --- | --- | --- |
| 1 · Tertahan | Lulus | Python memeriksa data kosong, tipe salah, dan tanggal mustahil. Chrome memeriksa pesan kuning, jam WIB, serta tanggal untuk hari sebelumnya. Python memastikan alasan hilang sejak gabung, termasuk saat CI Main berjalan. Perintah lepas menghapus alasan hanya dari tugas agent pada todo, blocked, dan prod. |
| 2 · Macet | Lulus | Python menguji masing-masing sumber sebagai gerakan terbaru, ulang CI, dan waktu mulai sebagai cadangan. Chrome memeriksa label abu-abu pada 30 menit, peringatan merah pada 31 menit di review dan ci_start, serta CI berjalan dan giliran Owner tanpa peringatan merah. |
| 3 · Digabung | Lulus | Chrome memeriksa teks “Digabung · Menunggu uji Owner”, warna hijau, dan alasan yang sudah diabaikan. |
| 4 · Data lama | Lulus | Python dan Chrome memeriksa bahwa agent Selesai tidak punya label atau gaya garis pudar. Agent belum Selesai dengan progres lama tetap menampilkannya. |
| 5 · Keterangan antrean | Lulus | Chrome memeriksa kalimat dan warna di bagian Antrean agent. Lebar konten sama dengan lebar tampilan pada 360, 390, 1280, dan 1440 px. |
| 6 · Tes dan bukti | Lulus | 144 tes Python dan 18 tes browser alat PM lulus. Empat tangkapan Chrome memakai data contoh. |

| Tangkapan Chrome | 1440 px | 390 px |
| --- | --- | --- |
| Kartu agent | [1440 px](qa-screenshot/p81/kartu-1440.png) | [390 px](qa-screenshot/p81/kartu-390.png) |
| Keterangan antrean | [1440 px](qa-screenshot/p81/keterangan-1440.png) | [390 px](qa-screenshot/p81/keterangan-390.png) |

~~~sh
python3 -B -m unittest discover -s docs/brief/referensi-papan-tugas -p 'tes_*.py'
P81_QA_DIR=docs/modul/alat-pm/qa-screenshot/p81 node --test docs/brief/referensi-papan-tugas/tes_p*.mjs
pnpm typecheck && pnpm lint && pnpm test && pnpm build
~~~

Keempat pemeriksaan umum lulus. Lint mencatat tiga peringatan yang sudah ada. Panel diuji lewat server lokal alat PM. Rangkaian tes aplikasi test:e2e:cepat tidak dijalankan karena tidak ada layar aplikasi yang berubah.

Belum diuji pada instalasi Orchestrator, data aktif, atau HP fisik. Hasil CI GitHub belum diperiksa.
