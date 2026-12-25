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
   - Hanya job `check` yang menyimpan cache (`actions/cache/save@v5`). Saat cache miss, `check` menarik image lewat `siapkanImageEdge` lalu menyimpannya, sedangkan job browser lain tetap menarik image sendiri tanpa menyimpan. Runner macOS tidak memakai cache GitHub mengikuti pola `setup-node` dan `browser-cache` yang sudah ada.
   - Bila `docker load` gagal, job hanya memberi peringatan dan image diunduh lewat `siapkanImageEdge`. Arsip cache yang rusak tetap tersimpan di kunci yang sama sampai kuncinya diganti atau cache dihapus.
   - Tidak ada langkah `continue-on-error` baru dan tidak ada tes atau pemeriksaan yang dikurangi.

## Perbandingan lama CI

- **Sebelum (bukti log `p147-ci.log` & `p147-ci2.log`, 25 Des 2026)**
  - `Chromium (1280)` mengunduh `edge-runtime:v1.79.5` selama sekitar 8,4 detik (`04:36:50Z–04:36:58Z`) dan pada run berikutnya sekitar 8,3 detik (`05:22:43Z–05:22:51Z`).
  - `WebKit (3/3)` mengunduh `edge-runtime:v1.79.5` selama sekitar 2,7 detik (`04:36:39Z–04:36:42Z`).
  - Job `check` gagal pada `tests/p88-penjadwal-slip.mjs` setelah 8 detik (`04:37:55Z–04:38:03Z`) karena dua percobaan `docker pull` ditolak `toomanyrequests: Data limit exceeded`.
- **Sesudah (run 51750112564 di `codex/p154`, cache masih kosong)**
  - Job `check` tidak menemukan cache, mengunduh dan mengarsipkan image selama 19 detik, lalu menyimpan `edge-runtime-v1-X64-v1.79.5` dalam 3 detik.
  - Pemulihan dari cache **belum terukur** karena run itu yang pertama mengisinya. Cache cabang tidak terbaca oleh `main`, jadi `main` mengisi cache sendiri pada run pertamanya.

## Batas waktu job CI

CI `main` 51749962908 (54e51d76) percobaan pertama batal karena job `check` melewati 35 menit. Tidak ada tes yang gagal. Angka diambil dari `gh api .../attempts/1/jobs`.

| Job | Total | Tes browser | Batas lama | Batas baru |
| --- | ---: | ---: | ---: | ---: |
| `check` | 35,4 menit (dibatalkan) | 27 menit, belum selesai | 35 | 55 |
| `Chromium (1280)` | 33 menit | 30 menit | 40 | 55 |
| `WebKit` (3 shard) | 12–18 menit | 9–14 menit | 24 | 24 |

Di luar tes browser, `check` memakai sekitar 8 menit, lalu masih menjalankan **Uji aplikasi lama tanpa alamat**. Dengan tes browser 30 menit, totalnya sekitar 40 menit, sehingga batas 55 menit memberi ruang sekitar 15 menit. Angka 55 sama dengan batas `check` di runner laptop.

Menaikkan batas dipilih daripada memecah shard karena hanya mengubah dua angka dan tidak menambah job, waktu persiapan, atau penggabungan laporan. Konsekuensinya, job yang macet baru dihentikan setelah 55 menit. Jumlah tes tetap.

## Sisa untuk PM

- Image selain `edge-runtime` yang ditarik oleh `supabase start` (`postgres`, `gotrue`, `postgrest`, `kong`, `storage-api`, `postgres-meta`, `realtime`) masih mengandalkan retry dan fallback `ghcr.io` bawaan Supabase CLI 3.4.0. Bila pembatasan `toomanyrequests` di `supabase start` kembali menggagalkan CI, perlu evaluasi cache image tambahan atau pembaruan Supabase CLI di brief terpisah.
- Pastikan run CI pertama di `codex/p154` berhasil mengisi cache `edge-runtime-v1-X64-v1.79.5` dan run berikutnya memulihkan cache tersebut tanpa menarik ulang dari AWS ECR.
