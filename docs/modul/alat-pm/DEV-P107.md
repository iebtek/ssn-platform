# DEV P107 · Verifikasi identitas pada skrip gabung

Patch untuk `gabung.sh` terpasang tersedia di [referensi P107](../../brief/referensi-papan-tugas/gabung-identitas.patch). Sumber dicocokkan dengan SHA-256 brief. Patch tanpa baris konteks menjaga jalur lokal dan atribusi asli tetap di luar berkas patch.

Worktree sementara membaca identitas eksplisit dari konfigurasi lokal repo induk. Pemeriksaan menolak sumber yang kosong, nilai ganda, atau identitas efektif penulis maupun pembuat commit yang berbeda. Alamat GitHub noreply harus cocok dengan nilai eksplisit repo induk. Skrip tidak menulis konfigurasi.

Sesudah merge, skrip meminta objek commit mentah dari Git. Commit harus baru dan memiliki dua induk yang sesuai dengan dasar merge dan kepala cabang yang ditinjau. Kedua identitas mentah harus sama dengan identitas yang diperiksa sebelum merge. Push ke `refs/heads/main` memakai SHA objek yang sudah diperiksa. Pesan penolakan tampil tanpa nilai identitas atau keluaran mentah Git dari pemeriksaan dan merge. `--cek` tetap berhenti setelah pemeriksaan konflik, sebelum worktree dibuat.

## Pemasangan oleh Orchestrator

1. Setelah review dan CI cabang hijau, ulangi simulasi di [QA P107](QA-P107.md) dengan sumber terpasang. Cocokkan kembali SHA-256 sumber dengan brief. Hentikan pemasangan jika berbeda.
2. Dari direktori alat PM, buat cadangan baru dengan `cp -p gabung.sh gabung.sh.pra-P107`. Gunakan nama cadangan yang belum ada.
3. Isi `PATCH_P107` dengan jalur patch di cabang yang diperiksa. Jalankan pemeriksaan dan pemasangan berikut dari direktori alat PM.

   ```sh
   git apply --check --unidiff-zero "$PATCH_P107" &&
     git apply --unidiff-zero "$PATCH_P107" &&
     bash -n gabung.sh
   ```

4. Pasang sebelum gabungan pertama yang membutuhkan pengaman ini. Jika pemasangan atau pemeriksaan sesudah pemasangan gagal, pulihkan cadangan dengan `cp -p gabung.sh.pra-P107 gabung.sh`, lalu cocokkan SHA-256 hasil pemulihan dengan brief.

## Sisa untuk PM

Review patch, cek CI cabang, ulang simulasi, dan pasang patch pada alat lokal. Simulasi memakai remote dan status CI tiruan. Skrip aktif tetap versi awal dan alur gabung nyata belum dijalankan.
