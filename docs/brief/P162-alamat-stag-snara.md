# P162 · Alamat baru Staging `stag.snara.id` (cabang `codex/p162`)

**Tujuan:** domain `snara.id` sudah aktif dan `stag.snara.id` sudah terpasang di Worker `stag` (26 Des, HTTP 200). Login Google di alamat itu belum dikenal Supabase. Owner `LOCK P162` 26 Des 2026.

## Bacaan
- `scripts/auth-staging/` (`supabase/config.json`, `apply.py`, tesnya) dan bagian pemakainya di `.github/workflows/staging.yml`
- `apps/web/app/_galat/sentry.ts`, `tests/p6g-pantau.spec.ts`
- `scripts/finance/pasang-wallet-staging.py` (memakai `site_url`)

## Diminta
1. Config Staging: `site_url` = `https://stag.snara.id`; `additional_redirect_urls` memuat `https://stag.snara.id/masuk/` **dan tetap** tiga alamat lama (termasuk pola pratinjau cabang).
2. `sentry.ts`: `stag.snara.id` dikenali sebagai `staging`. Alamat lama tetap dikenali.
3. Tes yang relevan diperbarui tanpa melonggarkan.
4. Periksa bahwa perubahan `site_url` diterapkan alur `staging.yml` saat digabung (kelas perubahan di `apply.py` mengizinkannya). Tulis di DEV apa yang terjadi pada tautan Wallet: kapan `WALLET_APP_URL` ikut berubah dan apakah perlu alur manual.

## Aturan keamanan
Hanya daftar alamat login Staging. Jangan mengubah penyedia Google, hook undangan/token, secret, konfigurasi Production (`prod_config` tetap alamat lamanya, `app.snara.id` belum dipakai), atau menambah pola alamat yang lebih longgar. Jangan menjalankan `apply.py` terhadap Supabase dari laptop.

## Tidak termasuk
Menghapus alamat lama, DNS/Cloudflare, Production.

## Cara uji Owner
Buka `https://stag.snara.id`, login Google: tetap berada di `stag.snara.id`. Alamat lama masih bisa login.

## Bukti
`python3 -m unittest discover -s scripts/auth-staging`, typecheck, lint. DEV-P162 dan QA-P162 di `docs/modul/pondasi/`. Push sekali.
