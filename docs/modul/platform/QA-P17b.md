# QA P17b — C#2

| Kriteria | Bukti |
|---|---|
| Runner 3 | Off, standby, running, limit, dan menit tak terbaca lulus di 31 dan 37 kolom. Nama cabang panjang dipotong sebelum kolom `GH`. Cek otomatis memastikan baris tidak melampaui lebar terminal. |
| Progres Main | Antre, berjalan dengan persentase dan ETA, gagal, dan lulus lalu Staging lulus dengan data uji. Dua kartu dari satu run menampilkan bilah yang sama. Setelah commit dokumen `[skip ci]`, hasil CI yang memuat gabungan tetap dipakai. Cek riwayat GitHub langsung menemukan run 47711256972 untuk gabungan P17 dan 47708202509 untuk gabungan P14c-2. |
| Judul dan papan | Judul bertanda `—` dan `:` serta kode `BUG-n` lulus. Rekaman menampilkan maksimal tiga kartu WIP dan hitungan To Do/Blocked. Uji hitung tampungan bug ditiadakan bersama fiturnya sesuai arahan PM. |
| Pemeriksaan | `python3 -m py_compile pantau-codex.py` dan `python3 -m unittest tes_pantau tes_papan` lulus 16/16. Satu tes P16 lama bergantung pada tanggal hari ini dan gagal juga pada panel cadangan. Tes itu kini memakai tanggal skenario yang sudah ada agar hasilnya tetap sama setelah tanggal berubah. `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus. |
| Billing langsung | Angka nyata belum terverifikasi. GitHub mengembalikan 404 dan meminta izin `user`. Tampilan `GH ?/1500m` diuji dengan sakelar aktif dan kegagalan API simulasi. |

## Tampilan

Rekaman terminal memakai data fiktif. PNG menyandingkan keluaran terminal dengan kedua acuan Owner. Di 31 kolom, indikator tahap yang melebihi satu baris dibungkus seperti panel lama. Perbedaan judul **ONGOING TASK** dan hitungan papan mengikuti revisi PM 7 Desember. Motif bilah memakai karakter terminal yang sudah dipakai Runner 1/2.

- 31 kolom — [rekaman terminal](qa-screenshot/p17b/terminal-31.txt) · [banding acuan](qa-screenshot/p17b/banding-31.png)
- 37 kolom — [rekaman terminal](qa-screenshot/p17b/terminal-37.txt) · [banding acuan](qa-screenshot/p17b/banding-37.png)

## CPU, memori, dan panggilan GitHub

Dua versi panel diukur selama 120 detik, 25 kali gambar ulang dan 25 sampel `ps`, pada lebar 37 kolom dengan data yang sama. Data agent dan GitHub dibuat fiktif agar pengukuran dapat diulang tanpa membuka riwayat sesi agent dan tanpa memakai kuota API.

| Versi | CPU rata-rata | RSS rata-rata | RSS puncak |
|---|---:|---:|---:|
| Sebelum P17b | 1,20% | 12,08 MiB | 31,59 MiB |
| Sesudah P17b | 1,28% | 12,13 MiB | 32,27 MiB |

Dalam pengukuran dengan sakelar aktif, panel memanggil endpoint variabel satu kali dan billing satu kali. Unit test mensimulasikan gambar ulang tiap 5 detik hingga menit ke-10 dan membuktikan tak ada panggilan tambahan sampai cache kedaluwarsa. Jika sakelar off, endpoint billing dilewati. Beban dengan histori sesi penuh dan koneksi GitHub yang nyata belum diukur.

Perubahan khusus panel terminal. Tidak ada layar aplikasi atau spec Playwright yang berubah. Bukti visual memakai rekaman terminal pada dua lebar sesuai brief.
