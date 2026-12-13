begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(11);

create function pg_temp.akun(kode text) returns text language sql immutable as $$
  select 'uji-p89-'||kode||chr(64)||'example.test'
$$;
create function pg_temp.uid(kode text) returns uuid language sql immutable as $$
  select md5(pg_temp.akun(kode))::uuid
$$;
create function pg_temp.hari() returns date language sql stable as $$
  select (statement_timestamp() at time zone 'Asia/Jakarta')::date
$$;
with buat as (
  insert into public.undangan(alamat,peran)
  select pg_temp.akun(kode),kode::public.peran from unnest(array['owner','manager','hrd','crew','finance']) kode
  returning alamat
)
insert into auth.users(id,email,raw_app_meta_data)
select md5(alamat)::uuid,alamat,'{"provider":"google"}' from buat;

insert into hrd.outlet(id,nama) values ('P89-A','Outlet Uji P89');
insert into hrd.karyawan(id,nama_lengkap,outlet_id,jabatan,tampil_di_web,tanggal_keluar)
values ('P89-aktif','Crew Uji P89','P89-A','Staff',true,null),
  ('P89-keluar','Crew Keluar P89','P89-A','Staff',true,greatest(pg_temp.hari(),date '2026-11-01'));
insert into hrd.onboarding_langkah(karyawan_id,langkah,mulai)
values ('P89-aktif',4,statement_timestamp());
insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,foto,perlu_dicek)
values (gen_random_uuid(),'masuk','P89-aktif','P89-aktif','P89-A',pg_temp.hari(),
  (pg_temp.hari()+time '09:00') at time zone 'Asia/Jakarta',statement_timestamp(),false,'gps_gagal','p89/foto-uji.jpg',true),
  (gen_random_uuid(),'pulang','P89-aktif','P89-aktif','P89-A',pg_temp.hari(),
  (pg_temp.hari()+time '17:00') at time zone 'Asia/Jakarta',statement_timestamp(),false,'dalam_radius','p89/pulang-uji.jpg',false);

select ok(not has_function_privilege('anon','public.hrd_p86_beranda()','execute')
  and not has_function_privilege('authenticated','public.hrd_p89_beranda_dasar()','execute'),
  'Pembaca anonim dan pemanggilan langsung fungsi dasar ditolak');

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
select ok(hrd_p86_beranda()#>'{rincian,foto}' @> '[{"outlet_id":"P89-A","jumlah":1}]'::jsonb,
  'Kendala foto dikelompokkan menurut Outlet');
select ok(hrd_p86_beranda()#>'{rincian,gaji}' @> '[{"outlet_id":"P89-A","jumlah":1}]'::jsonb,
  'Temuan pemeriksaan gaji dikelompokkan menurut Outlet');
select ok(hrd_p86_beranda()#>'{rincian,onboarding}' @> '[{"outlet_id":"P89-A","langkah":4,"jumlah":1}]'::jsonb,
  'Tugas onboarding yang belum tuntas dikelompokkan menurut langkah dan Outlet');
select is((hrd_p86_beranda()#>>'{rincian,batas_banding}')::timestamptz,
  (date_trunc('month',pg_temp.hari()::timestamp)+interval '1 month 1 day 23 hours 59 minutes')
    at time zone 'Asia/Jakarta','Batas banding berasal dari aturan reguler');
select ok(hrd_p86_beranda()#>'{rincian,pengganti}' @> '[{"outlet_id":"P89-A","jumlah":1}]'::jsonb,
  'Posisi yang perlu pengganti dikelompokkan menurut Outlet');
select ok(hrd_p86_beranda()::text not like '%Crew Uji P89%','Nama karyawan tidak dikirim');

select set_config('request.jwt.claim.sub',pg_temp.uid('manager')::text,true);
select lives_ok($$select hrd_p86_beranda()$$,'Manager dapat membaca agregat');
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select lives_ok($$select hrd_p86_beranda()$$,'HRD dapat membaca agregat');
select set_config('request.jwt.claim.sub',pg_temp.uid('finance')::text,true);
select throws_ok($$select hrd_p86_beranda()$$,'42501','AKSES_DITOLAK','Finance ditolak');
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select throws_ok($$select hrd_p86_beranda()$$,'42501','AKSES_DITOLAK','Crew ditolak');
reset role;
select * from finish();
rollback;
