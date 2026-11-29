# P6r — Dua runner CI di laptop + cadangan/Prod pindah ke laptop

> Dibuat PM 29 Nov 2026. Cabang: `codex/p6r` dari `origin/main`. Agent: C#1 (`.worktrees/p3`, jalur 1).
> Alasan: (1) runner laptop hanya mengerjakan satu CI sekaligus, antrean menumpuk saat beberapa cabang siap (owner 2 A, 29 Nov). (2) Job di server GitHub (`ubuntu-24.04`) ditolak: "recent account payments have failed or your spending limit needs to be increased". Cadangan malam 28 dan 29 Nov gagal. Owner memilih memindahkan job itu ke laptop (owner 1 B, 29 Nov). Keputusan ini **mengganti** aturan P7r "cadangan Prod tidak boleh bergantung pada laptop", tetapi harus tetap bisa dikembalikan ke GitHub tanpa ubah kode.

## Lingkungan
- Mac owner: Apple Silicon, 8 CPU, 16 GB RAM, Docker Desktop (memori VM dinaikkan owner ke ±10 GB). macOS bash 3.2, tanpa `apt`, tanpa `sudo`.
- Runner 1: `~/actions-runner`, nama `laptop-owner`, label `self-hosted,macOS,ARM64,ssn`.
- Runner 2 (dipasang PM): `~/actions-runner-2`, nama `laptop-owner-2`. Label `ssn` baru ditambahkan PM **setelah** cabang ini digabung, supaya sebelum itu tidak ada dua CI yang berebut jalur `ci`.
- Tiap runner punya berkas `.env` di foldernya, yang dibaca runner dan diteruskan ke job: runner 1 `SSN_JALUR_RUNNER=ci`, runner 2 `SSN_JALUR_RUNNER=ci2` (diisi PM).
- Alat di laptop: `age` sudah ada (Homebrew). `psql`/`pg_dump` 17 dan `aws` CLI belum ada; PM memasang lewat Homebrew (`libpq` atau `postgresql@17`, `awscli`) sebelum uji.

## Lingkup
1. **Jalur CI kedua `ci2`** (`scripts/lokal/port.mjs`, `port.test.mjs`, `jalur.mjs`):
   - `ci2` → `{ id: "ssn-ck-jalur-ci2", api: 60501, preview: 4250, tes: 4251 }`. Sama seperti `ci`, hanya boleh di `GITHUB_ACTIONS=true`.
   - Semua perlakuan khusus `ssn-ck-jalur-ci` (mis. `jalur.mjs` baris pengecualian layanan) berlaku juga untuk `ci2`.
   - Port tidak boleh bentrok dengan jalur 1–3, `ci`, dan Supabase fixture cadangan (57420–57422) maupun Postgres drill (lihat butir 3).
