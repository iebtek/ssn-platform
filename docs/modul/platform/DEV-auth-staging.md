# Pengaturan login Staging

Sesudah migrasi di `main` berhasil, pekerjaan `auth` pada workflow **Migrasi ssn-staging** memasang dua pemeriksaan login. Sebelum akun dibuat, Supabase memanggil `public.periksa_undangan_baru`. Saat menerbitkan token sesi, Supabase memanggil `public.periksa_token`. Google masih mati.

Konfigurasi ada di `scripts/auth-staging/supabase/config.json`, blok `remotes.staging`. CLI memakai direktori itu khusus untuk Staging. Pengembangan lokal dan CI aplikasi tetap membaca `supabase/config.jsonc`. Ref pada konfigurasi dicocokkan dengan repository variable `SUPABASE_STAGING_PROJECT_REF` sebelum koneksi migrasi atau Auth. Migrasi memakai secret yang sudah ada, `SUPABASE_STAGING_DB_URL`.

1. CLI repo menjalankan `config diff` untuk ref tersebut. Bila ada usulan nilai bawaan atau perubahan di luar daftar P1c, pekerjaan berhenti sebelum menulis. Nama setiap kolom yang perlu ditinjau PM muncul di log. PM mencatat daftar aktual dan keputusan di QA sebelum mencoba lagi. [Referensi CLI Supabase](https://supabase.com/docs/reference/cli/supabase-config)
2. Skrip membaca Auth, menampilkan kolom yang berubah dan nilai tujuannya, lalu mengirim pembaruan parsial melalui Management API resmi. Cara ini membatasi penulisan sampai ke kolom yang dikirim, termasuk jika pengaturan lain berubah sesudah pemeriksaan CLI. Respons mentah dan kredensial tidak masuk log. [API pengaturan Auth](https://supabase.com/docs/reference/api/v1-update-auth-service-config)
3. Skrip membaca ulang kedua hook, status Google, Site URL dan daftar lengkap alamat kembali. Alamat kembali mencakup halaman masuk Staging, pratinjau cabang Worker `stag`, dan server lokal port 4173. Perbedaan urutan alamat diterima. [Format alamat Cloudflare Previews](https://developers.cloudflare.com/workers/previews/) · [API baca Auth](https://supabase.com/docs/reference/api/v1-get-auth-service-config)

## Yang dilakukan Owner

1. Masuk Supabase, buka menu akun → **Account preferences** → **Access Tokens**. Klik **Generate new token**, beri nama untuk GitHub Staging, pilih masa berlaku, lalu buat dan salin langsung ke GitHub. [Halaman Access Tokens](https://supabase.com/dashboard/account/tokens)
2. Di repo GitHub, buka **Settings → Secrets and variables → Actions → Secrets → New repository secret**. Isi nama `SUPABASE_ACCESS_TOKEN`, tempel nilai, lalu **Add secret**. Tab **Variables** sudah berisi `SUPABASE_STAGING_PROJECT_REF`.
3. Setelah PM menggabungkan cabang, buka **Actions → Migrasi ssn-staging → auth** pada run `main`. Jika run sebelumnya melewati Auth karena secret kosong, pilih **Re-run all jobs** setelah secret tersimpan. Tunggu pesan **Baca ulang Auth Staging cocok**.
4. Di Supabase pilih **ssn-staging → Table Editor → public → undangan → Insert → Insert row**. Isi `alamat` dengan alamat akun Google Owner dalam huruf kecil tanpa spasi tepi. Pilih `peran` = `owner`, biarkan `aktif` bernilai benar serta kolom lain pada nilai bawaan, lalu klik **Save**.

## Saat login Google siap

Setelah halaman privasi terbit dan persetujuan Google selesai, Owner menambah dua repository secret, `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` dan `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET`. PM mengubah `remotes.staging.auth.external.google.enabled` menjadi `true` lewat tinjauan cabang. Pemasangan berikutnya memakai kedua nilai itu lewat environment runner.

## Pemakaian ulang kelak

Untuk rilis Prod yang disetujui Owner, PM menyiapkan konfigurasi dan alur rilis tersendiri dengan ref yang dikunci, alamat aplikasi yang disetujui, kredensial tersendiri, serta migrasi fungsi yang sudah tersedia. Ulangi pemeriksaan selisih dan baca ulang sebelum uji login. Daftar pratinjau dan localhost khusus Staging.
