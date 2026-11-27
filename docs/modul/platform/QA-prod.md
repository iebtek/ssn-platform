# Bukti P6c

| Kriteria | Pemeriksaan dan hasil |
|---|---|
| Sakelar dan pemicu | Skrip gerbang diuji pada 24 kombinasi cabang, pemicu, jadwal, dan sakelar. Tombol manual atau push di prod memilih migrasi/Auth. Kedua jadwal main memilih tugas masing-masing. Kombinasi terkunci memberi peringatan dan tidak memilih tugas. |
| Migrasi dan Auth | Uji contoh menolak ref kosong, ref Staging, ref lain pada URL dan target diff yang salah. Memeriksa satu redirect Prod, kedua hook dan Google aktif. Delapan tes Auth Staging lama tetap lolos, termasuk selisih, pemasangan tiruan dan baca ulang. |
| Cadangan dan uji pulih | Job Prod yang dilewati tidak menjalankan langkah berisi secret. CI menjalankan perjalanan cadangan Staging setara dengan database contoh, penyimpanan lokal dan pemulihan di database sementara. Workflow Staging, konfigurasi Auth Staging, algoritme cadangan dan pemulihan tetap sama. Pada Staging aktif, secret khusus lama sudah dihapus sehingga sumbernya SUPABASE_STAGING_DB_URL. |
| Langkah Owner | Nama pengaturan, tempat menyimpan, persetujuan, bucket dan urutan verifikasi tersedia di [panduan buka kunci](DEV-prod.md). |
| Wilayah berkas | Pemeriksaan daftar berkas Git mencakup workflow, skrip CI/Auth, dan dokumen platform. P6c tidak menambah layar aplikasi. |

Ulangi uji tanpa akses cloud dengan `python3 -B -m unittest discover -s scripts/ci` dan `python3 -B -m unittest discover -s scripts/auth-staging`. Setelah workflow tersedia di cabang default, jalankan manual dari cabang selain prod. Buka **Jalur Prod terkunci → periksa** untuk peringatan. Job migrasi, cadangan dan pulih harus berstatus **Skipped**. Pada run **CI** cek hasil check dan uji-cadangan / bukti.

Uji langsung migrasi, login Google, cadangan R2, jadwal dan pulih nyata di Prod menunggu izin rilis Owner. Tidak ada pengujian layar khusus P6c atau HP fisik.