2. **`ci.yml`**: jalur dipilih dari env runner, bukan ditulis mati. Mis. langkah awal menulis `SSN_JALUR=${SSN_JALUR_RUNNER:-ci}` dan `SUPABASE_CI_PROJECT=ssn-ck-jalur-<jalur>` ke `$GITHUB_ENV`. Bila CI jalan di GitHub (`CI_RUNNER=github`), tetap `ci`. Langkah stop Supabase `if: always()` memakai project jalur yang sama. Periksa juga `staging.yml` dan skrip CI lain yang menganggap jalur `ci`.
3. **Cadangan, Prod, uji pulih ke laptop** (`cadangan.yml`, `prod.yml`, `uji-pulih.yml`; termasuk job `uji-cadangan` di `ci.yml` lewat `workflow_call`):
   - `runs-on` lewat repository variable baru `CADANGAN_RUNNER`: kosong atau `laptop` → `[self-hosted, macOS, ARM64, ssn]`; `github` → `ubuntu-24.04`. Pola sama dengan `CI_RUNNER`.
   - `services: postgres` tidak didukung di runner macOS. Ganti dengan `docker run` Postgres 17 bernama unik per run (mis. pakai `github.run_id`), port tetap 57432 boleh asal satu-satunya pemakai; pastikan dihentikan dan dihapus di langkah `if: always()`. Kalau dua runner bisa menjalankan dua job yang memakai 57432 bersamaan, pilih port per jalur.
   - `scripts/cadangan/install-runner.sh`: di Linux tetap seperti sekarang; di macOS **tidak memasang apa pun dan tanpa sudo**, cukup memeriksa `age`, `psql`/`pg_dump`/`pg_restore` versi 17, dan `aws`, menambahkan folder bin Homebrew yang benar ke `$GITHUB_PATH`, dan gagal dengan pesan jelas bila ada yang kurang.
   - Supabase fixture (`bukti`) di macOS: dihentikan `--no-backup` di akhir (`if: always()`), tidak meninggalkan kontainer.
   - Penjaga Prod (`prod_guard.py`, `prod-gate.sh`) tidak dilonggarkan. Rahasia hanya lewat `env` job, tidak ditulis ke berkas di luar `$RUNNER_TEMP`, dan berkas sementara (dump, berkas terenkripsi) dihapus di akhir job meski gagal.
   - Skrip Python harus jalan dengan `python3` bawaan macOS/Homebrew (cek fitur yang dipakai).
4. **Panduan owner** `docs/panduan/runner-laptop.md`, tambah bagian dalam bahasa awam:
   - Ada dua runner; yang menganggur hampir tidak memakai tenaga laptop.
   - **Cadangan malam jalan 02.07 WIB, pengaman Prod 02.37 WIB, uji pulih tanggal 2 pukul 04.17 dan 04.47 WIB.** Laptop harus menyala, tercolok listrik, dan tidak tidur di jam itu. Tulis langkah klik demi klik pengaturan macOS supaya laptop tidak tidur saat tercolok (System Settings), plus catatan bila tutup laptop ditutup.
   - Cara kembali ke GitHub: set `CADANGAN_RUNNER=github` dan/atau `CI_RUNNER=github`.
   - Cara melihat cadangan semalam berhasil (Actions → Cadangan database → ✅).

## Kriteria selesai
- `node --test scripts/lokal/port.test.mjs` mencakup `ci2`; typecheck, lint, unit lulus.
- `actionlint` (atau pembacaan ekspresi) membuktikan: tanpa variabel → laptop; `github` → ubuntu, untuk kelima workflow.
- Bukti lokal di laptop (tanpa rahasia asli): `test_flow.py` (perjalanan cadangan + tiga kegagalan) lulus memakai Postgres `docker run` dan Supabase fixture, lalu tidak ada kontainer tertinggal.
- Simulasi dua CI bersamaan secara lokal: jalur `ci` dan `ci2` bisa start bersamaan tanpa bentrok port/nama kontainer (cukup `supabase start` kedua jalur dengan `GITHUB_ACTIONS=true` lalu stop), Supabase jalur agent tetap hidup.
- `gh workflow run ci.yml --ref codex/p6r` hijau di runner 1.
- Laporan `docs/modul/platform/QA-P6r.md` dan `DEV-P6r.md`.

## Setelah digabung (PM)
1. Tambah label `ssn` ke runner 2, isi `.env` kedua runner.
2. Jalankan `gh workflow run cadangan.yml` di `main` dan pastikan cadangan Staging terunggah ke R2 (✅ dan ringkasan job).
3. Jalankan dua CI cabang bersamaan dan cek keduanya jalan paralel tanpa bentrok.
4. Pantau satu malam cadangan terjadwal.

## Jangan
- Jangan ubah rahasia, variabel repo, atau runner (wilayah PM/owner).
- Jangan ubah kode aplikasi di `apps/` atau migrasi.
- Commit, push cabang, lapor singkat, berhenti. PM yang menjalankan CI.
