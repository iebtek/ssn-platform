# QA P176-F-STAGING-FIX · Perbaikan workflow migrasi Staging

| Kriteria brief | Hasil | Bukti |
| --- | --- | --- |
| Workflow memakai `--include-all` | Lulus pemeriksaan berkas | `.github/workflows/staging.yml` memakai `pnpm exec supabase db push --db-url "$STAGING_DB_URL" --include-all --yes`. |
| `git diff --check` bersih dan perubahan terbatas | Lulus | Pemeriksaan lokal pada SHA cabang bersih. Perubahan teknis hanya pada workflow, dengan DEV/QA sebagai catatan administrasi. |
| CI branch hijau pada SHA tepat | Belum terbukti | CI tidak dipicu oleh agent sesuai aturan brief. Orchestrator perlu menjalankan CI setelah push. |
| Job `Migrasi ssn-staging` sukses di `main` setelah penggabungan | Belum terbukti | Menunggu penggabungan resmi ke `main` dan pemeriksaan PM. |
| Tidak ada tindakan manual terhadap Staging atau Production | Lulus | Tidak ada perintah koneksi database, migrasi manual, deploy Production, atau perubahan data yang dijalankan. |

## Tidak bisa diuji di sesi ini

- CI GitHub Actions pada SHA cabang, karena brief menetapkan Orchestrator yang memicunya setelah push.
- Job `Migrasi ssn-staging` setelah gabung ke `main`, karena cabang belum digabung.
