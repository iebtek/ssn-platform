# DEV BUG-13 — Katalog satuan CK lambat

## Penyebab pada kode

Detail PO dan Faktur memuat katalog satuan berharga secara berhalaman. Kueri meminta 500 baris dengan urutan `bahan_id, urutan`. View `public.ck_bahan_satuan` sudah mengevaluasi izin masuk CK sekali, tetapi mengevaluasi izin harga pada setiap baris kandidat sebelum pengurutan dan pembatasan hasil. Pada katalog fiktif 1.500 satuan, rencana awal memproses 1.500 kandidat untuk halaman pertama.

Migrasi `20261209003100_ck_katalog_satuan_izin_sekali.sql` menjadikan cek harga subkueri tanpa korelasi. PostgreSQL menjalankannya sekali per kueri dan memakai hasilnya untuk menyamarkan harga pada tiap baris. Nama dan tipe kolom, paginasi, penyaringan bahan yang dihapus lunak, akses per peran, dan penghalang keamanan view dipertahankan lewat `CREATE OR REPLACE VIEW`. Pengukuran hanya mendasari perubahan pada view katalog satuan.

## Runner

CI main 48266102488 memakai dua worker untuk 1.318 tes. Load satu menit saat mulai 11,82 pada 8 CPU. Log menunjukkan kegagalan dan retry di WebKit serta 46 tes belum berjalan saat batas 45 menit tercapai. Pengukuran SQL di luar Playwright membuktikan biaya berulang di aplikasi. Data runner menunjukkan kondisi yang dapat memperparahnya, dengan penyebab tiap kegagalan CI lain masih terbuka.

Run main hijau 48271240564 memakai tiga shard WebKit pada runner hosted. Shard 3/3 menjalankan 145 skenario dengan dua worker dan melaporkan 143 lulus dalam 8,2 menit. Commit, infrastruktur, dan pembagian suite berbeda dari run laptop, jadi perbandingan ini tidak mengisolasi efek beban.

Setelan dan batas tes dipertahankan. Jika suite masih menyentuh 45 menit setelah migrasi, PM dapat membandingkan run pada laptop dengan satu suite aktif dan profil WebKit pada runner terpisah dengan cakupan yang sama. Ukur durasi per profil, retry, dan tes yang belum berjalan sebelum memilih setelan worker baru.

## Tindak lanjut CI 48294556054

Suite laptop selesai dalam 44,2 menit dengan 1.235 lulus, dua lulus saat retry, dan tiga kegagalan akhir. P7k gagal menemukan kategori saat form edit dimuat pada WebKit 360 dan Chromium 1280. P9t WebKit 360 berhenti sebelum tombol Buat dokumen aktif. Kedua alur lulus ulang 4/4 di WebKit lokal sebelum perbaikan lanjutan. Pengukuran jalur data menemukan biaya yang dapat dihapus, tetapi akar tiap timeout CI masih belum terbukti.

- Form Bahan Baku sebelumnya menunggu katalog harga satuan dan saldo semua bahan. Sekarang buat bahan hanya meminta izin harga, sedangkan ubah bahan meminta satuan dan harga modal untuk ID yang dibuka. Cache dibedakan per ID, dengan hak akses dan pesan galat tetap diperiksa. P7k membuktikan kedua permintaan edit memakai ID yang sama dan mempertahankan cek kategori.
- Daftar Faktur mengeksekusi cek izin berulang pada total, ringkasan, dan selisih. Migrasi `20261209003200_ck_daftar_faktur_izin_sekali.sql` memakai subkueri tanpa korelasi, mengikuti perbaikan katalog. Daftar peran yang melihat total dan rincian cek harga tetap sama.

## Tindak lanjut CI 48305171977

Delapan kegagalan Chromium (empat skenario pada dua proyek) menunggu respons saldo yang memang tidak dikirim saat form Bahan Baku baru dibuka. Optimasi sebelumnya menghapus pembacaan itu untuk pembuatan dan mempertahankannya untuk edit. Helper `tungguFormBahan` sekarang membedakan kedua jalur. Buat menunggu nama bahan tampil. Ubah tetap mewajibkan respons saldo berhasil dan memastikan permintaan dibatasi ke satu bahan. Pemeriksaan bisnis pada skenario P14z2, P9z, dan Satuan Bahan tetap berlaku.

Run memakai dua worker pada load awal 13,94 untuk 8 CPU. Keenam belas percobaan Chromium yang menunggu respons tersebut masing-masing memakai sekitar 120 detik. Ini sekitar 32 menit kerja worker, bukan 32 menit tambahan durasi dinding. Run mencapai batas 45 menit dengan 233 skenario belum berjalan. P11g Acuan Packing dan P11l Inventory lulus saat retry di CI dan diperiksa terpisah di WebKit lokal. Profil, retry, dan batas suite tetap.

## Revisi peninjau kedua

BUG-13 juga mengubah aplikasi di `apps/web/app/central-kitchen/bahan-baku/data.ts` dan `apps/web/app/central-kitchen/bahan-baku/page.tsx`. Kedua berkas membatasi pembacaan harga ke bahan yang dibuka dan memakai kunci `bahan-baku:harga:<id>` hanya untuk edit. Saat menyimpan, `jalankanCK` mengirim `ssn:mutasi-ck`, sehingga pendengar cache membuang data lama sebelum form dibuka kembali.

Tes `bug13_akses_view.test.sql` mencakup seluruh peran. Inventory dan Finance dapat membaca Faktur dan total, sementara rincian cek harga keduanya disamarkan. Karena semua peran CK saat ini boleh melihat harga beli dan total, tes mematikan izin harga sementara di dalam transaksi yang di-rollback. Ini membuktikan kedua kolom tetap `NULL` saat izin harga mati meski barisnya terlihat.
