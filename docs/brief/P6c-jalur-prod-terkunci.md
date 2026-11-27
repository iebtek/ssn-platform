# Brief P6c — Jalur Prod ditulis, tetap terkunci (gelombang 0)

> Dari PM, 27 Nov 2026. Untuk Codex **C#3**, **chat baru**. Baca `AGENTS.md` (terutama "Kerja paralel 3 agent") dulu.
> Cabang: `codex/p6c` dari `main`. Worktree: `.worktrees/p6c`.
> Paralel dengan C#1 (P3a fondasi layar) dan C#2 (P3i impor + migrasi impor).

## Latar
Staging sudah lengkap dan otomatis: migrasi (`staging.yml`), pengaturan Auth lewat repo (`scripts/auth-staging/`, P1c), cadangan malam ke R2 + uji pulih (P6a/P6b). Alur rilis: `main` → Worker `stag`, cabang `prod` → Worker `app` (`app.sngroup.workers.dev`) dengan Supabase `ssn-prod`. Supaya hari live tidak diisi klik dasbor, jalur yang sama untuk Prod ditulis sekarang, tetapi **terkunci** sampai PM dan owner membukanya.

## Lingkup
1. **Migrasi Prod**: workflow untuk `ssn-prod` dipicu push ke cabang `prod` dan tombol manual. Syarat buka kunci: variable `PROD_AKTIF=true` **dan** GitHub Environment `production` (persetujuan owner sebelum jalan). Tanpa keduanya: peringatan jelas, dilewati, status hijau. Tolak bila ref Prod kosong, sama dengan ref Staging, atau tidak cocok dengan variable ref Prod.
2. **Auth Prod lewat repo**: pakai ulang pola P1c dengan konfigurasi per lingkungan (Staging dan Prod), tanpa mengubah perilaku Staging. Prod: Site URL `https://app.sngroup.workers.dev`, Redirect URLs `https://app.sngroup.workers.dev/masuk/` saja, hook undangan dan token yang sama, Google aktif. Tampilkan perbedaan sebelum dipasang dan baca ulang sesudahnya, seperti Staging.
3. **Cadangan Prod**: siapkan cadangan malam dan uji pulih bulanan untuk `ssn-prod` ke bucket terpisah (usulan nama `ssn-cadangan-prod`), terkunci dengan cara yang sama. Cadangan Staging yang sudah jalan tidak boleh berubah perilakunya. Selama Prod terkunci, sumber cadangan Staging tetap `SUPABASE_STAGING_DB_URL`.
4. **Daftar yang harus disiapkan owner/PM saat buka kunci**: nama semua secret dan variable Prod, Environment `production`, token Supabase berlingkup `ssn-prod`, bucket dan kunci R2 Prod, redirect Google untuk `ssn-prod`, urutan langkah klik demi klik. Tulis di `docs/modul/platform/DEV-prod.md` dan `QA-prod.md`.
5. **Uji tanpa Prod**: uji skrip penjaga ref, pemilihan konfigurasi per lingkungan, dan mode "terkunci" dengan data contoh; buktikan di CI cabang bahwa semua job Prod terlewati dengan peringatan dan Staging tidak berubah.

## Wilayah berkas
Boleh: `.github/workflows/**`, `scripts/auth-staging/**` (boleh diganti nama/dirapikan menjadi skrip Auth per lingkungan, asalkan `staging.yml` tetap jalan sama), `scripts/auth-*/**`, `scripts/cadangan/**`, `scripts/ci/**`, `docs/modul/platform/DEV-prod.md`, `QA-prod.md`, dan dokumen platform Auth/cadangan yang terdampak.
Dilarang: `apps/**`, `packages/**`, `supabase/migrations/**`, `supabase/tests/**`, `package.json`, `pnpm-lock.yaml`.

## Larangan mutlak
Tidak ada perintah, token, atau koneksi apa pun ke `ssn-prod`. Tidak membuat Environment, secret, atau variable di GitHub. Tidak deploy ke Worker `app`.

## Kriteria selesai
- [ ] CI hijau di `codex/p6c`. Run di cabang memperlihatkan job Prod terlewati dengan peringatan.
- [ ] Workflow Staging (migrasi, Auth, cadangan, uji pulih) tetap jalan seperti sebelumnya; buktikan dengan run Staging di cabang atau tes yang setara.
- [ ] `DEV-prod.md` berisi daftar persiapan dan langkah buka kunci yang bisa diikuti owner klik demi klik.
- [ ] Diff hanya di wilayah berkas di atas, tanpa nilai secret. Laporan singkat.

## Di luar lingkup
Membuka kunci dan menjalankan apa pun ke Prod (langkah 16, bersama PM dan owner); pemantauan galat dan uji kecepatan HP (langkah 16).

## Tambahan 1 — Kunci Prod tanpa GitHub Environment (PM, 27 Nov, owner 2 A)
Tinjauan PM atas `861db3f`: dokumentasi GitHub menyatakan "Users with GitHub Free plans can only configure environments for public repositories", dan required reviewers untuk repo privat tidak tersedia di Free, Pro, maupun Team. Repo ini privat di paket gratis, jadi gerbang `production` + reviewer tidak akan pernah terbuka. Selain itu cadangan malam yang memakai Environment ber-reviewer akan menunggu persetujuan Owner setiap hari. Owner memilih tetap gratis.

Lanjut di cabang `codex/p6c` (worktree `.worktrees/p6c`, jalankan `git fetch origin && git merge origin/main` dulu):
1. Hapus pemakaian GitHub Environment dan pemeriksaan reviewer. Kunci = repository variable `PROD_AKTIF=true` **dan** pemicu yang sah: push ke `prod` atau tombol manual dari `prod` untuk migrasi/Auth; jadwal dari `main` untuk cadangan dan uji pulih. Persetujuan Owner terjadi di chat sebelum PM mengisi cabang `prod` (alur rilis yang sudah berlaku), tulis ini di DEV-prod.
2. Secret Prod menjadi **repository secret** berawalan jelas (nama di tabel DEV-prod tetap). Penjaga ref tetap: tolak bila ref Prod kosong, sama dengan Staging, atau tidak cocok dengan akhiran user pooler.
3. Cadangan malam dan uji pulih bulanan Prod berjalan **otomatis** tanpa klik Owner setelah dibuka. Gagal = email GitHub seperti Staging.
4. Hapus pemicu `codex/p6c` di `prod.yml`. Bukti mode terkunci cukup dengan tes skrip gerbang dan run manual dari cabang selain `prod` yang terlewati dengan peringatan.
5. Perbarui `DEV-prod.md` (langkah buka kunci tanpa Environment) dan `QA-prod.md`.

Wilayah, larangan mutlak, dan kriteria selesai sama seperti di atas.
