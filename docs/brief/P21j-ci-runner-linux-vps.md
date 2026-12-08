# P21j: CI memakai runner Linux (VPS) sebagai runner tambahan

> PM 8 Des 2026, Owner 1 A (sewa VPS percobaan 1 bulan). Tanpa `apps/`. Cabang `codex/p21j` dari `origin/main`. **Jalan setelah VPS terpasang dan runner `ssn-linux` online** (lihat `docs/panduan-vps-runner.md`) dan setelah P21g digabung.

**Tujuan:** mengurangi beban Mac (2 runner laptop + agent) dan tes goyah karena laptop sibuk, tanpa mengganti runner Mac yang sudah terbukti.

1. `scripts/ci/pilih_runner.py` dan `.github/workflows/ci.yml`: tambah pilihan runner `["self-hosted","Linux","X64","ssn-linux"]` di samping runner Mac (`ssn`) dan cadangan GitHub. Urutan pilih: runner Mac kosong → runner Linux kosong → antre/cadangan GitHub sesuai aturan sekarang.
2. Pastikan langkah CI yang khusus macOS (jalur Supabase `SSN_JALUR`, path, perintah `brew`, dsb.) juga jalan di Linux. Isolasi jalur database tidak boleh bentrok dengan runner Mac.
3. Profil tes Playwright di Linux menjalankan profil yang sama dengan runner Mac (Chromium dan WebKit 360/1280). Bila WebKit Linux berbeda hasil, catat tes mana di DEV dan tanya PM; jangan melemahkan tes.
4. Bisa dimatikan lewat variabel repo (mis. `CI_LINUX=off`) tanpa mengubah kode.
5. Panel `alat-pm/pantau-codex.py`: tampilkan runner Linux sebagai Runner berikutnya (kerjakan di salinan, `.bak-p21j`).
6. Bukti: 2 run CI di runner Linux hijau, lama run dicatat. Tulis `docs/modul/platform/DEV-P21j.md` dan `QA-P21j.md`. Commit dan push cabang.
