# DEV P157 · Cache dan fallback registry untuk semua image Supabase CI serta tes rapuh

Sesudah P154, CI `main` masih bisa gagal karena `toomanyrequests` dari image Supabase selain `edge-runtime` (run 51759115585 percobaan 1). Perubahan ini teknis murni tanpa menyentuh `apps/`, `supabase/`, biaya, akun, atau rahasia baru.

## Pemetaan image Supabase CLI 3.4.0 di CI

Berdasarkan `scripts/lokal/jalur.mjs`, `supabase/config.jsonc` (`major_version: 17`, `pooler.enabled: false`), dan `supabase services --output-format json`, CI menjalankan `pnpm jalur start` dengan `-x studio,edge-runtime,imgproxy,realtime,logflare,vector,mailpit`.

| Image | Dipakai oleh CI | Penanganan |
| --- | --- | --- |
| `supabase/postgres:17.12.0.002` | `pnpm jalur start` | Cache + fallback registry + retry (P157) |
| `supabase/gotrue:v2.198.0` | `pnpm jalur start` | Cache + fallback registry + retry (P157) |
| `postgrest/postgrest:v16.6` | `pnpm jalur start` | Cache + fallback registry + retry (P157) |
| `supabase/storage-api:v1.98.8` | `pnpm jalur start` (`ci`/`ci2`) | Cache + fallback registry + retry (P157) |
| `supabase/postgres-meta:v1.0.0` | `pnpm jalur start` (`ci`/`ci2`) | Cache + fallback registry + retry (P157) |
| `library/kong:2.8.1` | `pnpm jalur start` (tidak ada di `supabase services`) | Cache + fallback registry + retry (P157) |
| `supabase/pg_prove:3.36` | `pnpm jalur test-db` (job `check`, tidak ada di `supabase services`) | Cache + fallback registry + retry (P157) |
| `supabase/edge-runtime:v1.79.5` | `pnpm jalur test` dan `tests/p88-penjadwal-slip.mjs` | Cache + retry (P154, tetap) |
| `studio`, `imgproxy`, `realtime`, `logflare`, `vector`, `mailpit` | Dikecualikan (`-x`) | Tidak ditarik di CI |
| `supavisor` | `pooler.enabled: false` | Tidak ditarik di CI |

## Perubahan

1. **Butir 1 — Cache dan fallback registry image Supabase (`20ca7ab9`)**
   - `scripts/lokal/image-supabase.mjs`:
     - Membaca versi `postgres`, `gotrue`, `postgrest`, `storage-api`, dan `postgres-meta` langsung dari `supabase services --output-format json`, lalu menambahkan `library/kong:2.8.1` dan `supabase/pg_prove:3.36` (dipatok dari Supabase CLI 3.4.0).
     - Memeriksa `docker image inspect` lokal lebih dulu; jika sudah ada, tidak menyentuh registry.
     - Saat perlu menarik, mendahulukan `ghcr.io/supabase/<nama>:<tag>`, lalu `public.ecr.aws/supabase/<nama>:<tag>`, lalu nama asli (`library/kong:2.8.1`, `postgrest/postgrest:v16.6`, dll.), dengan jeda coba ulang bertahap `JEDA_COBA_ULANG_MS` (`[5, 15, 30]` detik) yang dipakai ulang dari `scripts/lokal/image-edge.mjs`.
     - Menyediakan `kunciCacheSupabase` berbasis SHA-256 daftar `repo:tag` agar cache otomatis berubah bila versi image berganti.
   - `scripts/lokal/image-supabase.test.mjs` dan `package.json`:
     - Menambahkan 7 tes unit (resolusi versi, layanan hilang, urutan kandidat registry, skip pull bila ada lokal, fallback + backoff, lempar error setelah habis percobaan, kestabilan kunci cache) dan mendaftarkannya ke skrip `pnpm test`.
   - `.github/workflows/ci.yml`:
     - Meniru pola P154 (`edge-runtime`) khusus runner Linux (`runner.os == 'Linux'`) dengan kunci `supabase-images-v1-<arch>-<kunci>` dan arsip `docker-supabase-images.tar` di `RUNNER_TEMP`.
     - Job `check`, `browser-chromium`, dan `browser-webkit` memulihkan cache dan menjalankan `docker load` sebelum `&supabase` (dengan peringatan bila gagal muat), dan menarik lewat `siapkanImageSupabase` bila cache kosong.
     - Hanya job `check` yang menyimpan cache (`actions/cache/save@v5`) dan menghapus berkas tar sementara di langkah `if: always()`.
     - Tidak mengubah `SUPABASE_INTERNAL_IMAGE_REGISTRY`, sehingga fallback bawaan Supabase CLI tetap utuh saat `supabase start`.
     - Tidak menambah `continue-on-error` baru dan tidak mengurangi jumlah tes.
     - Catatan ukuran: arsip terkompresi oleh `actions/cache@v5` (zstd) diperkirakan ±1 GB untuk seluruh 7 image, masih jauh di bawah batas 10 GB repositori.

