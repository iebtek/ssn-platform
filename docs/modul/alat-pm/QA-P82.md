# QA P82 · Antrean pesan agent

| Butir | Hasil | Bukti di `tes_pantau_agent.py` |
| --- | --- | --- |
| 1. Simpan saat sibuk | Lulus | Dua proses `--lanjut` bersamaan sama-sama keluar 0 dan mencetak satu baris konfirmasi. Kedua pesan tersimpan. Proses Codex tiruan belum dipanggil. |
| 2. Kirim otomatis | Lulus | Pemantau mengambil dua pesan sesuai urutan masuk dan mengirim masing-masing sekali. Sesi, cabang, dan pilihan effort cocok. Salinan laporan awal dan laporan setelah pesan pertama identik dengan isi aslinya. Tes juga mencakup sesi yang berhenti sesudah dicek dan pesan masuk saat CI sedang diperbaiki. |
| 3. Gagal disertai alasan | Lulus | Agent dilepas, pindah cabang, ganti sesi, dan ganti giliran. Pesan tertahan dan alasan tampil. Gagal membuka atau menjalankan Codex juga menahan pesan. Pengiriman yang terputus tetap tercatat tanpa pengiriman ganda. |
| 4. Terlihat di pemeriksaan | Lulus | Pemeriksa membaca pesan dari penyimpanan saat pemantau sudah berhenti. Agent, cabang, jam WIB, baris pertama, dan status penugasan tampil. Baris kedua tidak ikut. |
| 5. Tes otomatis | Lulus | 52 tes di berkas pemantau, termasuk 17 tes P82. Total 161 tes Python alat PM memakai data uji. |

## Tinjauan Orchestrator

| Temuan | Hasil | Bukti |
| --- | --- | --- |
| Pemulihan pesan tertahan | Lulus | Perintah lihat, kirim ulang, dan buang muncul di pemantau dan `cek-pm.sh`. Pesan beda penugasan dapat dilihat dan dibuang. Hasil kirim yang belum tercatat memerlukan konfirmasi sebelum kirim ulang. Pemantau yang masih mencatat hasil menahan perubahan. Buang pesan terdepan membuka pengiriman pesan berikutnya dan penerusan CI merah. |
| Antrean tanpa pemantau | Lulus | `--lanjut` saat sesi kosong menjalankan pesan lama lalu pesan baru sekali masing-masing dan memantau hingga CI hijau tiruan. |
| Pesan menyusul saat status selesai | Lulus | Tes menyisipkan pesan tepat setelah status `SELESAI` dibaca. Pemantau mengecek ulang dan mengirim sebelum keluar. |

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus. Lint melaporkan 3 peringatan di luar perubahan P82.
- Playwright dan Supabase lokal tidak dijalankan karena P82 hanya mengubah skrip alat PM.
- Belum terbukti di sesi Codex sungguhan dan di pemasangan Orchestrator. Cara uji ada di [DEV P82](DEV-P82.md).
