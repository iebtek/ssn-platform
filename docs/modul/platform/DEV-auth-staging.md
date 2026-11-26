# Pengaturan login Staging

Sesudah migrasi di `main` berhasil, pekerjaan `auth` pada workflow **Migrasi ssn-staging** memasang dua pemeriksaan login. Sebelum akun dibuat, Supabase memanggil `public.periksa_undangan_baru`. Saat menerbitkan token sesi, Supabase memanggil `public.periksa_token`. Google masih mati.

Konfigurasi ada di `scripts/auth-staging/supabase/config.json`, blok `remotes.staging`. CLI memakai direktori itu khusus untuk Staging. Pengembangan lokal dan CI aplikasi tetap membaca `supabase/config.jsonc`. Ref pada konfigurasi dicocokkan dengan repository variable `SUPABASE_STAGING_PROJECT_REF` sebelum koneksi migrasi atau Auth. Jika variable kosong, workflow memberi peringatan dan melewati pemasangan. Ref yang terisi tetapi berbeda menggagalkan pemeriksaan. Migrasi memakai secret yang sudah ada, `SUPABASE_STAGING_DB_URL`.

1. CLI repo menjalankan `config diff` untuk ref tersebut. Bila ada usulan nilai bawaan atau perubahan di luar daftar P1c, pekerjaan berhenti sebelum menulis. Nama setiap kolom yang perlu ditinjau PM muncul di log. PM mencatat daftar aktual dan keputusan di QA sebelum mencoba lagi. [Referensi CLI Supabase](https://supabase.com/docs/reference/cli/supabase-config)
2. Skrip membaca Auth, menampilkan kolom yang berubah dan nilai tujuannya, lalu mengirim pembaruan parsial melalui Management API resmi. Cara ini membatasi penulisan sampai ke kolom yang dikirim, termasuk jika pengaturan lain berubah sesudah pemeriksaan CLI. Respons mentah dan kredensial tidak masuk log. [API pengaturan Auth](https://supabase.com/docs/reference/api/v1-update-auth-service-config)
3. Skrip membaca ulang kedua hook, status Google, Site URL dan daftar lengkap alamat kembali. Alamat kembali mencakup halaman masuk Staging, pratinjau cabang Worker `stag`, dan server lokal port 4173. Perbedaan urutan alamat diterima. [Format alamat Cloudflare Previews](https://developers.cloudflare.com/workers/previews/) · [API baca Auth](https://supabase.com/docs/reference/api/v1-get-auth-service-config)

## Izin minimum token khusus proyek

Di **Generate token**, pilih **Resource access → Project → ssn-staging**. Di **Permissions**, centang sembilan capability berikut. **Read-write** sudah mencakup baca pada capability yang sama. [Tabel izin token Supabase, khususnya catatan 3 dan 5](https://supabase.com/docs/guides/platform/personal-access-tokens)

| Tingkat | Pilihan di dasbor |
| --- | --- |
| Read-write (2) | **Auth Config**, **Project Settings** |
| Read (7) | **Database Config**, **Database**, **SSL Enforcement**, **Network Restrictions**, **Data API Config**, **Realtime Config**, **Storage Config** |

**Mengapa perlu Project Settings?** Supabase mencantumkan dua izin yang sama-sama wajib untuk memperbarui Auth, yaitu `auth_config_write` dan `project_admin_write`. Nama izin kedua di dasbor adalah **Project Settings**. Jika daftar di bawah Auth Config hanya memperlihatkan GET, pilih kedua capability Read-write sesuai tabel resmi. [Referensi PATCH Auth](https://supabase.com/docs/reference/api/v1-update-auth-service-config) · [Pemetaan capability dasbor](https://supabase.com/docs/guides/platform/personal-access-tokens)

| Urutan | Endpoint Management API yang memakai token | Izin |
| --- | --- | --- |
| 1. CLI membandingkan konfigurasi | `GET /v2/projects/{ref}/config` | Tujuh capability Read di atas dan izin baca dari Auth Config. [Referensi GET konfigurasi proyek](https://supabase.com/docs/reference/api/v2-get-project-config) |
| 2. Skrip membaca kondisi awal | `GET /v1/projects/{ref}/config/auth` | `auth_config_read`. [Referensi GET Auth](https://supabase.com/docs/reference/api/v1-get-auth-service-config) |
| 3. Skrip memasang perubahan jika ada | `PATCH /v1/projects/{ref}/config/auth` | `auth_config_write` dan `project_admin_write`. [Referensi PATCH Auth](https://supabase.com/docs/reference/api/v1-update-auth-service-config) |
| 4. Skrip membaca ulang | `GET /v1/projects/{ref}/config/auth` | `auth_config_read`. |

P1c memakai `supabase config diff --remote=<ref>` untuk membaca dan PATCH parsial untuk menulis. Perintah `supabase config push` tidak dipanggil. Ref eksplisit membuat CLI melewati pencarian daftar proyek dan cabang. Migrasi SQL memakai koneksi database tersendiri. [Implementasi config diff CLI 3.4.0](https://github.com/supabase/cli/blob/v3.4.0/apps/cli/src/commands/config/diff/diff.handler.ts) · [Pemilihan proyek CLI](https://github.com/supabase/cli/blob/v3.4.0/apps/cli/src/config/project-ref.layer.ts)

## Yang dilakukan Owner

1. Masuk Supabase, buka menu akun → **Account preferences** → **Access Tokens**. Klik **Generate token**, beri nama untuk GitHub Staging, pilih masa berlaku, atur proyek dan sembilan capability sesuai tabel di atas, lalu buat dan salin langsung ke GitHub. [Halaman Access Tokens](https://supabase.com/dashboard/account/tokens)
2. Di repo GitHub, buka **Settings → Secrets and variables → Actions → Secrets → New repository secret**. Isi nama `SUPABASE_ACCESS_TOKEN`, tempel nilai, lalu **Add secret**. Tab **Variables** sudah berisi `SUPABASE_STAGING_PROJECT_REF`.
3. Setelah PM menggabungkan cabang, buka **Actions → Migrasi ssn-staging → auth** pada run `main`. Jika run sebelumnya melewati Auth karena secret kosong, pilih **Re-run all jobs** setelah secret tersimpan. Tunggu pesan **Baca ulang Auth Staging cocok**.
4. Di Supabase pilih **ssn-staging → Table Editor → public → undangan → Insert → Insert row**. Isi `alamat` dengan alamat akun Google Owner dalam huruf kecil tanpa spasi tepi. Pilih `peran` = `owner`, biarkan `aktif` bernilai benar serta kolom lain pada nilai bawaan, lalu klik **Save**.

## Saat login Google siap

Setelah halaman privasi terbit dan persetujuan Google selesai, Owner menambah dua repository secret, `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` dan `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET`. PM mengubah `remotes.staging.auth.external.google.enabled` menjadi `true` lewat tinjauan cabang. Pemasangan berikutnya memakai kedua nilai itu lewat environment runner.

## Pemakaian ulang kelak

Untuk rilis Prod yang disetujui Owner, PM menyiapkan konfigurasi dan alur rilis tersendiri dengan ref yang dikunci, alamat aplikasi yang disetujui, kredensial tersendiri, serta migrasi fungsi yang sudah tersedia. Ulangi pemeriksaan selisih dan baca ulang sebelum uji login. Daftar pratinjau dan localhost khusus Staging.
