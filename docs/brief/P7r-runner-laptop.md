# P7r — CI dan Migrasi Staging jalan di laptop owner (self-hosted runner)

> Dibuat PM 28 Nov 2026. Cabang: `codex/p7r` dari `origin/main`. Agent: C#3.
> Alasan: jatah gratis GitHub Actions (2.000 menit/bulan, repo privat) habis 28 Nov (268 run ≈ 2.015 menit; satu CI ≈ 16 menit). Owner memilih runner di laptop sendiri: gratis tanpa batas menit.

## Lingkungan runner
- Mac owner: Apple Silicon (arm64), 8 CPU, 16 GB RAM, Docker 29 sudah terpasang. Laptop yang sama juga menjalankan 3 worktree Codex (`.worktrees/p3`, `p4`, `p5`) yang memakai Supabase lokal per jalur (`SSN_JALUR`, `scripts/lokal/port.mjs`).
- Runner didaftarkan owner di `~/actions-runner` (di luar repo) dengan label tambahan `ssn`, berjalan sebagai layanan (`svc.sh`). Owner yang memegang token pendaftaran; agent tidak menyentuhnya.
- Shell bawaan macOS = bash 3.2 (tanpa `mapfile`), tidak ada `apt`.

## Lingkup
1. **`ci.yml` dan `staging.yml`**: `runs-on` dipilih lewat repository variable `CI_RUNNER`:
   - kosong atau `laptop` → `[self-hosted, macOS, ARM64, ssn]` (bawaan baru);
   - `github` → `ubuntu-latest` (kembali ke GitHub saat jatah pulih atau berbayar), tanpa ubah kode.
   - `cadangan.yml`, `prod.yml`, `uji-pulih.yml` **tidak diubah** (tetap ubuntu; cadangan Prod tidak boleh bergantung pada laptop).
2. **Langkah yang khusus Linux** dibuat aman di macOS:
   - `playwright install-deps` hanya di Linux (`if: runner.os == 'Linux'`).
   - Ganti `mapfile` dengan cara yang jalan di bash 3.2 dan bash 5 (atau pakai node).
   - `jq` jangan diasumsikan ada di Mac; pakai node/python bila perlu.
   - Cache browser Playwright: di runner laptop browser tersimpan permanen, jadi `actions/cache` cukup di Linux.
3. **Isolasi dari worktree Codex**: Supabase CI memakai jalur khusus (project_id dan port sendiri, mis. lewat mekanisme `SSN_JALUR` yang sudah ada, jalur `ci`) supaya tidak bentrok dengan Supabase agent. URL anon key untuk build mengikuti port jalur itu. Di akhir job selalu dihentikan (`if: always()`, `supabase stop --no-backup` untuk jalur CI) supaya Docker tidak menumpuk. Folder kerja runner (`_work`) tidak boleh menyentuh repo utama atau worktree.
4. **Keamanan**:
   - Trigger tetap `push` main dan `workflow_dispatch` (tanpa `pull_request` dari fork).
   - Rahasia Staging hanya lewat `env` job, tidak ditulis ke berkas atau log.
   - Tidak ada `sudo`.
5. **Panduan owner** `docs/panduan/runner-laptop.md`, klik demi klik dalam bahasa awam:
   - daftar runner;
   - cek runner hidup (ikon hijau "Idle");
   - menyalakan ulang layanan;
   - kembali ke GitHub (`CI_RUNNER=github`);
   - catatan bahwa laptop harus menyala dan tidak tidur selama CI jalan.

## Kriteria selesai
- `gh workflow run CI --ref codex/p7r` jalan di runner laptop dan hijau dengan cakupan penuh: db, web, tiga proyek Playwright termasuk webkit-360.
- Simulasi `CI_RUNNER=github` dibuktikan lewat `actionlint` atau pembacaan ekspresi. Jangan jalankan di GitHub karena jatah habis.
- Saat CI jalan, Supabase lokal worktree agent tetap hidup dan tidak terganggu (buktikan dengan `supabase status` jalur agent sebelum dan sesudah).
- Setelah job selesai, tidak ada kontainer jalur CI yang tertinggal.
- Laporan QA di `docs/modul/platform/QA-P7r.md` mencantumkan durasi CI di laptop dibanding ±16 menit di GitHub.

## Cara uji
1. Tunggu PM mengabari bahwa runner owner sudah "Idle" di Settings → Actions → Runners.
2. Push `codex/p7r`, lalu jalankan `gh workflow run CI --ref codex/p7r`.
3. Pantau `gh run watch`.
4. Uji `staging.yml` hanya bisa di main. Setelah digabung, PM memantau run "Migrasi ssn-staging" pertama di laptop.
