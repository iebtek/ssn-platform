# QA P96 · Sisa tinjauan Checkpoint dan P92

| Butir | Hasil | Bukti |
| --- | --- | --- |
| 1 · BUG-66 | Lulus | Tinjau dua dokumen P94 dan `git diff --check`. QA menyebut batas bukti WebKit lokal. |
| 2 · BUG-67 | Lulus lokal | Tes lama gagal saat diminta menolak jumlah bawaan nol. Tes baru lulus untuk jumlah nol, penolakan Crew tambahan, Baca, revisi, pembanding main, dan pembersihan serta pemulihan cron saat gagal dini. |
| 3 · BUG-65 | Lulus lokal | Chromium 360 lulus 7/7. WebKit 360 lulus 70/70 dengan 10 pengulangan setiap tes, 3 worker, dan tanpa retry. Termasuk pindah layar, ganti akun, dan perubahan koneksi P94. |
| 4 · BUG-62 | Lulus lokal | Tes regresi gagal 1/1 pada build sebelumnya karena Simpan masih aktif. Setelah perubahan, seluruh paket Checkpoint lulus 24/24 pada Chromium 360, Chromium 1280, dan WebKit 360. |

Typecheck, lint, tes unit, dan build lulus. Lint mencatat 3 peringatan pada referensi lama. Vitest domain mencatat 435 lulus dan 2 dilewati. Tes Node mencatat 2 lulus di DB, 10 di web, serta 389 lulus dan 2 dilewati di domain.

| Butir lanjutan | Hasil | Bukti |
| --- | --- | --- |
| 5 · BUG-64 | Terbukti, ditunda | Reproduksi Chromium 360 lulus 1/1 dengan Supabase lokal C#3. Simpan ulang tanpa mengubah jam memotong `18:05:32` menjadi `18:05:00`. Keputusan Owner masih menunggu dan penanganan BUG-64 ditunda di P96. |
| 6 · BUG-63 | Ditutup tanpa migrasi | `anon` dan `authenticated` mendapat `EXECUTE` bawaan tetapi tidak punya `USAGE` pada `hrd`. PostgREST lokal hanya mengekspos `public,graphql_public`. pgTAP jam rute efektif 7/7 dan rute lampau 15/15 lulus. |

CI cabang dijalankan Orchestrator setelah push. iPhone fisik dan login Google sungguhan belum diuji.
