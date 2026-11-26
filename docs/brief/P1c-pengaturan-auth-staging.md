# Brief P1c — Pengaturan login Staging lewat repo (bukan klik dasbor)

> Dari PM, 26 Nov 2026. Untuk Codex **C#3**, **chat baru**. Baca `AGENTS.md` dulu.
> Cabang: `codex/p1c` dari `main`. Worktree: `.worktrees/p1c`.
> Berjalan paralel dengan C#1 (P2b, migrasi CK di `codex/p2b`) dan C#2 (P1b, layar di `codex/p1b`). Jangan mengubah `supabase/migrations/**`, `supabase/tests/**`, `packages/**`, atau `apps/web/**`.

## Latar
P1 sudah digabung dan migrasinya sudah terpasang di `ssn-staging` lewat workflow `Migrasi ssn-staging` (`.github/workflows/staging.yml`). Pengaturan Auth di `ssn-staging` masih kosong. Owner memutuskan pengaturan itu ditulis di repo dan dipasang otomatis, supaya bisa diulang persis untuk `ssn-prod` kelak, tanpa klik dasbor satu per satu.

Login Google **belum** dinyalakan. Google Cloud mewajibkan halaman Kebijakan Privasi sebelum aplikasi di-Publish, dan halaman itu sedang dibuat di P1b.

## Lingkup
1. **Pengaturan Auth Staging di repo.** Pakai cara resmi Supabase CLI untuk pengaturan per proyek jarak jauh (cek dokumentasi terbaru, mis. blok `remotes` di `supabase/config.jsonc` dan `supabase config push`). Isinya untuk `ssn-staging`:
   - Hook **Before User Created** → fungsi Postgres `public.periksa_undangan_baru`.
   - Hook **Custom Access Token** → fungsi Postgres `public.periksa_token`.
   - **Site URL** `https://stag.sngroup.workers.dev`.
   - **Redirect URLs**: `https://stag.sngroup.workers.dev/masuk/`, pola untuk link pratinjau cabang Worker `stag` (cek format alamat Worker Previews di dokumentasi Cloudflare, mis. `https://*-stag.sngroup.workers.dev/masuk/`), dan `http://127.0.0.1:4173/masuk/`.
   - Penyedia Google tetap **mati**. Siapkan agar kelak cukup menambah secret GitHub untuk client ID dan secret Google, lalu menyalakannya. Tulis nama secret-nya di DEV.
   - Pengaturan lokal yang sudah ada (CI, Playwright, `supabase start`) tidak boleh berubah perilakunya.
2. **Workflow GitHub** yang memasang pengaturan itu ke `ssn-staging` setiap `main` berubah (boleh langkah baru di `staging.yml` setelah migrasi, atau workflow terpisah yang diantrekan bersama). Syarat:
   - Memakai repository secret `SUPABASE_ACCESS_TOKEN` (diisi owner) dan variable `SUPABASE_STAGING_PROJECT_REF` yang sudah ada.
   - Bila secret belum ada: peringatan jelas, dilewati, status tetap hijau (sama seperti migrasi).
   - **Hanya** ke project ref Staging. Tolak bila ref kosong atau berbeda. Tidak ada perintah atau workflow apa pun ke `ssn-prod`.
   - Tampilkan perbedaan pengaturan sebelum dipasang di log. Setelah dipasang, baca ulang pengaturan Auth dari Supabase dan gagal bila kedua hook, Site URL, atau Redirect URLs tidak sesuai.
   - Tidak mengubah pengaturan Auth lain di Staging tanpa sengaja (mis. email, pendaftaran, batas). Bila `config push` ikut mendorong nilai bawaan yang berbeda dari Staging, tulis daftar perbedaannya di laporan dan berhenti tanya PM sebelum dipasang.
3. **Uji lokal** sebisanya tanpa token asli: validasi konfigurasi, uji skrip pemeriksa ref dan pembacaan ulang dengan data contoh. Jelaskan di QA apa yang baru terbukti setelah owner mengisi token.
4. **Dokumen** `docs/modul/platform/DEV-auth-staging.md` dan `QA-auth-staging.md`: cara kerja, nama secret dan variable, cara owner membuat Access Token Supabase (klik demi klik), cara menambah Owner pertama lewat Table Editor (alamat huruf kecil, peran `owner`), dan cara memakai ulang untuk `ssn-prod` kelak (hanya dokumentasi, tanpa menjalankannya).

## Kriteria selesai
- [ ] `pnpm install --frozen-lockfile && pnpm typecheck && pnpm lint && pnpm test && pnpm build` lolos. CI hijau di `codex/p1c`.
- [ ] Workflow lolos dalam mode "secret belum ada" (peringatan + hijau) di cabang.
- [ ] `git diff --stat main...codex/p1c` hanya menyentuh `supabase/config.jsonc`, `.github/workflows/**`, skrip pendukung (mis. `scripts/auth-staging/**`), dan dokumen di atas.
- [ ] Tidak ada token, alamat email, atau isi `.env` di repo.
- [ ] Laporan singkat ke PM: perubahan, bukti uji, dan langkah owner. Tidak perlu pratinjau lokal (tidak ada perubahan layar).

## Yang dikerjakan owner (dipandu PM)
1. Membuat Access Token Supabase dan menyimpannya sebagai repository secret `SUPABASE_ACCESS_TOKEN`.
2. Setelah PM menggabungkan dan workflow hijau: menambah Owner pertama di tabel `undangan` lewat Table Editor `ssn-staging`.

## Di luar lingkup
Menyalakan Google, Worker `stag` dan R2 di Cloudflare, `ssn-prod`.
