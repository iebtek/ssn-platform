# QA P64 · Pemantau gabungan

Semua 69 tes alat pantau lulus, termasuk 13 skenario pemantau gabungan dan
2 tes kompatibilitas. Tes memakai respons tiruan untuk Git, GitHub, dan Codex
pada alur gabungan. Tes lama juga memakai repo Git lokal sementara.

```sh
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s docs/brief/referensi-papan-tugas -p 'tes_*.py'
```

| Kriteria | Hasil dan bukti |
| --- | --- |
| Agent selesai, push baru, CI hijau | Lulus. CI dipicu sekali. Selama CI dibaca, keluaran masih kosong. Setelah hijau, satu ringkasan berisi status, maksimal 1.500 karakter laporan, dan hasil CI. Kode keluar 0. |
| CI merah dan agent memperbaiki | Lulus. Codex tiruan dipanggil sekali, CI perbaikan hijau, dan ringkasan memakai commit dan laporan perbaikan. Setelah dua penerusan, CI merah menghasilkan kode 2. |
| Agent berhenti sebelum CI | Lulus. TANYA, GALAT, PERLU CEK PM, BELUM TERCATAT, SIAGA dan LIMIT memakai keluaran lama tanpa memicu CI. LIMIT masih menunggu kuota. TANYA saat memperbaiki menyertakan laporan terbaru dan hasil merah. |
| Push belum ada atau origin berbeda | Lulus. Kode 2 dan pesan yang sesuai muncul tanpa memicu CI. |
| Run tersedia atau pemicu gagal | Lulus. Run yang ada dipakai kembali. Penerusan yang dimatikan dan run yang belum terlihat menghasilkan pesan galat tanpa dispatch berulang. |
| Batas waktu | Lulus. Tes mensimulasikan alarm fase agent dan CI, termasuk saat Codex sedang memperbaiki. Pemantau melaporkan keadaan terakhir dan keluar dengan kode 2. |
| Perintah lama dan pembungkus baru | Lulus. Dua tes mengunci keluaran dan kode keluar lama. `bash -n` dan `tunggu-tugas.sh --help` lulus. |

`pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus.
Lint mencatat dua peringatan pada mockup HRD. Playwright dan tangkapan layar
tidak dijalankan karena P64 tidak mengubah layar.

Notifikasi `run_in_background`, dispatch GitHub, dan penerusan Codex
sesungguhnya belum diuji. PM membuktikan satu notifikasi pada tugas berikutnya
setelah memasang alat.
