begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(3);

select results_eq(
  $$select outlet_id, lintang, bujur, radius_meter from hrd.titik_logistik order by outlet_id$$,
  $$values
    ('00', -7.6953613::double precision, 111.9249156::double precision, 100),
    ('01', -7.6494831::double precision, 111.898932::double precision, 100),
    ('02', -7.6174056::double precision, 112.0205937::double precision, 100),
    ('03', -7.8322731::double precision, 112.0164797::double precision, 100),
    ('04', -7.760074::double precision, 112.192771::double precision, 100),
    ('05', -7.5441829::double precision, 111.662255::double precision, 100)$$,
  'Enam titik operasional memakai koordinat acuan dan radius 100 meter');

insert into public.undangan(alamat,peran) values ('qa-p43-logistik'||chr(64)||'example.test','logistik');
insert into auth.users(id,email,raw_app_meta_data)
select md5('p43-logistik')::uuid,alamat,'{"provider":"google"}'
from public.undangan where alamat='qa-p43-logistik'||chr(64)||'example.test';
insert into storage.objects(bucket_id,name)
values ('hrd-logistik',md5('p43-logistik')::uuid::text||'/'||md5('p43-loceret')::uuid::text||'.jpg');

insert into hrd.rute_param(hari,outlet,berangkat,tiba)
values (extract(isodow from statement_timestamp() at time zone 'Asia/Jakarta'),
  array['01'],'00:00',array['24:00']::time[])
on conflict (hari) do update set outlet=excluded.outlet,berangkat=excluded.berangkat,tiba=excluded.tiba;

create function pg_temp.checkpoint_loceret(lintang double precision) returns jsonb language sql as $$
  select public.hrd_catat_checkpoint(jsonb_build_object('id',md5('p43-loceret')::uuid,
    'jenis','Tiba','outlet_id','01','offline',false,'jam_hp',statement_timestamp(),
    'lintang',lintang,'bujur',111.898932))
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p43-logistik')::uuid::text,true);
-- Pergeseran lintang 0,0044966° setara dengan sekitar 500 meter.
select throws_ok($$select pg_temp.checkpoint_loceret(-7.6494831 + 0.0044966)$$,
  'P0001','Isi alasan lokasi saat GPS bermasalah atau di luar radius.',
  'GPS sekitar 500 meter dari pin Loceret berada di luar radius');
select ok(c->>'status'='Tepat' and (c->>'jarak_meter')::double precision<1
  and (c->>'radius_meter')::integer=100 and c->>'alasan_lokasi'='',
  'GPS di pin Loceret tercatat Tepat tanpa pemeriksaan lokasi')
from pg_temp.checkpoint_loceret(-7.6494831) c;
reset role;

select * from finish();
rollback;
