# DEV P70 · Effort agent per tugas

Effort adalah tingkat berpikir model agent. Model tetap `gpt-6.2-sol`. Tugas baru lewat `siapkan-tugas.sh` memakai `medium` jika PM tidak memilih. Gunakan `high` untuk migrasi, RLS atau SQL, diagnosis CI goyah, konflik gabungan, dan aturan bisnis rumit.

```sh
bash ../alat-pm/siapkan-tugas.sh '<C#n>' <kode> <brief> '<judul>' '<chat>' [--effort medium|high]
bash ../alat-pm/siapkan-tugas.sh --lanjut '<C#n>' '<pesan>' [--effort medium|high]
```

- Pembuatan sesi dan peluncuran tugas baru mengirim effort yang sama. Penugasan aktif menyimpan `effort` di entri agent pada `agents.json` lewat kunci yang sudah dipakai alat PM.
- `--lanjut` dan penerusan otomatis saat CI merah memakai effort yang tercatat, dengan `high` sebagai cadangan untuk sesi lama. Pilihan eksplisit saat `--lanjut` tersimpan untuk giliran berikutnya. Jika peluncuran gagal, pemulihan penugasan mengembalikan effort sebelumnya. Agent yang dilepas menghapus effort penugasannya.
- Jalur manual `ambil-agent.sh` tetap mengikuti bawaan `high`. Opsi per tugas tersedia di `siapkan-tugas.sh`.
- Panel terminal dan `cek-pm.sh` memakai `6.2sol·M` atau `6.2sol·H` untuk penugasan aktif. Nilai tercatat yang rusak ditandai `6.2sol·?` di terminal dan perlu diperbaiki sebelum penerusan.

## Sisa untuk PM

Setelah penggabungan, salin `siapkan-tugas.sh`, `pantau_agent.py`, `pantau-codex.py`, dan `ringkas_pm.py` dari `docs/brief/referensi-papan-tugas/` ke `../alat-pm/`. Pasang keempatnya bersama agar opsi dan label dibaca dari versi yang sama. Cek hasilnya pada peluncuran tugas pertama yang sudah diizinkan.
