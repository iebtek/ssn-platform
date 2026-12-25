# DEV P155 · Perbaikan data contoh lokal `seed-p3a.sql`

## Penyebab

1. `supabase/seed-p3a.sql` membuat akun contoh berperan `inventory`. Sejak migrasi `20261203000900_akses_peran_purchasing.sql`, `public.ck_simpan_po` memanggil `ck.periksa_purchasing()` yang hanya mengizinkan peran `owner`, `manager`, atau `purchasing`.
2. Setelah peran diperbaiki, langkah berikutnya di `public.ck_simpan_faktur` gagal dengan pesan `Tambahkan minimal 1 foto nota supplier sebelum Simpan Final.` karena migrasi `20261204000100_ck_faktur_nota.sql` dan `20261206000400_ck_satuan_faktur.sql` mewajibkan minimal satu objek `storage.objects` pada bucket `ck-nota` milik pembuat saat Simpan Final.

## Perubahan

- `supabase/seed-p3a.sql`
  - Mengubah peran akun contoh dari `inventory` ke `purchasing` serta nama profil contoh menjadi `Purchasing Uji`.
  - Menambahkan satu baris metadata objek `storage.objects` pada bucket `ck-nota` dengan jalur `<pelaku>/p3a-contoh.png` dan mengirimkannya melalui `foto_nota` saat memanggil `public.ck_simpan_faktur`, mengikuti pola `pg_temp.foto()` di `supabase/tests/p14b_nota_cek_harga.test.sql`.
- Tidak ada perubahan pada `apps/`, `supabase/migrations/`, hak akses, fungsi database, maupun data Staging/Production.

## Pemakaian di CI dan Staging

- Pencarian di repo menunjukkan `supabase/seed-p3a.sql` hanya dipanggil oleh `scripts/lokal/jalur.mjs` pada perintah `seed` dan `reset-jalur`.
- `.github/workflows/ci.yml` hanya menjalankan `pnpm jalur start`, `test-db`, `build`, dan `test`. Seed ini tidak dipakai CI maupun Staging.

## Risiko dan catatan

- Baris `storage.objects` yang disisipkan seed berupa metadata tanpa file gambar fisik di storage lokal karena layanan `storage-api` tidak dinyalakan secara bawaan pada jalur lokal agent.
- Pada database lokal yang sudah pernah terisi akun contoh lama berperan `inventory` tanpa di-reset, jalankan `reset-jalur` atau perbarui peran baris undangan tersebut secara manual karena `insert ... on conflict do nothing` tidak menimpa baris lama.
