# QA P66 · Siapkan tugas agent

Uji dari akar worktree.

```sh
bash -n docs/brief/referensi-papan-tugas/siapkan-tugas.sh
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s docs/brief/referensi-papan-tugas -p 'tes_*.py'
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

| Kriteria | Hasil dan bukti |
|---|---|
| Tugas baru satu perintah | Lulus. Tes menjalankan wrapper di Git lokal dengan origin sementara. Skrip memakai worktree yang tercatat dan brief terbaru dari origin, membuat cabang, membuat sesi tiruan, meneruskan prompt dan catatan, menyimpan log, lalu menjalankan pemantau sampai satu hasil CI sukses. |
| Penolakan aman | Lulus. Agent sibuk, sesi aktif, worktree kotor, cabang lokal atau remote sudah ada, brief hilang, kartu di luar To Do, dan kode cacat ditolak. Tes membandingkan cabang, status worktree, ref Git, dan isi kedua JSON serta mengonfirmasi bahwa langkah Codex belum dipanggil. |
| Antrean dan pemulihan | Lulus. Hanya kartu di To Do yang dituju berubah, termasuk ketika ada kode sama di kolom lain. Kegagalan pembuatan sesi, gagal membuka proses, dan proses keluar tanpa hasil diuji. Penugasan dan isi antrean kembali ke keadaan awal. Percobaan bersamaan dengan `ambil-agent.sh` hanya menghasilkan satu pemilik. |
| Lanjutkan sesi | Lulus. `--lanjut` memakai sesi dan cabang yang sama, mengirim pesan persis, serta meneruskan status TANYA. Agent Siaga ditolak. |
| Tes alat PM dan pemeriksaan repo | Lulus. 85 tes alat PM, termasuk 16 tes baru P66. Typecheck, lint, tes unit, dan build lulus. Lint mencatat dua peringatan di mockup HRD yang sudah ada. |

## Belum diuji

Peluncuran dengan Codex sungguhan, pemicu GitHub Actions asli lewat skrip, dan pemasangan ke folder alat PM sesudah penggabungan. Tes P66 memakai CLI tiruan dan repositori sementara. Brief ini khusus skrip, sehingga cakupan QA tidak memerlukan Playwright, Supabase lokal, atau tangkapan layar.
