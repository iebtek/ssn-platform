# Membuka jalur Prod pada hari rilis

P6c hanya menyiapkan jalur. PM dan Owner mengikuti langkah ini pada langkah 16 setelah menyetujui rilis. Untuk memeriksa kunci setelah workflow tersedia di cabang default, pilih Run workflow dari cabang selain `prod`. Workflow terpisah menangani migrasi dan Auth, salinan malam, serta uji pulih. [Workflow Prod](../../../.github/workflows/prod.yml)

1. **Persetujuan rilis.** Owner menyetujui rilis di chat sebelum PM mengisi cabang `prod`. PM mencatat commit yang disetujui. Kunci otomatis memeriksa repository variable `PROD_AKTIF`, jenis pemicu, dan cabangnya.
2. **Siapkan Supabase.** Owner memilih proyek Prod, menyalin Project ID dari Settings dan alamat **Session pooler** dari Connect, port 5432, database postgres. Isi bagian sandi dengan karakter khusus yang sudah dikodekan untuk URL. Cocokkan Project ID dengan akhiran nama pengguna pooler dan pastikan berbeda dari Staging. Siapkan token akses Supabase yang dibatasi ke proyek Prod untuk membaca perbedaan serta membaca dan mengubah konfigurasi Auth.
3. **Siapkan Google.** Di Google Cloud → Google Auth Platform → Clients, buat klien Web untuk Prod. Di Authorized redirect URIs, tambahkan alamat callback yang ditampilkan oleh penyedia Google di dasbor Supabase Prod, berpola `https://<ref-prod>.supabase.co/auth/v1/callback`. Simpan pasangan kredensial klien. Sesudah login, aplikasi hanya mengizinkan tujuan `https://app.sngroup.workers.dev/masuk/`.
4. **Siapkan penyimpanan cadangan.** Di Cloudflare → R2, buat bucket privat `ssn-cadangan-prod`. Pilih Settings → Object lifecycle rules dan aktifkan penghapusan awalan `cadangan/` setelah 30 hari. Di Manage API tokens buat dua akses khusus bucket ini, satu Object Read & Write dan satu Object Read Only. Salin endpoint S3 akun. Buat pasangan kunci enkripsi age khusus Prod dan simpan salinan pemulihan privat sesuai [panduan cadangan](DEV-cadangan.md).
5. **Isi pengaturan GitHub.** Buka Settings → Secrets and variables → Actions. Di Variables → New repository variable isi `SUPABASE_PROD_PROJECT_REF`. Di Secrets → New repository secret tambahkan setiap nama pada tabel. Simpan nilai langsung dari pengelola rahasia.
6. **Aktifkan terakhir.** Setelah persetujuan Owner, isi repository variable `PROD_AKTIF` dengan `true`. Push PM ke `prod` menjalankan migrasi lalu Auth. Untuk menjalankan ulang, pilih Actions → Jalur Prod terkunci → Run workflow → cabang `prod`. Periksa status migrasi dan hasil baca ulang Auth.
7. **Pantau hasil otomatis.** Dari `main`, GitHub menjadwalkan cadangan tiap malam pukul 02.37 WIB dan uji pulih tiap tanggal 2 pukul 04.47 WIB. Keduanya berjalan otomatis tanpa klik Owner. Periksa pasangan objek di R2 sesudah cadangan pertama dan hasil pencocokan tabel/baris di Summary uji pulih. Di GitHub → Settings akun → Notifications → Actions, aktifkan pemberitahuan kegagalan melalui email seperti Staging. PM memeriksa pengiriman aktual saat operasional.
8. **Kunci kembali.** Ubah `PROD_AKTIF` menjadi `false`. Periksa Actions dan batalkan run aktif bila diperlukan.

| Repository secret | Isi yang disiapkan Owner |
|---|---|
| `SUPABASE_PROD_DB_URL` | Alamat Session pooler Prod untuk migrasi dan cadangan |
| `SUPABASE_PROD_ACCESS_TOKEN` | Token pengaturan Auth khusus proyek Prod |
| `PROD_GOOGLE_CLIENT_ID`, `PROD_GOOGLE_SECRET` | Pasangan kredensial Google Prod |
| `PROD_R2_ENDPOINT` | Endpoint S3 untuk akun bucket Prod |
| `PROD_R2_ACCESS_KEY_ID`, `PROD_R2_SECRET_ACCESS_KEY` | Pasangan akses tulis ke bucket Prod |
| `PROD_R2_READ_ACCESS_KEY_ID`, `PROD_R2_READ_SECRET_ACCESS_KEY` | Pasangan akses baca untuk uji pulih |
| `PROD_AGE_RECIPIENT`, `PROD_AGE_IDENTITY` | Kunci publik enkripsi dan identitas privat pemulihan |
