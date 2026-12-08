# P21i: Status tugas dihitung otomatis

> PM 8 Des 2026, ACC Owner (3 A: antre setelah P21f dan P21h). Alat PM. Cabang `codex/p21i` dari `origin/main` **setelah P21h digabung**. Berkas `alat-pm/pantau-codex.py`, `papan-tugas.py`. Sumber ide: `docs/riset-orkestrator-agent.md` (ide 2).

**Tujuan:** panel dan papan menurunkan tahap tugas dari fakta (git, CI, proses agent), sehingga PM tidak lupa memperbarui berkas.

1. Daftar dulu di DEV setiap suntingan manual PM sekarang (`agents.json` `judul`/`chat`, `tugas-ok.json`, `prod` di `papan.json`, `todo`) dan tentukan mana yang bisa dihitung.
2. Dihitung otomatis: agent dianggap Siaga bila cabangnya sudah di `main`, CI main hijau, dan tidak ada proses agent; tugas alat PM (cabang tanpa `apps/`) dianggap Done saat digabung dan CI main hijau; kartu To Do pindah sendiri saat cabangnya mulai punya commit.
3. Tetap manual (keputusan Owner): OK uji Owner (`tugas-ok.json`) dan rilis Prod aplikasi.
4. Data lama tetap terbaca; bila fakta dan berkas bertentangan, tampilkan tanda peringatan kecil, jangan menimpa berkas.
5. Kerja di salinan, `.bak-p21i`, tes ramping lulus, render 188 × 49. Tulis `docs/modul/platform/DEV-P21i.md` dan `QA-P21i.md`. Commit dan push cabang.
6. Bug panel yang ikut diperbaiki: langkah CI "typecheck" yang sudah selesai masih tampil sedang berjalan di panel (kotak CI dan tahap tugas). Cari penyebabnya di pembacaan langkah CI, perbaiki, dan tambahkan tes ramping.
