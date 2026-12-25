# DEV P154 · Retry bertahap dan cache CI untuk image Edge Runtime

Pada 25 Des 2026, run CI gagal berulang karena pembatasan unduhan `public.ecr.aws/supabase/edge-runtime` (`toomanyrequests: Data limit exceeded`). Perubahan ini menjaga alur CI tanpa menambah biaya, akun, rahasia, atau perubahan pada `apps/` dan `supabase/`.

## Pemetaan titik unduhan image Supabase di CI

- `scripts/lokal/image-edge.mjs` dipanggil oleh `scripts/lokal/jalur.mjs` (`pnpm jalur test` saat `NOTA_AI_MODE=contoh`) dan `tests/p88-penjadwal-slip.mjs` (langkah **Uji rekonstruksi slip dan penjadwal P58** di job `check`). Sebelumnya skrip ini hanya mencoba ulang 1 kali setelah jeda 5 detik.
- `.github/workflows/ci.yml` menjalankan `pnpm jalur start` (`supabase start`) pada anchor `&supabase` di job `check`, `browser-webkit-laptop`, `browser-chromium`, dan `browser-webkit`. Log `p147-ci2.log` menunjukkan Supabase CLI 3.4.0 sudah punya retry bertahap (4 dtk, 8 dtk) serta fallback otomatis ke `ghcr.io` (terlihat pada `kong:2.8.1` dan `storage-api:v1.98.8`).
- `.github/workflows/cadangan.yml` menjalankan `supabase start --workdir "$TMPDIR/fixture" --agent yes` memakai `supabase@3.4.0` dengan retry bawaan CLI yang sama.

## Perubahan

1. `scripts/lokal/image-edge.mjs` dan `scripts/lokal/image-edge.test.mjs`
   - Coba ulang unduhan `docker pull` dengan jeda bertambah `[5_000, 15_000, 30_000]` ms (total 4 percobaan: awal + 3 retry).
   - Tambahkan parameter opsional `tunggu` pada `siapkanImageEdge` supaya tes unit dapat memverifikasi urutan jeda secara cepat tanpa tidur sungguhan.
   - Jika versi Edge Runtime tidak ditemukan atau seluruh percobaan gagal, fungsi tetap melempar error sehingga CI tetap merah.
2. `.github/workflows/ci.yml`
   - Khusus runner Linux (`runner.os == 'Linux'`), tambahkan pemulihan cache GitHub Actions (`actions/cache/restore@v5`) untuk arsip `docker-edge-runtime.tar` dengan kunci `edge-runtime-v1-<arch>-<versi>`.
   - Ketika cache hit, jalankan `docker load` sebelum `&supabase` di job `check`, `browser-chromium`, dan `browser-webkit`, lalu hapus berkas tar sementara. Dengan begitu `docker image inspect` pada `siapkanImageEdge` langsung menemukan image tanpa menyentuh registry AWS ECR.
   - Ketika cache miss, hanya job `check` yang menarik image lewat `siapkanImageEdge`, menyimpannya ke cache memakai `actions/cache/save@v5`, lalu menghapus arsip sementara. Runner macOS tidak memakai cache GitHub mengikuti pola `setup-node` dan `browser-cache` yang sudah ada.
   - Tidak ada langkah `continue-on-error` baru dan tidak ada tes atau pemeriksaan yang dikurangi.

## Perbandingan lama CI

- **Sebelum (bukti log `p147-ci.log` & `p147-ci2.log`, 25 Des 2026)**
  - `Chromium (1280)` mengunduh `edge-runtime:v1.79.5` selama sekitar 8,4 detik (`04:36:50Z–04:36:58Z`) dan pada run berikutnya sekitar 8,3 detik (`05:22:43Z–05:22:51Z`).
  - `WebKit (3/3)` mengunduh `edge-runtime:v1.79.5` selama sekitar 2,7 detik (`04:36:39Z–04:36:42Z`).
  - Job `check` gagal pada `tests/p88-penjadwal-slip.mjs` setelah 8 detik (`04:37:55Z–04:38:03Z`) karena dua percobaan `docker pull` ditolak `toomanyrequests: Data limit exceeded`.
- **Sesudah**
  - Cache GitHub Actions untuk `edge-runtime` **belum terisi** dan run CI pertama sesudah perubahan ini belum dijalankan, sehingga durasi sesudah perubahan belum bisa dibandingkan dengan angka nyata.

## Sisa untuk PM

- Image selain `edge-runtime` yang ditarik oleh `supabase start` (`postgres`, `gotrue`, `postgrest`, `kong`, `storage-api`, `postgres-meta`, `realtime`) masih mengandalkan retry dan fallback `ghcr.io` bawaan Supabase CLI 3.4.0. Bila pembatasan `toomanyrequests` di `supabase start` kembali menggagalkan CI, perlu evaluasi cache image tambahan atau pembaruan Supabase CLI di brief terpisah.
- Pastikan run CI pertama di `codex/p154` berhasil mengisi cache `edge-runtime-v1-X64-v1.79.5` dan run berikutnya memulihkan cache tersebut tanpa menarik ulang dari AWS ECR.
