begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

select has_table('hrd', 'outlet', 'Tabel hrd.outlet tersedia');
select has_table('hrd', 'karyawan', 'Tabel hrd.karyawan tersedia');
select has_table('hrd', 'karyawan_rahasia', 'Tabel hrd.karyawan_rahasia tersedia');
select has_table('hrd', 'karyawan_riwayat', 'Tabel hrd.karyawan_riwayat tersedia');
select has_table('hrd', 'pengajuan_data', 'Tabel hrd.pengajuan_data tersedia');
select is((select count(*)::int from hrd.outlet), 7, 'Lokasi kerja awal lengkap');
select ok(not has_schema_privilege('authenticated', 'hrd', 'USAGE'), 'Tidak ada akses skema langsung');
select ok(not has_table_privilege('authenticated','hrd.karyawan_rahasia','SELECT'), 'Tidak ada baca rahasia langsung');
select is((select count(*)::int from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='hrd' and c.relname in ('outlet','karyawan','karyawan_rahasia','karyawan_riwayat','pengajuan_data') and c.relrowsecurity), 5, 'Semua tabel inti memakai RLS');
select is((select public from storage.buckets where id='hrd-foto'), false, 'Bucket foto privat');
select is('crew'::public.peran::text, 'crew', 'Peran crew tersedia');
select * from finish();
rollback;
