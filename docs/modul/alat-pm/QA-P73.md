# QA P73 · Panel Monitoring

| Butir | Hasil dan bukti |
| --- | --- |
| 1. Status model | Lolos dengan data fiktif. Python menguji kuota habis tanpa bukti, cadangan terkonfirmasi, kuota pulih tetapi menunggu, kembali setelah balasan Sonnet, balasan gagal, sesi lain, data basi, reset tanpa pembacaan baru, serta Magpie tidak tersedia. |
| 2. Notifikasi | Lolos. Python memeriksa perpindahan status menghasilkan `BERUBAH` dan pemeriksaan ulang menghasilkan `TETAP`. Browser memeriksa ketiga keadaan simulasi, pesan belum diketahui, dan pemilih simulasi tersembunyi dalam bentuk data live tiruan. |
| 3. Kartu dan perkiraan | Lolos. Python menguji syarat data untuk kedua jenis perkiraan. Chrome dan WebKit mengukur kedua tepi tahap dan Tes CI terakhir pada 900, 1280, dan 1440 px dengan judul panjang, ETA kosong, dan status berbeda. Pada 360 px, kartu satu per baris tanpa gulir seluruh halaman. |
| 4. Rincian tes | Lolos. Penunjuk, fokus, dan ketukan diuji dalam slot yang sama. Enam label menghasilkan lima warna dan tetap dapat dibaca. |
| 5. Dokumen dan tabel | Lolos. Python memeriksa berkas Git biasa, kode persis, brief bersama, symlink, dan dokumen ambigu. Browser memeriksa tautan Antrean dan Tugas, pembukaan tab baru dengan respons GitHub tiruan, dokumen opsional yang hilang, Kode beku di layar sempit, Status kedua, dan pagination bersyarat. |

## Bukti uji

- **120 tes Python** lulus dengan data fiktif. Chrome dan WebKit **8 kombinasi** lulus di 360, 900, 1280, dan 1440 px.
- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus. Lint mencatat dua peringatan lama pada mockup HRD.
- Perbandingan dengan mockup di kiri dan hasil di kanan. [Kartu 360](qa-screenshot/p73/banding-kartu-360.png) · [Kartu 1440](qa-screenshot/p73/banding-kartu-1440.png) · [Tugas 360](qa-screenshot/p73/banding-tugas-360.png) · [Tugas 1440](qa-screenshot/p73/banding-tugas-1440.png).
- Skenario judul panjang dan ETA kosong. [Kartu 900](qa-screenshot/p73/kartu-900.png) · [Kartu 1280](qa-screenshot/p73/kartu-1280.png).

## Regresi flag CSV Magpie

Baris sukses dengan `error=false` dan `rejected=false` kini diterima. Tes CSV fiktif mereproduksi hasil `unknown` sebelum perbaikan dan lulus sesudahnya. Flag `true`, pesan galat, status HTTP gagal, dan balasan sesi lain tersaring. Setelah kuota pulih, status tetap menunggu sampai balasan Sonnet sukses dari sesi yang sama. Jam konfirmasi memakai balasan Sonnet sukses pertama setelah fallback walau ada balasan Sonnet yang lebih baru.

## Belum terbukti

Bentuk keluaran CLI Magpie dicek lewat nama kolom dan metadata. Perpindahan dan pemulihan sesi Orchestrator yang benar-benar terjadi, tampilan GitHub melalui tautan, dan iPhone fisik belum diuji. Playwright aplikasi dan Supabase lokal di luar kebutuhan uji panel ini.