2. **Butir 2 — Selektor `Buat dokumen` pada daftar kosong (`7792ea07`)**
   - `tests/p11l-alur-satu-hari.spec.ts` baris 305 (halaman `penjualan-ke-outlet/`): diubah ke `page.getByRole("main").locator("header").getByRole("button", { name: "Buat dokumen", exact: true }).click()`, mengikuti pola `tests/p149-ck.spec.ts` (`b4c1d1af`) dan `tests/bug-81-dropdown-dalam-popup.spec.ts`.
   - Audit spec yang diminta brief:
     - `tests/p11l-alur-satu-hari.spec.ts` baris 93 (`purchase-order/`): hanya satu tombol di kepala halaman.
     - `tests/p3a-fondasi.spec.ts` baris 10 (`contoh-komponen/` → `_bersama/dokumen.tsx:58`): hanya satu tombol di kepala halaman.
     - `tests/p9j-kecepatan.spec.ts` baris 17, 42, 71 (`faktur-pembelian/`, `purchase-order/`, `stok-opname/`): masing-masing hanya satu tombol di kepala halaman.
     - `tests/p14t-bilah-aksi.spec.ts` baris 46, 94 (`purchase-order/`, `faktur-pembelian/`, `contoh-komponen/`): masing-masing hanya satu tombol di kepala halaman.
     - `tests/p14c-1-pembayaran.spec.ts` baris 206 dan 208: memeriksa `toHaveCount(0)` untuk peran `finance`; sengaja dibiarkan luas agar tetap menolak kemunculan tombol di seluruh halaman.

## Sisa untuk PM

- Jalankan CI cabang `codex/p157` **dua kali** di GitHub Actions untuk membuktikan run pertama mengisi cache `supabase-images-v1-X64-f6599a3fe5ce71f8` dan run kedua memulihkannya tanpa menarik ulang dari registry.
- Pantau ukuran total cache repositori di GitHub Actions setelah run pertama agar tetap di bawah 10 GB.
- `.github/workflows/cadangan.yml` tidak diubah pada P157 karena memakai `supabase start` terpisah dengan CLI di `$TMPDIR/cli` (hanya `postgres`, `gotrue`, `postgrest`, `kong`).

## Revisi peninjau kedua

- `scripts/lokal/image-supabase.mjs`: `docker pull` kini memakai `stdio: ["ignore", 2, 2]` (stdout diarahkan ke stderr) agar tangkapan `$(...)` di langkah arsip `ci.yml` hanya berisi daftar ref image untuk `docker save`, dan timeout per pull diturunkan dari 300 detik menjadi 90 detik.
- `scripts/lokal/image-supabase.test.mjs`: ditambah tes yang menjalankan proses anak tiruan pencetak `progres-pull` ke stdout untuk memastikan tidak bocor ke stdout pemanggil, serta membersihkan warning lint `args`.
- `.github/workflows/ci.yml`:
  - `supabase-load` diberi `id: supabase-load` dan menulis `gagal=true` ke `$GITHUB_OUTPUT` bila `docker load` gagal, sehingga `supabase-tar` (`check`) dan `supabase-tarik` (`browser-chromium`/`browser-webkit`) tetap mengunduh ulang.
  - `Simpan cache image Supabase Linux` tetap hanya jalan bila `cache-hit != 'true'` dan `supabase-tar.outcome == 'success'`.
  - `supabase-tar` diberi `timeout-minutes: 8` dan `continue-on-error: true`; `supabase-tarik` diberi `timeout-minutes: 4` dan `continue-on-error: true` agar WebKit (batas 24 menit) tidak habis waktu dan kegagalan unduh cache tidak menggagalkan job (Supabase CLI tetap bisa menarik sendiri saat `pnpm jalur start`).
