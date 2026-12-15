# QA P96 · Sisa tinjauan Checkpoint dan P92

| Butir | Hasil | Bukti |
| --- | --- | --- |
| 1 · BUG-66 | Lulus | Tinjau dua dokumen P94 dan `git diff --check`. QA menyebut batas bukti WebKit lokal. |
| 2 · BUG-67 | Lulus lokal | Tes lama gagal saat diminta menolak jumlah bawaan nol. Tes baru lulus untuk jumlah nol, penolakan Crew tambahan, Baca, revisi, pembanding main, dan pembersihan serta pemulihan cron saat gagal dini. |
| 3 · BUG-65 | Lulus lokal | Chromium 360 lulus 7/7. WebKit 360 lulus 70/70 dengan 10 pengulangan setiap tes, 3 worker, dan tanpa retry. Termasuk pindah layar, ganti akun, dan perubahan koneksi P94. |
