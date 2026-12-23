# DEV P133 · Percepat Rekap absen

## Pengukuran awal

Supabase lokal jalur 2, sebagai Manager. Data sintetis Januari 2024 berisi 82 karyawan, 17 kejadian dan 12 versi jadwal di enam outlet. Skenario kedua menambah 133 outlet tanpa jadwal, sehingga jumlah outlet termasuk HO menjadi 140, sama dengan jumlah yang teramati di jalur lokal. Perintah `EXPLAIN (ANALYZE, BUFFERS) SELECT public.hrd_p48_rekap(date '2024-01-01')` dijalankan tiga kali per skenario dalam transaksi yang dibatalkan. Batas waktu sesi SQL lokal dibaca sebagai `0` dan tidak disetel ulang. Tes browser memakai konfigurasi aplikasi yang berlaku.

| Outlet termasuk HO | Waktu eksekusi awal (ms) | Shared buffer hits setelah pemanasan |
| --- | --- | ---: |
| 7 | 723,800 / 739,285 / 783,498 | 48.776 |
| 140 | 10.698,941 / 10.694,078 / 10.728,317 | 388.195 |

`pg_stat_xact_user_functions` pada skenario 140 outlet menunjukkan 2.542 panggilan `p48_kalender_hari` dan rata-rata 354.661 panggilan `jadwal_versi_pada` per permintaan. Untuk ketiga permintaan, pencarian versi sendiri menghabiskan 25.987 ms dari 32.121 ms total. Pembacaan rinci `riwayat_absen_hari` dipanggil 27 kali dan menghabiskan 39 ms termasuk pembantunya. Biaya utama datang dari pencarian versi jadwal seluruh outlet yang diulang pada tiap hari kosong.

## Perubahan

- `supabase/migrations/20261224013300_hrd_percepat_rekap_absen.sql` mengganti fungsi Rekap. Versi jadwal diambil sekali per outlet dan tanggal. Posisi anggota terawal menentukan pola dalam satu versi, lalu jadwal Masuk di outlet mana pun mengungguli Libur untuk hari kosong.
- Hari yang memiliki kejadian atau pengajuan menggunakan `hrd.riwayat_absen_hari` seperti sebelumnya. Definisi pembantu bersama tetap dipakai oleh Riwayat absen, Jadwal, Dashboard HRD, dan Periode gaji.
- `supabase/tests/p133_rekap_absen.test.sql` menyimpan definisi lama dalam skema sementara transaksi dan membandingkan objek JSON secara utuh. PostgreSQL membandingkan isi objek serta urutan elemen daftar.
- Nomor migrasi akhir `20261224013300` diperiksa terhadap `origin/main` dan migrasi P132 `20261224010000` di cabang lokal. Isi SQL yang telah diuji sama dengan berkas bernomor akhir.

## Pengukuran sesudah migrasi

| Outlet termasuk HO | Waktu eksekusi baru (ms) | Shared buffer hits setelah pemanasan |
| --- | --- | ---: |
| 7 | 65,406 / 53,006 / 50,943 | 784 |
| 140 | 72,157 / 67,168 / 67,913 | 4.910 |

Hasil terlama 72,157 ms memenuhi target 2 detik. Data 82 karyawan dan 17 kejadian dibuat ulang secara sintetis dengan ukuran yang disebut di brief CI. Jumlah outlet pada skenario kedua berasal dari observasi jalur lokal.
