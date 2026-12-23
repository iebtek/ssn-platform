# DEV P133 · Percepat Rekap absen

## Pengukuran awal

Supabase lokal jalur 2, sebagai Manager. Data sintetis Januari 2024 berisi 82 karyawan, 17 kejadian dan 12 versi jadwal di enam outlet. Skenario kedua menambah 133 outlet tanpa jadwal, sehingga jumlah outlet termasuk HO menjadi 140, sama dengan jumlah yang teramati di jalur lokal. Perintah `EXPLAIN (ANALYZE, BUFFERS) SELECT public.hrd_p48_rekap(date '2024-01-01')` dijalankan tiga kali per skenario dalam transaksi yang dibatalkan. Batas waktu sesi SQL lokal dibaca sebagai `0` dan tidak disetel ulang. Tes browser memakai konfigurasi aplikasi yang berlaku.

| Outlet termasuk HO | Waktu eksekusi awal (ms) | Shared buffer hits setelah pemanasan |
| --- | --- | ---: |
| 7 | 723,800 / 739,285 / 783,498 | 48.776 |
| 140 | 10.698,941 / 10.694,078 / 10.728,317 | 388.195 |

`pg_stat_xact_user_functions` pada skenario 140 outlet menunjukkan 2.542 panggilan `p48_kalender_hari` dan rata-rata 354.661 panggilan `jadwal_versi_pada` per permintaan. Untuk ketiga permintaan, pencarian versi sendiri menghabiskan 25.987 ms dari 32.121 ms total. Pembacaan rinci `riwayat_absen_hari` dipanggil 27 kali dan menghabiskan 39 ms termasuk pembantunya. Biaya utama datang dari pencarian versi jadwal seluruh outlet yang diulang pada tiap hari kosong.
