# DEV P41 · Urutan migrasi P37

Staging sudah menerapkan migrasi P36 hingga `20261210002300`. P41 memindahkan Pengajuan M2 ke `20261210002400_hrd_pengajuan_m2.sql` dan Wallet Kompensasi ke `20261210002500_hrd_wallet_kompensasi.sql`. Git mendeteksi kedua pemindahan sebagai rename 100%.

Wallet Kompensasi memakai tabel Pengajuan M2, sehingga kedua migrasi tetap berurutan. P35 menyediakan pemberitahuan dan akses kompensasi sebelum keduanya berjalan. Migrasi P36 tidak merujuk objek P37, dan kedua migrasi P37 tidak memakai objek Maintenance P36. Migrasi P39 `20261210004000` hanya mengganti view `ck_purchase_order`, `ck_daftar_stok`, dan `ck_faktur` beserta logika baca hak harga dari skema CK. Ketiga view tersebut tidak merujuk objek P37.

Panduan bersama kini meminta nomor migrasi cabang baru diperiksa terhadap nomor terakhir di `main` saat cabang akan digabung. P41 mengurutkan ulang dua migrasi P37 yang sudah tergabung agar keduanya sesudah P36 dan sebelum rentang P38.

## Uji lokal

`supabase db reset --local` menjalankan 115 migrasi dari kosong di jalur 1. Log menunjukkan urutan `20261210002300` → `20261210002400` → `20261210002500` → `20261210004000`. `supabase test db --local` lulus 2.363 asersi dalam 60 berkas. Penerapan di Staging masih menunggu PM.
