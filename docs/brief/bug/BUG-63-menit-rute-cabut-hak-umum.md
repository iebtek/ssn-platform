# BUG-63 · Hak panggil fungsi hrd.menit_rute

Temuan peninjau kedua P91 · 15 Des 2026 · diperiksa di P96.

## Definisi fungsi

Migrasi `20261221009117_hrd_jam_rute_menit.sql` mendefinisikan `hrd.menit_rute(time[])` dengan `SECURITY INVOKER` bawaan. `public.hrd_simpan_rute(jsonb)` memakai `SECURITY DEFINER` dan memanggil fungsi bantu itu untuk membandingkan jam per menit.

## Hasil pemeriksaan P96

Di Supabase C#3 dengan migrasi hingga `20261221009200`, `pg_proc` dan `aclexplode` menunjukkan hak `EXECUTE` bawaan untuk `PUBLIC`. Peran `anon` dan `authenticated` sama-sama tidak punya `USAGE` pada skema `hrd`, dan API lokal hanya mengekspos `public` dan `graphql_public`. Fungsi bantu tidak terjangkau langsung oleh kedua peran umum. BUG-63 ditutup tanpa migrasi baru. Tes rute P91 lulus 22/22.

Konteks dan rincian ada di [P91](../P91-revisi-uji-alur4.md) dan [DEV-P96](../../modul/hrd/DEV-P96.md).
