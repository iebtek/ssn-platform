# QA P96 · Sisa tinjauan Checkpoint dan P92

| Butir | Hasil | Bukti |
| --- | --- | --- |
| 1 · BUG-66 | Lulus | Tinjau dua dokumen P94 dan `git diff --check`. QA menyebut batas bukti WebKit lokal. |
| 2 · BUG-67 | Lulus lokal | Tes lama gagal saat diminta menolak jumlah bawaan nol. Tes baru lulus untuk jumlah nol, penolakan Crew tambahan, Baca, revisi, pembanding main, dan pembersihan serta pemulihan cron saat gagal dini. |
| 3 · BUG-65 | Lulus lokal | Chromium 360 lulus 7/7. WebKit 360 lulus 70/70 dengan 10 pengulangan setiap tes, 3 worker, dan tanpa retry. Termasuk perubahan koneksi P94. Bukti pembanding untuk pindah layar dan ganti akun ada di bawah. |
| 4 · BUG-62 | Lulus lokal | Tes regresi gagal 1/1 pada build sebelumnya karena Simpan masih aktif. Setelah perubahan, seluruh paket Checkpoint lulus 24/24 pada Chromium 360, Chromium 1280, dan WebKit 360. |

Typecheck, lint, tes unit, dan build lulus. Lint mencatat 3 peringatan pada referensi lama. Vitest domain mencatat 435 lulus dan 2 dilewati. Tes Node mencatat 2 lulus di DB, 10 di web, serta 389 lulus dan 2 dilewati di domain.

| Butir lanjutan | Hasil | Bukti |
| --- | --- | --- |
| 5 · BUG-64 | Terbukti, ditunda | Reproduksi Chromium 360 lulus 1/1 dengan Supabase lokal C#3. Simpan ulang tanpa mengubah jam memotong `18:05:32` menjadi `18:05:00`. Keputusan Owner masih menunggu dan penanganan BUG-64 ditunda di P96. |
| 6 · BUG-63 | Ditutup tanpa migrasi | `anon` dan `authenticated` mendapat `EXECUTE` bawaan tetapi tidak punya `USAGE` pada `hrd`. PostgREST lokal hanya mengekspos `public,graphql_public`. pgTAP jam rute efektif 7/7 dan rute lampau 15/15 lulus. |

CI cabang dijalankan Orchestrator setelah push. iPhone fisik dan login Google sungguhan belum diuji.

## Pembanding BUG-65 setelah tinjauan kedua

Build pembanding memakai `layar.tsx` dari `origin/main` (`029f1a60)) dan dua tes P96 yang sama. Keduanya dijalankan di WebKit 360 pada Supabase lokal C#3 dengan satu worker tanpa retry.

| Skenario | Layar dari `origin/main` | Layar P96 |
| --- | --- | --- |
| Pindah layar | Lulus 3/3 | Lulus 10/10 |
| Ganti akun | Gagal 3/3, ada satu pembacaan hari tambahan saat tes mengharapkan nol | Lulus 10/10 |

Uji ganti akun membedakan kode lama dari P96. Bukti uji pindah layar terbatas pada perilaku yang terlihat dalam pengulangan WebKit. Tes itu juga lulus pada kode lama, sehingga pembatalan pemanggilan internal `segarkan` setelah layar ditutup belum terbukti secara terpisah.

## Uji penjaga konfigurasi BUG-67

Dua uji negatif mengubah format konfigurasi saat dibaca. Perubahan ID proyek dan perubahan format port masing-masing memicu assert yang sesuai sebelum database pembanding dinyalakan. Dengan konfigurasi repo, P92 penuh dan uji pemulihan saat gagal dini lulus pada database sintetis lokal.
