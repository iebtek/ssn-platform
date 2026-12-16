# DEV P113 · Audit bukti aturan bisnis G2

## Dasar dan batas audit

Audit ini membaca kode, migrasi, tes, brief, dan laporan QA yang sudah ada pada `origin/main` `1005361373b5eae42c40036f8a9151aa99cf3837`. Basis kode G1 yang disebut brief adalah `712cab1b6f702c69c1c91917e02dc02498fd3527`. Verifikasi diff menunjukkan selisih kedua SHA hanya `docs/brief/P113-g2-audit-aturan-bisnis.md`, sehingga audit kode memakai basis G1 dan snapshot main yang hanya menambahkan brief.

Brief menyebut CI G1 `49889844157`, migrasi `49889843971`, dan Workers Builds Staging hijau pada SHA G1. Status tersebut dicatat sebagai klaim sumber brief. Audit ini tidak mengakses Staging atau Production dan tidak mengubah aplikasi, tes, migrasi, data, aturan, dependensi, akses, atau konfigurasi.

Pedoman `docs/orchestrator/brief.md`, `review.md`, `agent.md`, dan Night Plan v4 yang disebut brief tidak tersedia di checkout. Aturan yang tersedia di `AGENTS.md`, `CLAUDE.md`, brief P113, serta sumber modul dipakai sebagai pedoman. Ini adalah batas sumber, bukan kesimpulan bahwa aturan yang dirujuk tidak ada di lingkungan lain.

## 1. Matriks cakupan aktual dan pemanggil

| Kelompok | Pemanggil aktual | Bukti yang dijalankan atau dibaca | Status audit |
| --- | --- | --- | --- |
| Domain Vitest | `packages/domain/package.json:8-10` melalui `pnpm test` → `turbo run test` → `@ssn/domain#test` | `vitest run` menemukan tes Domain sesuai pola Vitest. QA P111 mencatat 435 lulus dan 2 dilewati pada basis sebelumnya. | Terpetakan. Hitungan final pada sesi ini tidak dapat dijalankan lewat `pnpm` karena executable pnpm tidak ada di PATH. |
| Domain Node coverage | `packages/domain/package.json:8-10`, `packages/domain/test/coverage.mjs:1-34` | Aggregator mengimpor fixture P9a3, produksi Acuan/Log, Penjualan, HRD P53/P54, sinkron dokumen, lalu mengimpor semua `src/**/*.ts` produksi agar sumber yang belum dipanggil tetap masuk coverage. | Terpetakan. Ini suite coverage terpisah dari Vitest dan dapat mengulang kontrak yang sama. |
| Node root eksplisit | `package.json:10` | Akar memanggil 12 path secara eksplisit. P108 mencatat 41 kasus awal, P110 menambah 8 kasus sehingga target jalur Node menjadi 49 kasus. | Terpetakan. Pemanggilan eksplisit tidak berarti semua berkas `.mjs` otomatis ditemukan. |
| Tes `.mjs` Domain | `packages/domain/package.json:8` untuk Vitest, serta `coverage.mjs` hanya untuk import yang ditulis eksplisit | Berkas `.mjs` test Domain mencakup impor, Penjualan, Acuan, Log, fixture dan jadwal. `coverage.mjs:6-21` hanya mendaftarkan subset agregator dan `coverage.mjs:27-28` memuat sumber produksi `.ts`. | Celah penemuan dipisahkan dari fitur. Berkas `.mjs` tetap perlu dipanggil oleh discovery Vitest atau import aggregator agar buktinya ada. |
| Tes `.mjs` di luar Domain | `package.json:10` hanya untuk daftar yang tertulis | Daftar root mencakup `workspaces.test.mjs`, dua skrip HRD, dua skrip lokal, `baca-claude.test.mjs`, tiga tes alur Node, dan satu aturan fixture. Berkas `.mjs` lain di `tests/`, `scripts/`, dan Edge tidak menjadi anggota root hanya karena ekstensi. | Terpetakan. P108/P110 memperluas daftar eksplisit secara sengaja. |
| SQL Supabase | Job `check` menjalankan `pnpm jalur test-db` saat `steps.scope.outputs.db=true` pada `.github/workflows/ci.yml:166-177`. P55 memakai langkah khusus `:209-217`. | QA P9l mencatat 609 tes SQL dari 17 berkas pada reset lokal. QA P55 mencatat 48 tes SQL P55 dan 13 pemeriksaan upgrade. | Terpetakan melalui laporan QA. Tidak dijalankan ulang karena audit ini tidak menyalakan layanan lokal. |
| Playwright | `.github/workflows/ci.yml:233-242` memanggil `scripts/ci/playwright.mjs` saat scope web aktif | P7t dan P11d memakai database lokal. P11d brief meminta Chromium 360/1280. P109 memetakan pemilih CI terhadap Wallet, gaji, dan CheckPoint. | Terpetakan. Tidak dijalankan karena tidak ada perubahan UI dan audit dilarang memakai Staging/layanan nyata. |
| Tes Node khusus CI | `.github/workflows/ci.yml:184-189`, `:194-220` | P112 menambah pemeriksaan tipe dan tes Node. P111 memanggil `tests/p55-kunci-bersamaan.mjs` dan `tests/p55-upgrade.mjs` sekali setelah P54. | Terpetakan. P55 punya pemanggil CI eksplisit, terpisah dari root `pnpm test`. |
| Input Turbo lintas paket | `turbo.json:18-25` | Selain input default Domain, tiga pembaca impor web dan empat sumber sinkron dokumen dicatat sebagai input `@ssn/domain#test`. | Terpetakan. Perubahan sumber lintas paket dapat memicu ulang tes Domain walau tidak berada di paket Domain. |

### Selisih dan interpretasi

- Angka 435/2, 388/2, dan 49 berasal dari QA P108–P112 pada revisi G1/P112. Angka itu tidak boleh dibaca sebagai hasil baru dari sesi audit ini.
- `vitest run`, Node root, coverage Node, SQL, dan Playwright memiliki pemanggil berbeda. Lulus satu pemanggil tidak membuktikan pemanggil lain ikut berjalan.
- `tests/p55-kunci-bersamaan.mjs` dan `tests/p55-upgrade.mjs` dipanggil khusus CI, bukan daftar Node root pada `package.json:10`. `tests/p7t-telat-input.spec.ts` dan `tests/p11d-produksi-db.spec.ts` dipanggil oleh Playwright ketika pemilih scope memilihnya, bukan oleh `pnpm test` unit.
- P9l QA menyebut Telat Input Log dan cut-off, P11b brief menyebut Penjualan dan Telat Input, serta P11d brief meminta alur UI. Ketiganya adalah lapisan bukti berbeda yang harus dibaca bersama.
