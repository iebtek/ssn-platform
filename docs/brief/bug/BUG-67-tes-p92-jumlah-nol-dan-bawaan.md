# BUG-67 · Tes P92: jumlah nol diterima dan daftar baris bawaan ditulis tangan

Temuan Orchestrator dari P95 · 15 Des 2026 · dicek ke kode. Kecil, teknis; **belum Locked**.

**Cara melihat:** `tests/p92-periode-gaji.mjs` baris 56 (`barisBawaan` ditulis tangan) dan baris 70 (`pastikanBersih` hanya menolak jumlah `> 0` yang berbeda dari bawaan). Akibatnya: (1) tabel bawaan yang hilang (jumlah 0) tidak tertangkap; (2) tiap migrasi baru yang menanam baris bawaan akan memerahkan CI `main` seperti kasus P91 dan P92 (diperbaiki P95).

**Hasil diminta:** daftar baris bawaan diturunkan dari database kosong yang baru dimigrasi (bukan tulisan tangan), dan tabel bawaan yang hilang ikut terdeteksi. Tes gagal pada contoh sebelum perbaikan, lulus sesudahnya. Tidak melemahkan pemeriksaan data Crew sintetis.

**Konteks:** [DEV-P95](../../modul/hrd/DEV-P95.md), [QA-P95](../../modul/hrd/QA-P95.md).
