# Bukti P6c

| Kriteria | Pemeriksaan dan hasil |
|---|---|
| Sakelar, cabang, persetujuan | Uji contoh menjalankan skrip kunci dengan API GitHub tiruan. Cabang uji dan sakelar mati memberi peringatan sebelum panggilan API. Environment hilang, reviewer salah atau lebih dari satu melewati semua pekerjaan. Persetujuan dikendalikan oleh Environment production pada ketiga job. |
| Migrasi dan Auth | Uji contoh menolak ref kosong, ref Staging, ref lain pada URL dan target diff yang salah. Memeriksa satu redirect Prod, kedua hook dan Google aktif. Delapan tes Auth Staging lama tetap lolos, termasuk selisih, pemasangan tiruan dan baca ulang. |
| Cadangan dan uji pulih | Cabang uji tidak memperoleh secret Prod. CI menjalankan perjalanan cadangan Staging setara dengan database contoh, penyimpanan lokal dan pemulihan di database sementara. Workflow Staging, konfigurasi Auth Staging, algoritme cadangan dan pemulihan tetap sama. Pada Staging aktif, secret khusus lama sudah dihapus sehingga sumbernya SUPABASE_STAGING_DB_URL. |
| Langkah Owner | Nama pengaturan, tempat menyimpan, persetujuan, bucket dan urutan verifikasi tersedia di [panduan buka kunci](DEV-prod.md). |
| Wilayah berkas | Pemeriksaan daftar berkas Git mencakup workflow, skrip CI/Auth, dan dokumen platform. P6c tidak menambah layar aplikasi. |

Ulangi uji tanpa akses cloud dengan `python3 -B -m unittest discover -s scripts/ci` dan `python3 -B -m unittest discover -s scripts/auth-staging`. Pada Actions cabang, buka **Jalur Prod terkunci → periksa** untuk peringatan. Job migrasi, cadangan dan pulih harus berstatus **Skipped**. Pada run **CI** cek hasil check dan uji-cadangan / bukti.

Uji langsung approval, migrasi, login Google, cadangan R2, jadwal dan pulih nyata di Prod menunggu izin rilis Owner. Tidak ada pengujian layar khusus P6c atau HP fisik. Ketersediaan Required reviewers pada paket repo ini diperiksa Owner ketika membuka kunci.
