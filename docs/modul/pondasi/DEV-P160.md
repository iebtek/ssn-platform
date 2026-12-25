# DEV P160 · Stabilkan CI

Tugas teknis murni tanpa perubahan `apps/web/app`, database, secret, atau layanan berbayar.

## Perubahan per butir

1. **`tests/p46-absen.spec.ts` (`dccee8ff`) — P104, WebKit 360**
   - **Akar sebab (dari log CI run 51806196402 percobaan 1, job `160160456445` / `WebKit (2/3)`):** kedua percobaan gagal di `selfie()` baris 161 (`expect(potret).toBeEnabled()`, timeout 5.000 ms). Diagnosis `P131-P46` kedua percobaan mencatat `events: []`, `readyState: 0`, `paused: true`, `currentTime: 5.018`, `tracks: ["live"]`.
   - **Penyebab:** di `tiruanHP()`, `kanvas.captureStream(8)` dipanggil sebelum lukisan pertama dan setiap bingkai melukis piksel yang identik. WebKit CI di beberapa sesi tidak memicu `onPlaying` tanpa bingkai awal dan perubahan piksel, sama seperti kasus sebelumnya di P78 (`tests/p51-freelance.spec.ts`) dan P123 (`tests/p123-segmen-terpilih.spec.ts`).
   - **Perbaikan:** mengikuti pola P78, isi kanvas terlebih dahulu sebelum memanggil `kanvas.captureStream()`, lalu ubah warna latar sedikit tiap bingkai (`#73665a` / `#7b6d60`) agar WebKit memicu `onPlaying`.

2. **`p91-rute-koreksi` dan `p11l` — tidak ada perubahan kode**
   - **`tests/p91-rute-koreksi.spec.ts`:** kegagalan pada log lokal `/tmp/ssn-pantau/p147-ci.log` (sebelum commit `f6f6ab42`) berasal dari `expect(menu).toHaveCount(0)` saat BUG-83 masih membuat tugas selesai muncul di tab Catat. Setelah `f6f6ab42`, tes menunggu `Tidak ada tugas pengantaran` lalu memastikan `menu` tidak ada. Pada run 51806196402 `WebKit (3/3)`, seluruh 4 kasus lulus pada percobaan 1 (owner 1.642 ms, manager 1.891 ms, logistik 1.764 ms).
   - **`tests/p11l-alur-satu-hari.spec.ts`:** commit `7792ea07` (P157) sudah memperketat selektor `Buat dokumen` di baris 306 ke `header`. Pada run 51806196402 `WebKit (1/3)`, ketiga kasus lulus pada percobaan 1 (Manager 38,29 dtk, Inventory 36,60 dtk, Owner 31,32 dtk).
   - Karena tidak ada akar sebab kegagalan aktif yang terbukti pada kedua berkas ini, kode tes tidak diubah secara spekulatif.

3. **`.github/workflows/ci.yml` (`20310c81`) — batas job WebKit**
   - Pengukuran 6 run `main` terakhir (25 Des 2026):

| Run | WebKit (1/3) | WebKit (2/3) | WebKit (3/3) |
| --- | ---: | ---: | ---: |
| 51806196402 | 19m 32s | 15m 07s (att 1 gagal) / 12m 37s (att 2) | 12m 55s |
| 51788222935 | 14m 16s | 15m 20s | 17m 07s |
| 51771046039 | 10m 31s | 14m 24s | 19m 11s |
| 51766906480 | 12m 59s | 14m 04s | 13m 16s |
| 51759115585 | 10m 24s | 12m 35s | 18m 34s |
| 51749962908 | 13m 52s | 12m 20s | 17m 57s |

   - Puncak **19m 32s** terhadap batas **24 menit** (sisa sekitar 4,5 menit). Pada `WebKit (1/3)` run 51806196402, langkah pasang browser/pustaka memakan **4m 56s**, load cache Supabase **1m 00s**, build **37s**, dan tes **11m 19s**.
   - Mengikuti pendekatan P154, `timeout-minutes` job `browser-webkit` dinaikkan dari **24 → 32 menit** sementara `--global-timeout` Playwright tetap **18 menit** (`1080000` ms). Pilihan ini tidak menambah shard atau overhead setup Supabase/build.

4. **`.github/workflows/ci.yml` (`4b03f6da`) — ganti otomatis cache image rusak**
   - Cache GitHub Actions bersifat immutable sehingga `actions/cache/save@v5` tidak dapat menimpa kunci yang sama.
   - Untuk `edge-runtime` dan `supabase-images`:
     - Kunci utama diberi akhiran `-${{ github.run_id }}-${{ github.run_attempt }}` dan ditambahkan `restore-keys` berawalan `edge-runtime-v1-<arch>-<versi>-` / `supabase-images-v1-<arch>-<kunci>-`.
     - Kondisi `edge-load` dan `supabase-load` diubah ke `cache-matched-key != ''`.
     - `edge-load` diberi `id: edge-load` dan menulis `gagal=true` ke `$GITHUB_OUTPUT` bila `docker load` gagal (sebelumnya hanya peringatan tanpa unduh ulang).
     - `edge-tar`, `supabase-tar`, dan `supabase-tarik` berjalan bila `cache-matched-key == '' || gagal == 'true'`.
     - `Simpan cache image Supabase Linux` diubah menjadi `if: runner.os == 'Linux' && steps.supabase-tar.outcome == 'success'` agar tetap menyimpan arsip sehat pengganti saat `docker load` gagal.
   - Catatan: kunci lama tanpa akhiran `-` tidak cocok dengan `restore-keys` berakhiran `-`, sehingga run pertama akan mengisi ulang satu kali lalu semua run berikutnya memakai cache berakhiran `-run_id-attempt` dan dapat menggantinya bila rusak.

## Sisa untuk PM

- Jalankan CI cabang `codex/p160` (dan pantau satu run berikutnya bila perlu memastikan pemulihan `restore-keys` cache Edge/Supabase dan kestabilan `p46-absen` di WebKit 360 CI).
- Bila di kemudian hari `p91-rute-koreksi` peran Owner WebKit atau `p11l` kembali gagal, sertakan run ID dan job ID gagalnya agar akar sebab bisa dibaca langsung dari trace/log.
