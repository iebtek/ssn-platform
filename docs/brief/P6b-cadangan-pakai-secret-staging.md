# Brief P6b — Cadangan Staging memakai secret database yang sudah terbukti

> Dari PM, 26 Nov 2026. Untuk Codex **C#3**, **chat baru**. Baca `AGENTS.md` dulu.
> Cabang: `codex/p6b` dari `main`. Worktree: `.worktrees/p6b`. Tidak ada agent lain yang sedang mengubah `scripts/cadangan/**` atau `.github/workflows/cadangan.yml`.

## Latar
Semua secret cadangan sudah terisi dan R2 sudah siap (bucket `ssn-cadangan-staging`, aturan hapus 30 hari). Run manual cadangan gagal dua kali karena isi `BACKUP_DATABASE_URL` yang ditempel ulang owner tidak cocok:
- run `45853620130`: "Kueri PostgreSQL gagal" (format lolos, kemungkinan kata sandi salah ketik),
- run `45854127230`: "Periksa koneksi Session pooler IPv4 port 5432" (format tidak lolos, kemungkinan ada spasi atau baris baru di ujung).

Secret `SUPABASE_STAGING_DB_URL` berisi alamat Session pooler `ssn-staging` yang sama dan terbukti bekerja setiap hari di workflow `Migrasi ssn-staging`. Owner memutuskan (1 B) selama tahap Staging cadangan memakai secret itu, sehingga owner tidak perlu menempel ulang kata sandi.

## Lingkup
1. `cadangan.yml`: alamat database untuk cadangan diambil dari `BACKUP_DATABASE_URL` bila terisi dan valid, selain itu dari `SUPABASE_STAGING_DB_URL`. Pilih cara yang jelas dan mudah dibalik saat Prod. Log hanya menyebut nama secret yang dipakai, tidak pernah nilainya.
2. `backup.py`: buang spasi dan baris baru di awal dan akhir alamat sebelum diperiksa. Pesan galat format menyebut bagian yang tidak cocok (skema, host pooler, port, path, user, kata sandi kosong) tanpa mencetak nilainya.
3. Supaya fallback tidak tertutup oleh secret lama yang salah: bila `BACKUP_DATABASE_URL` terisi tetapi formatnya tidak valid, pakai `SUPABASE_STAGING_DB_URL` dan beri `::warning::` yang menyarankan owner menghapus atau membetulkan `BACKUP_DATABASE_URL`. Bila formatnya valid tetapi koneksinya gagal, tetap gagal (jangan diam-diam pindah sumber).
4. Tes di `scripts/cadangan/test_flow.py` untuk: hanya secret Staging, `BACKUP_DATABASE_URL` valid, `BACKUP_DATABASE_URL` dengan spasi atau baris baru di ujung, dan `BACKUP_DATABASE_URL` yang formatnya rusak.
5. Perbarui `docs/modul/platform/DEV-cadangan.md`, `QA-cadangan.md`, dan `PULIH.md` bila perlu: sumber alamat selama Staging, dan langkah mengisi `BACKUP_DATABASE_URL` kelak untuk Prod.

## Kriteria selesai
- [ ] CI hijau di `codex/p6b`, termasuk uji cadangan dengan data contoh.
- [ ] `git diff --stat main...codex/p6b` hanya menyentuh `scripts/cadangan/**`, `.github/workflows/cadangan.yml`, dan dokumen platform di atas.
- [ ] Tidak ada nilai secret di log, tes, atau dokumen.
- [ ] Laporan singkat. Setelah PM menggabungkan, PM menjalankan cadangan dan uji pulih manual.

## Di luar lingkup
`ssn-prod`, mengubah jadwal, mengubah format arsip atau enkripsi.

## Tambahan 1 — Unggah ke R2 gagal tanpa keterangan (PM, 26 Nov)
P6b sudah digabung (`f0843a6`). `BACKUP_DATABASE_URL` dihapus atas keputusan owner. Run manual `45855657195`: log menulis `Sumber cadangan: SUPABASE_STAGING_DB_URL`, salin database dan enkripsi berjalan (±80 detik), lalu gagal di unggah pertama dengan "Transfer berkas R2 gagal". Penyebab tidak terlihat karena `run()` membuang stderr (`sp.DEVNULL`). `CADANGAN_AKTIF` dikembalikan ke `false`.

Lingkup (cabang baru `codex/p6b-1` dari `main`, worktree `.worktrees/p6b`):
1. Bila perintah `aws`, `pg_dump`, `psql`, atau `age` gagal, tampilkan keterangan galat yang aman: kode galat dan status HTTP dari AWS CLI (mis. `SignatureDoesNotMatch`, `InvalidAccessKeyId`, `AccessDenied`, `NoSuchBucket`), atau baris galat Postgres. Sebelum dicetak, samarkan semua nilai secret dari environment (endpoint, bucket, kunci, alamat database, kata sandi). Tes untuk penyamaran ini.
2. Cek dokumentasi Cloudflare R2 terbaru untuk AWS CLI v2 (versi di runner GitHub). Bila ada pengaturan yang dianjurkan, mis. `AWS_REQUEST_CHECKSUM_CALCULATION=when_required` dan `AWS_RESPONSE_CHECKSUM_VALIDATION=when_required`, pasang di `cadangan.yml` dan `uji-pulih.yml`, dengan sumber di DEV.
3. Catat versi AWS CLI di log run.
4. Perbarui `DEV-cadangan.md` dan `QA-cadangan.md`.

Kriteria selesai: CI hijau di `codex/p6b-1`, diff hanya `scripts/cadangan/**`, `.github/workflows/cadangan.yml`, `.github/workflows/uji-pulih.yml`, dan dokumen cadangan, tanpa nilai secret, laporan singkat. Setelah digabung, PM menjalankan ulang cadangan manual. Bila galatnya menunjuk kunci R2 yang salah, PM memandu owner membuat ulang kunci.
