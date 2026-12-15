begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.uid(n text) returns uuid language sql immutable as $$ select md5('p97-'||n)::uuid $$;
create function pg_temp.alamat(n text) returns text language sql immutable as $$
  select 'p97-'||n||chr(64)||'example.test'
$$;
create function pg_temp.sebagai(n text) returns text language sql as $$
  select set_config('request.jwt.claim.sub',pg_temp.uid(n)::text,true)
$$;

create function pg_temp.nilai(query text) returns text language plpgsql as $$
declare hasil text;
begin
  execute query into hasil;
  return hasil;
exception when insufficient_privilege then return 'AKSES_DITOLAK';
end $$;

insert into public.undangan(alamat,peran)
select pg_temp.alamat(n),p::public.peran from (values
  ('owner','owner'),('manager','manager'),('hrd','hrd'),('bebas','owner'),('finance','finance'),('crew','crew'),('ho','owner')) a(n,p);
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid(n),pg_temp.alamat(n),'{"provider":"google"}'
from unnest(array['owner','manager','hrd','bebas','finance','crew','ho']) n;
insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
select 'P97-'||n,pg_temp.uid(n),case when n='ho' then 'HO' else '03' end,'Peran Uji','Staff',true
from unnest(array['owner','manager','hrd','finance','crew','ho']) n;
insert into hrd.pengajuan(nomor,jenis,rincian,pengaju,outlet_id,tanggal,kelompok,sebab,alasan)
select nomor,'izin','tidak_masuk',pengaju,'03',current_date,gen_random_uuid(),'pribadi','Uji izin'
from (values ('IZ-UJI-P97','P97-owner'),('IZ-UJI-P97-HRD','P97-hrd')) x(nomor,pengaju);

set local role authenticated;
select pg_temp.sebagai('owner');
select is(pg_temp.nilai($$select (hrd_absen_hari()->>'id')::text$$),'P97-owner','Owner membaca absen sendiri');
select is(pg_temp.nilai($$select (hrd_absen_hari()->'teman')::text$$),'[]','Akses baru tanpa daftar wakil');
select lives_ok($$select hrd_riwayat_absen()$$,'Owner membuka riwayat sendiri');
select is(pg_temp.nilai($$select (hrd_jadwal_crew()->>'outlet_id')::text$$),'03','Owner membuka jadwal terkait akunnya');
select throws_ok($$select hrd_catat_absen('{"jenis":"masuk","subjek_id":"P97-crew"}')$$,
  '42501','AKSES_DITOLAK','Owner tidak mengabsenkan orang lain');
select throws_ok($$select hrd_m2_putuskan(jsonb_build_object('putusan','Disetujui','id',
  (select a->>'id' from jsonb_array_elements(hrd_m2_daftar('{"lingkup":"sendiri"}')) a where a->>'nomor'='IZ-UJI-P97')))$$,
  'P0001','Pengajuan sendiri tidak bisa disetujui.','Persetujuan diri sendiri ditolak');
select pg_temp.sebagai('manager');
select is(pg_temp.nilai($$select (hrd_absen_hari()->>'id')::text$$),'P97-manager','Manager membaca absen sendiri');
select is(pg_temp.nilai($$select (hrd_m2_konteks('{}')->>'id')::text$$),'P97-manager','Konteks pengajuan Manager miliknya sendiri');
select is(jsonb_array_length(hrd_m2_daftar('{"lingkup":"sendiri"}')),0,'Pengajuan Owner tidak muncul di daftar pribadi Manager');
select lives_ok($$select hrd_m2_ajukan(jsonb_build_object('jenis','izin','rincian','tidak_masuk','sebab','pribadi',
  'tanggal',(statement_timestamp() at time zone 'Asia/Jakarta')::date,'alasan','Izin fiktif'))$$,'Manager dapat membuat izin');
select throws_ok($$select hrd_m2_putuskan(jsonb_build_object('putusan','Disetujui','id',
  hrd_m2_daftar('{"lingkup":"sendiri"}')->0->>'id'))$$,
  'P0001','Pengajuan sendiri tidak bisa disetujui.','Manager tidak menyetujui pengajuan sendiri');
select throws_ok($$select hrd_m2_putuskan(jsonb_build_object('putusan','Ditolak','catatan','Catatan uji','id',
  hrd_m2_daftar('{"lingkup":"sendiri"}')->0->>'id'))$$,
  'P0001','Pengajuan sendiri tidak bisa ditolak.','Manager tidak menolak pengajuan sendiri');
select throws_ok($$select hrd_m2_ajukan(jsonb_build_object('jenis','kompensasi','absen','P97-crew',
  'tanggal',(statement_timestamp() at time zone 'Asia/Jakarta')::date,'alasan','Kompensasi fiktif'))$$,
  '42501','AKSES_DITOLAK','Manager tidak dapat membuat Kompensasi');
select ok(hrd_m2_boleh_foto('ajuan/'||pg_temp.uid('manager')||'/foto.jpg',true),'Manager boleh mengunggah bukti sendiri');
select ok(not hrd_m2_boleh_foto('ajuan/'||pg_temp.uid('crew')||'/foto.jpg',true),'Bukti milik akun lain ditolak');
select pg_temp.sebagai('hrd');
select is(pg_temp.nilai($$select (hrd_absen_hari()->>'id')::text$$),'P97-hrd','HRD membaca absen sendiri');
select throws_ok($$select hrd_m2_putuskan(jsonb_build_object('putusan','Disetujui','id',
  (select a->>'id' from jsonb_array_elements(hrd_m2_daftar('{"lingkup":"sendiri"}')) a where a->>'nomor'='IZ-UJI-P97-HRD')))$$,
  'P0001','Pengajuan sendiri tidak bisa disetujui.','HRD tidak menyetujui pengajuan sendiri');
select lives_ok($$select hrd_m2_putuskan(jsonb_build_object('putusan','Disetujui','id',
  (select a->>'id' from jsonb_array_elements(hrd_m2_daftar('{}')) a where a->>'nomor'='IZ-UJI-P97')))$$,
  'HRD tetap dapat menyetujui pengajuan Owner');
select pg_temp.sebagai('bebas');
select throws_ok($$select hrd_absen_hari()$$,'42501','AKSES_DITOLAK','Owner tanpa karyawan tidak membaca data absen');
select throws_ok($$select hrd_m2_daftar('{"lingkup":"sendiri"}')$$,'42501','AKSES_DITOLAK','Daftar pribadi membutuhkan karyawan');
select pg_temp.sebagai('finance');
select throws_ok($$select hrd_absen_hari()$$,'42501','AKSES_DITOLAK','Finance tertaut tetap tidak mendapat Absen');
select pg_temp.sebagai('crew');
select is(pg_temp.nilai($$select (hrd_absen_hari()->>'id')::text$$),'P97-crew','Akses Crew tetap berfungsi');
select pg_temp.sebagai('ho');
select ok(hrd_team_outlet(),'Owner Kantor Pusat tertaut ke karyawan');
reset role;
select throws_ok($$select hrd.p97_pelaku_absen()$$,'42501','AKSES_DITOLAK',
  'p97_pelaku_absen menolak akun tertaut di Kantor Pusat');
select * from finish();
rollback;
