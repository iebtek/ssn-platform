# DEV P41 · Urutan migrasi P37

Staging sudah menerapkan migrasi P36 hingga `20261210002300`. P41 memindahkan Pengajuan M2 ke `20261210002400_hrd_pengajuan_m2.sql` dan Wallet Kompensasi ke `20261210002500_hrd_wallet_kompensasi.sql`. Git mendeteksi kedua pemindahan sebagai rename 100%.

Wallet Kompensasi memakai tabel Pengajuan M2, sehingga kedua migrasi tetap berurutan. P35 menyediakan pemberitahuan dan akses kompensasi sebelum keduanya berjalan. Migrasi P36 tidak merujuk objek P37, dan kedua migrasi P37 tidak memakai objek Maintenance P36. Migrasi P39 `20261210004000` hanya mengganti view `ck_purchase_order`, `ck_daftar_stok`, dan `ck_faktur` beserta logika baca hak harga dari skema CK. Ketiga view tersebut tidak merujuk objek P37.

Panduan bersama kini meminta nomor migrasi cabang baru diperiksa terhadap nomor terakhir di `main` saat cabang akan digabung. P41 mengurutkan ulang dua migrasi P37 yang sudah tergabung agar keduanya sesudah P36 dan sebelum rentang P38.

## Uji lokal

`supabase db reset --local` menjalankan 115 migrasi dari kosong di jalur 1. Log menunjukkan urutan `20261210002300` → `20261210002400` → `20261210002500` → `20261210004000`. `supabase test db --local` lulus 2.363 asersi dalam 60 berkas. Penerapan di Staging masih menunggu PM.

## Diagnosis CI

Pada [CI 48480091882, percobaan 1](https://github.com/iebtek/ssn-platform/actions/runs/48480091882/attempts/1), migrasi berhasil di kedua job laptop dan job Chromium lulus. WebKit mencatat 398 lulus, 85 dilewati, dan satu belum jalan dalam 14,1 menit. Galat di luar kasus berasal dari `route.fetch: Request context disposed` pada `tests/bug-1-kirim-wa.spec.ts:43`. Tes itu mencegat semua chunk JavaScript untuk menahan modul dialog dan menutup konteks tanpa menunggu handler lain selesai. Daftar berkas lain pada ringkasan CI memuat tes lambat yang lulus.

P41 menyusul `main` setelah P38 digabung pada `4471bda4`. Migrasi P38 kini bernomor `20261210004100` hingga `20261210004600`, sesudah P37 dan P39. Rujukan di panduan bersama mengikuti nomor yang sudah dipakai. Reset gabungan dari kosong lulus 122 migrasi, lalu seluruh 2.476 asersi SQL di 66 berkas lulus.

WebKit 360 lokal mengulang tes WhatsApp lima kali dengan satu worker. Semua asersi lulus, tetapi suite keluar merah karena satu galat `route.fetch: Request context disposed` pada baris yang sama. Build lokal memakai Webpack karena Turbopack gagal membuka port internal di lingkungan uji. Supabase jalur 1 dihentikan.

Setelah PM mengizinkan perubahan di tes BUG-1, P41 mengambil hanya `tests/bug-1-kirim-wa.spec.ts` dari commit P40 `753e5487`. Tes melepas modul yang ditahan, menunggu semua handler lewat `unrouteAll({ behavior: "wait" })`, lalu menutup konteks. Semua asersi tetap.

Pada build Webpack yang sama, lima pengulangan WebKit 360 dengan satu worker lulus dalam 53,1 detik tanpa galat penutupan. Supabase jalur 1 dihentikan. Hasil suite CI penuh masih menunggu pemantau.
