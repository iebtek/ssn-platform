# P0f · Biaya GitHub Actions

## Cara CI memilih tes

Pada push ke `codex/*`, satu job membandingkan seluruh cabang sejak titik pisah dengan `origin/main`. Penghapusan dan kedua jalur berkas yang dipindah ikut diperiksa. Push dokumentasi saja tetap memberi status CI. Push berikutnya membatalkan run cabang sebelumnya. Setiap push ke main punya grup sendiri dan menjalankan seluruh pemeriksaan.

| Perubahan cabang | Pemeriksaan |
|---|---|
| Hanya `docs/**` atau Markdown | Checkout dan pemilihan langkah |
| Kode | Tes pemilih, pengaman Auth, typecheck, lint, unit |
| Supabase atau skrip CK | Pemeriksaan kode, SQL, fixture CK, simpan bersamaan |
| Layar, UI, tes browser, konfigurasi build | Pemeriksaan kode, build, Chromium dan WebKit. Supabase lokal menyediakan login untuk tes browser |
| Domain, paket DB, dependensi bersama | Kedua kelompok di atas |
| Skrip atau workflow cadangan/pulih | Uji perjalanan cadangan memakai data contoh |
| Main, pemilih CI atau workflow CI | Seluruh pemeriksaan, termasuk uji cadangan |

CI memanggil workflow cadangan untuk menjalankan uji data contoh. Pemicu push mencakup cabang kerja repo privat sehingga membuka PR dari cabang yang sama tidak mengulang tes. Jadwal cadangan malam, uji pulih bulanan dan alur migrasi Staging tetap memakai pemicunya masing-masing.

Cache pnpm tetap aktif. Percobaan cache browser resmi GitHub memakai kunci OS, arsitektur dan hash lockfile. Hasil ukur di bawah mendasari keputusan untuk memasang browser langsung ketika tes layar diperlukan. Image Docker diunduh saat Supabase diperlukan. Belum ada pengukuran yang menunjukkan ekspor, kompresi, unggah dan muat ulang kumpulan image ini lebih cepat di runner sementara.

Verifikasi Auth membaca segera setelah PATCH, lalu paling banyak empat kali lagi dengan jeda tiga detik jika nilai terlambat cocok atau koneksi baca gagal sementara. PATCH hanya sekali. Kesalahan izin langsung menghentikan pekerjaan.

## Durasi sebelum perubahan

Detik per langkah dari run cabang terakhir yang sudah selesai saat pengukuran awal. [CI sebelum P0f](https://github.com/iebtek/ssn-platform/actions/runs/45845534510)

| Langkah | Detik |
|---|---:|
| Setup job / checkout / Auth | 1 / 2 / <1 |
| Setup pnpm / Node / install | 5 / 14 / 5 |
| Mulai Supabase / SQL / fixture / bersamaan | 79 / 4 / 10 / 4 |
| Koneksi lokal / typecheck / lint / unit | 1 / 5 / 8 / 2 |
| Build / pasang browser | 27 / 35 |
| Playwright / build dan uji alamat kosong | 268 / 18 |
| Pembersihan | <1 |
| **Jumlah langkah** | **488 (8 m 08 d)** |

- Cadangan: setup 3 d, container 15 d, checkout 6 d, Node 4 d, pasang alat 36 d, mulai Supabase 28 d, perjalanan cadangan 1 d, pembersihan <1 d. Job bukti 95 d, job pengingat terpisah 5 d. [Run cadangan](https://github.com/iebtek/ssn-platform/actions/runs/45748066359)
- Staging: cek tujuan 3 d (checkout 2 d), migrasi 29 d (checkout 2, pnpm 4, Node 14, install 4, migrasi 4, pembersihan 1), Auth 35 d (setup 1, checkout 1, pnpm 5, Node 15, install 6, Auth 6, pembersihan 1). Tiga job dibulatkan terpisah. [Run Staging](https://github.com/iebtek/ssn-platform/actions/runs/45847567368)
- Uji pulih bulanan belum memiliki run saat diukur.

## Menit per push dan per bulan

Taksiran sebelum P0f sekitar 9 menit CI per push dari sampel 488 detik. Sesudah P0f: dokumen 1 menit, kode ringan 1, database 3, layar 8, gabungan 9. Ini simulasi dari durasi langkah di atas, dibulatkan ke atas per job. Tambahkan sekitar 2 menit untuk job bukti cadangan saat terpilih dan 3 menit untuk Staging pada main. Ukuran perubahan, runner dan cache memengaruhi hasil.

Pemakaian repo November sebelum P0f sekitar **462 menit** dari riwayat job yang selesai saat diambil (CI 410, cadangan 16, Staging 36), termasuk percobaan ulang. Angka di dasbor tagihan akun belum terverifikasi: API menolak dengan HTTP 404 dan meminta izin tambahan.

Pada potret awal 25–26 November ada 67 run CI dalam dua hari, 31 di main dan 36 di cabang. Dengan 20 hari aktif serupa, proyeksi CI utama sebelum P0f sekitar **6.030 menit/bulan**. Perbandingan riwayat commit cabang dengan main terakhir yang teramati memberi 10 gabungan, 4 layar, 9 kode ringan, 1 dokumen. Untuk 12 sisanya basis historis belum pasti, sehingga dipakai rentang 1–9 menit. Sesudah P0f hasilnya **4.230–5.190 menit/bulan** untuk job pemeriksaan utama. Proyeksi terpisah: 31 push main setiap dua hari menambah sekitar 930 menit Staging dan 620 menit uji cadangan per bulan, belum termasuk cadangan cabang dan jadwal. Dengan ritme dua hari awal itu, estimasi masih melampaui jatah 2.000 menit.

Push P0f pertama mengubah workflow CI sehingga memilih pemeriksaan penuh: job utama 8 m 26 d (9 menit dibulatkan), uji cadangan 1 m 26 d (2 menit). Saat cache browser kosong, instalasi 39 d dan penyimpanan cache 9 d. Sebelum cache, instalasi pada sampel dasar memakan 35 d. Pada push berikutnya, pemulihan cache 6 d dan install termasuk dependensi Linux 88 d, total 94 d. Durasi ikut dipengaruhi jaringan dan runner. Cache browser dilepas karena sampel ini belum menunjukkan percepatan. [Percobaan pemakaian ulang](https://github.com/iebtek/ssn-platform/actions/runs/45850089617) [CI P0f pertama](https://github.com/iebtek/ssn-platform/actions/runs/45848550437)
