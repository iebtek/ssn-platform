# QA P82 · Antrean pesan agent

| Butir | Hasil | Bukti di `tes_pantau_agent.py` |
| --- | --- | --- |
| 1. Simpan saat sibuk | Lulus | Dua proses `--lanjut` bersamaan sama-sama keluar 0 dan mencetak satu baris konfirmasi. Kedua pesan tersimpan. Proses Codex tiruan belum dipanggil. |
| 2. Kirim otomatis | Lulus | Pemantau mengambil dua pesan sesuai urutan masuk dan mengirim masing-masing sekali. Sesi, cabang, dan pilihan effort cocok. Salinan laporan awal dan laporan setelah pesan pertama identik dengan isi aslinya. Tes juga mencakup sesi yang berhenti sesudah dicek dan pesan masuk saat CI sedang diperbaiki. |
| 3. Gagal disertai alasan | Lulus | Agent dilepas, pindah cabang, ganti sesi, dan ganti giliran. Pesan tertahan dan alasan tampil. Gagal membuka atau menjalankan Codex juga menahan pesan. Pengiriman yang terputus tetap tercatat tanpa pengiriman ganda. |
| 4. Terlihat di pemeriksaan | Lulus | Pemeriksa membaca pesan dari penyimpanan saat pemantau sudah berhenti. Agent, cabang, jam WIB, baris pertama, dan status penugasan tampil. Baris kedua tidak ikut. |
| 5. Tes otomatis | Lulus | 45 tes di berkas pemantau, termasuk 10 tes P82. Total 154 tes Python alat PM memakai data uji. |

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus. Lint melaporkan 3 peringatan di luar perubahan P82.
- Playwright dan Supabase lokal tidak dijalankan karena P82 hanya mengubah skrip alat PM.
- Belum terbukti di sesi Codex sungguhan dan di pemasangan Orchestrator. Cara uji ada di [DEV P82](DEV-P82.md).
