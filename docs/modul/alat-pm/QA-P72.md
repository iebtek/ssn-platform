# QA P72 · Panel Runner CI

| Butir | Hasil dan bukti |
| --- | --- |
| 1. Tampilan | Lolos. Bandingkan Slot GitHub dan Tugas dengan mockup pada 360, 900, dan 1440 px. Chrome dan WebKit memeriksa kepala Status 214 px, tanpa gulir seluruh halaman. Uji Chrome juga memeriksa lebar maksimum 1600 px dan istilah antre di panduan. |
| 2. Checkpoint web | Lolos. Tes Python memakai jam ubah berkas, memeriksa berkas hilang dan ambang 35, 36, 60, serta 61 menit. Chrome memeriksa teks segar dan warna peringatan kuning serta merah. |
| 3. Kartu agent | Lolos. Tes Python memeriksa effort kosong menjadi High, Medium, Modul dan Epic, serta CI lama yang tak bisa meluluskan tahap. Percobaan ulang CI memeriksa bukti browser berdasarkan nomor percobaan. Chrome dan WebKit memeriksa warna tag, C#4 Siaga, serta susunan 1, 2, dan 4 kolom pada 360, 900, 1280, dan 1440 px. Chrome juga memeriksa enam kartu dengan data simulasi. |
| 4. Antrean | Lolos. Tes Python memeriksa tugas mendesak mendahului antrean biasa, prioritas waktu, tugas Ditahan, agent yang sudah terisi, dan tanggal tidak valid. Chrome memeriksa nomor antre dan pesan antrean kosong. |
| 5. Tab Tugas | Lolos. Chrome dan WebKit memeriksa Modul, Epic, tanda “–”, nomor antre, tanggal, dan filter Antre. Pada lebar 360 dan 900 px, Kode tetap terlihat saat tabel digeser. Pada 360 px, ketukan membuka isi sel yang terpotong. |
| 6. Terminal | Lolos. Tes checkpoint memeriksa label baru, ✓ hijau, peringatan kuning dan merah, serta keadaan saat berkas belum ada. |

## Tangkapan contoh

Mockup v4 di kiri dan panel P72 di kanan. Teks “P50” pada panduan mockup tetap ada di sisi acuan. Sisi hasil memakai istilah yang disetujui PM.

- 360 px · [Slot GitHub](qa-screenshot/p72/banding-slot-360.png) · [Tugas](qa-screenshot/p72/banding-tugas-360.png)
- 900 px · [Slot GitHub](qa-screenshot/p72/banding-slot-900.png) · [Tugas](qa-screenshot/p72/banding-tugas-900.png)
- 1440 px · [Slot GitHub](qa-screenshot/p72/banding-slot-1440.png) · [Tugas](qa-screenshot/p72/banding-tugas-1440.png)

`python3 -m unittest discover -s docs/brief/referensi-papan-tugas -p 'tes_*.py'` lulus dengan 109 tes alat Python. `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lolos. Lint mencatat dua peringatan pada mockup HRD lama.

## Regresi pergantian tugas

- Tes Python mengganti penugasan C#2 dari P50 ke P72. Progres 100% dan laporan pertanyaan P50 tersaring. Progres P72 dengan waktu ubah tepat pada waktu mulai langsung diterima. Progres tanpa waktu mulai juga tersaring.
- Laporan baru dengan format “Hasil: bertanya — uraian” atau “Hasil: bertanya. Uraian” menaikkan hitungan pertanyaan. Kata “bertanya” dalam catatan laporan selesai tidak menaikkan hitungan. Satu laporan lokal aktual dengan uraian di baris yang sama juga dikenali.
- Playwright di Chrome dan WebKit pada 360 dan 1280 px memakai server lokal dan berkas uji. Setelah pergantian tugas, kartu menampilkan “Menunggu progres baru”. Pembaruan berkala menampilkan 20%, langkah 1/5, dan teks progres baru. Saat laporan pertanyaan baru masuk, kartu dan banner ikut diperbarui.

## Belum diuji

Mode data nyata memakai akun GitHub Orchestrator dan iPhone fisik belum diuji. Uji Playwright langsung ke panel lokal dijalankan dengan data fiktif. Suite Playwright aplikasi lewat `test:e2e:cepat` dan Supabase lokal tidak dipakai karena perubahan ada di alat Runner CI.
