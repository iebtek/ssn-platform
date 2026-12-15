# DEV P95 · Baris bawaan migrasi P91 di tes P92

## 1. Reproduksi di database baru

Saya menerapkan semua migrasi dari `origin/main` yang tersedia saat reproduksi (`9ca64e03`) pada proyek Supabase lokal khusus `ssn-ck-jalur-1-p95`, sebelum mengubah tes. Proyek `ssn-p92-test` yang sudah aktif tetap utuh. Untuk menjalankan skrip P92 di proyek baru, pemuat modul sementara di luar repo menambahkan satu nama kontainer lokal. Pemeriksaan soket dan label Docker, pengaman data, serta alur tes berjalan dari skrip asli.

Saya membandingkan hasil kueri P92 pada 144 tabel dengan seluruh kunci `barisBawaan`. Tabel berikut memuat semua selisih.

| Tabel | Bawaan lama | Jumlah aktual |
| --- | ---: | ---: |
| `hrd.checkpoint_hanya_tiba` | 0 | 1 |

Migrasi `20261221009107_hrd_checkpoint_hanya_tiba.sql:10` menambahkan baris itu. Skrip P92 asli keluar dengan kode 1 pada `pastikanBersih`, dengan `actual: [ [ 'hrd.checkpoint_hanya_tiba', 1 ] ]`.

## 2–3. Perubahan dan bukti sebab-akibat

Satu entri `hrd.checkpoint_hanya_tiba: 1` ditambahkan ke `barisBawaan`. P92 gagal sebelum perubahan dan lulus sesudahnya pada database lokal yang sama.

Tes P92 menambahkan tepat satu Crew sintetis di dalam transaksi yang di-rollback, memastikan jumlahnya terbaca sebagai 1, lalu memastikan `pastikanBersih` menolak hasil itu. Uji pendamping `p92-pengaman-gagal-dini.mjs` lulus setelah memicu kegagalan yang disengaja. Job cron pulih, data contoh bersih, dan koneksi uji tertutup.

## 4. P92 penuh

Skrip selesai dengan kode 0. Baca dan revisi berjalan, bonus tersimpan, tanda revisi usang ditolak, dan versi, isi slip, serta arsip tetap sesuai selama pengujian penguncian periode. Hasil akhir Baca sama dengan fungsi pembanding di main, di luar waktu terbit slip yang dikecualikan oleh tes P92. Rincian pemeriksaan ada di [QA-P95](QA-P95.md).
