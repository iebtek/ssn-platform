# DEV P162 · Alamat baru Staging `stag.snara.id`

Perubahan terbatas pada daftar alamat login Staging, pengenalan host Sentry Staging, dan tes terkait. Penyedia Google, hook undangan/token, secret, DNS/Cloudflare, serta konfigurasi Production (`prod_config` di `apply.py` tetap memakai `https://app.sngroup.workers.dev` dan `https://app.sngroup.workers.dev/masuk/`) tidak diubah.

## Perubahan per butir

1. **`scripts/auth-staging/supabase/config.json` (`9d3523e7`)**
   - `site_url` diubah ke `https://stag.snara.id`.
   - `additional_redirect_urls` memuat `https://stag.snara.id/masuk/` dan mempertahankan tiga alamat lama (`https://stag.sngroup.workers.dev/masuk/`, `https://*-stag.sngroup.workers.dev/masuk/`, dan `http://127.0.0.1:4173/masuk/`).
2. **`apps/web/app/_galat/sentry.ts` (`d6e4e999`)**
   - `mulaiSentry()` mengenali `stag.snara.id` maupun `stag.sngroup.workers.dev` sebagai environment `staging`. Alamat `app.sngroup.workers.dev` tetap `production` dan akhiran `-stag.sngroup.workers.dev` tetap `pratinjau`. `app.snara.id` belum ditambahkan.
3. **`scripts/auth-staging/test_apply.py` dan `tests/p6g-pantau.spec.ts` (`b923b248`)**
   - `test_staging_urls_and_update_plan` di `test_apply.py` menegaskan nilai `site_url` serta keempat alamat `additional_redirect_urls`, memastikan `check_plan()` menerima kelas `update` pada `auth.site_url` dan `auth.additional_redirect_urls`, lalu memverifikasi payload `differences()` dari nilai lama ke nilai baru.
   - `tests/p6g-pantau.spec.ts` menguji `https://stag.snara.id` dan `https://stag.sngroup.workers.dev` secara penuh dengan memeriksa `location.origin` sesuai alamat yang sedang diuji pada `addInitScript`.

## Alur penerapan `site_url` di `staging.yml` dan `apply.py`

- Saat cabang digabung ke `main`, `.github/workflows/staging.yml` menjalankan job `periksa`, `migrasi`, lalu `auth`.
- Job `auth` memanggil `python3 scripts/auth-staging/apply.py`.
- `fields(auth)` memetakan `auth.site_url` ke kolom Management API `site_url` dan `auth.additional_redirect_urls` ke `uri_allow_list`.
- `check_plan()` mengizinkan jalur dalam `allowed` selama `change["class"]` bernilai `update`, `local_only`, atau `remote_only`. Perubahan `site_url` dari alamat lama ke `https://stag.snara.id` dan penambahan URL pada `additional_redirect_urls` berkelas `update`, sehingga lolos penjaga.
- `differences()` membandingkan nilai Management API saat ini dengan konfigurasi repo lalu mengirim `PATCH` ke `/v1/projects/{ref}/config/auth` dan membaca ulang hingga lima kali (jeda tiga detik) sampai nilainya cocok.
- `prod_config()` di `apply.py` tetap menimpa `site_url` dan `additional_redirect_urls` secara eksplisit ke `https://app.sngroup.workers.dev`, sehingga Production ikut terlindungi dari perubahan Staging.

## Dampak pada tautan Wallet (`WALLET_APP_URL`)

- `scripts/finance/pasang-wallet-staging.py` membaca `STAGING["auth"]["site_url"]` dari `scripts/auth-staging/supabase/config.json` lalu mengirimkannya sebagai secret Edge `WALLET_APP_URL` saat fungsi `pasang_edge()` berjalan (aksi `pasang`).
- `.github/workflows/staging.yml` tidak memanggil `pasang-wallet-staging.py` dan tidak menyentuh `WALLET_APP_URL`. Penggabungan ke `main` tidak otomatis memperbarui nilai `WALLET_APP_URL` di Supabase.
- `.github/workflows/wallet-staging.yml` hanya dipicu manual lewat `workflow_dispatch` pada cabang `main` dengan input `aksi` bernilai `pasang`. Bila nilai `WALLET_APP_URL` di Edge perlu disamakan dengan `https://stag.snara.id`, perlu menjalankan alur manual `wallet-staging.yml` aksi `pasang` (perlu diperhatikan aksi `pasang` juga menyetel ulang `WALLET_MODE` ke `mati` dan memutar ulang `WALLET_CRON_SECRET` di Edge serta Vault).
- Pemeriksaan seluruh kode `supabase/functions/wallet-kirim/` (`index.ts`, `kirim.ts`, `pembayaran.ts`), `apps/`, dan `packages/` menemukan bahwa `WALLET_APP_URL` saat ini belum dibaca oleh kode runtime mana pun. `aksi` `nyalakan` di `pasang-wallet-staging.py` hanya memeriksa keberadaan digest `WALLET_APP_URL`.

## Sisa untuk PM

- Tinjau dan gabungkan cabang `codex/p162` agar `staging.yml` menerapkan perubahan `site_url` dan `uri_allow_list` ke `ssn-staging`.
- Jalankan alur manual `wallet-staging.yml` aksi `pasang` bila ingin menyamakan secret Edge `WALLET_APP_URL` ke `https://stag.snara.id` (saat ini belum dibaca runtime).
