# P20: Panel: tanda hidup PM dan kartu usang disaring

> Dibuat PM 7 Des 2026, ACC Owner (grill pemantauan, Q4 ya). Alat PM, bukan aplikasi. Cabang `codex/p20` dari `origin/main`. Tanpa `apps/`.

1. **Tanda hidup PM** di panel samping (`~/Documents/claude-project/alat-pm/pantau-codex.py`), di bawah AGENTS: baca `/tmp/ssn-pantau/pm-cek.txt` (isi: jam cek `HH:MM`, ditulis PM tiap cek, setiap 30 menit). Tampil `PM cek 19:25 ✓`. Hijau sampai 35 menit. Lebih dari 35 menit tidak diperbarui: kuning dengan umur (`PM cek 19:02 ⚠ sudah 36 mnt`), lebih dari 60 menit: merah. Berkas tidak ada: `PM cek —`.
2. **Kartu usang**: tugas ONGOING yang sudah digabung ke `main` dan CI `main` terbaru hijau tidak tampil `CI main failed`; status gagal hanya dari CI main terbaru, bukan data lama (contoh: P14c-3 tampil gagal padahal sudah digabung).
3. Cadangkan dulu `pantau-codex.py` (`.bak-p20`). Jangan ubah `papan.json`, `tugas-ok.json`, `agents.json`. Tambah tes ramping di `tes_pantau.py`; `py_compile` dan tes lulus. Tempel keluaran render asli di QA.
4. Salin hasil ke `docs/brief/referensi-papan-tugas/pantau-codex.py`. Tulis `docs/modul/platform/DEV-P20.md` dan `QA-P20.md`. Commit dan push cabang.
