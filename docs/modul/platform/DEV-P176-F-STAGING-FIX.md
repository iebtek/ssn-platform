# DEV P176-F-STAGING-FIX · Perbaikan workflow migrasi Staging

## Perubahan

Workflow `Migrasi ssn-staging` kini menjalankan `supabase db push` dengan opsi resmi `--include-all`. Opsi ini membuat seluruh berkas migration lokal yang belum tercatat di remote ikut diterapkan ketika urutan cabang fitur masuk ke `main` berbeda dari catatan migration Staging.

Perubahan hanya menyentuh `.github/workflows/staging.yml` pada langkah `Terapkan migrasi ke ssn-staging`. Tidak ada perubahan aplikasi, migration, RPC, RLS, data, secret, atau Production.

## Pemeriksaan

- Identitas Git memakai alamat noreply GitHub.
- `git diff --check` bersih.
- Diff hanya berisi workflow dan catatan administrasi P176-F.
- Tidak menjalankan `--include-all` dari laptop dan tidak melakukan tindakan manual terhadap Staging atau Production.

## Verifikasi setelah push

Orchestrator menjalankan CI pada SHA cabang ini. Setelah perubahan digabung resmi ke `main`, PM memeriksa job `Migrasi ssn-staging` sampai sukses.

## Sisa untuk PM

Belum ada. Keberhasilan CI pada SHA dan job Migrasi Staging setelah penggabungan ke `main` berada pada pemeriksaan Orchestrator/PM sesuai brief.
