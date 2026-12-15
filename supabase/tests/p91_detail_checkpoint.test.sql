begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();
create function pg_temp.uid(n text) returns uuid language sql immutable as $$ select md5('p91-detail-'||n)::uuid $$;
create function pg_temp.alamat(n text) returns text language sql immutable as $$ select 'p91-detail-'||n||chr(64)||'example.test' $$;
create function pg_temp.sebagai(n text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',pg_temp.uid(n)::text,true)
$$;
create function pg_temp.foto() returns text language sql as $$
  select pg_temp.uid('logistik')::text||'/'||pg_temp.uid('foto')::text||'.jpg'
$$;
insert into public.undangan(alamat,peran)
select pg_temp.alamat(n),p::public.peran from (values
  ('logistik','logistik'),('lain','logistik'),('owner','owner'),('manager','manager'),('inventory','inventory')) r(n,p);
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid(n),pg_temp.alamat(n),'{"provider":"google"}' from unnest(array['logistik','lain','owner','manager','inventory']) n;
insert into storage.objects(bucket_id,name) values('hrd-logistik',pg_temp.foto());
insert into hrd.log_checkpoint(id,pelaku,tanggal,jenis,outlet_id,jam_server,waktu,offline,batas,status_waktu,jadwal_dikecualikan,
  foto,alasan_lokasi,penyebab_telat,keterangan,radius_meter)
values(pg_temp.uid('tiba'),pg_temp.uid('logistik'),'2026-10-20','Tiba','01',now(),now(),false,'09:30','Tepat',false,
  pg_temp.foto(),'Alasan sintetis','','Keterangan sintetis',100),
  (pg_temp.uid('berangkat'),pg_temp.uid('logistik'),'2026-10-20','Berangkat','00',now(),now(),false,'09:00','Tepat',false,
  null,'','','',100);
create function pg_temp.detail(n text) returns jsonb language plpgsql as $$
declare hasil jsonb;
begin
  execute 'select public.hrd_detail_checkpoint(jsonb_build_object(''id'',$1))' into hasil using pg_temp.uid(n);
  return hasil;
exception when undefined_function then
  return null;
end $$;
select has_function('public','hrd_detail_checkpoint',array['jsonb'],'RPC rincian tujuan tersedia');
set local role authenticated;
select pg_temp.sebagai('owner');
select is(pg_temp.detail('tiba')->>'foto',pg_temp.foto(),'Owner melihat bukti yang boleh diakses');
select is(pg_temp.detail('tiba')->>'keterangan','Keterangan sintetis','Owner mendapat rincian bukti');
select throws_ok($$select pg_temp.detail('berangkat')$$,'P0001','Catatan tiba tidak ditemukan.','Riwayat Berangkat tetap tersembunyi');
select pg_temp.sebagai('manager');
select is(pg_temp.detail('tiba')->>'foto',pg_temp.foto(),'Manager melihat bukti seperti di laporan');
select pg_temp.sebagai('logistik');
select is(pg_temp.detail('tiba')->>'foto',pg_temp.foto(),'Logistik bisa melihat foto kiriman sendiri');
select pg_temp.sebagai('lain');
select is(pg_temp.detail('tiba')->>'batas','09:30:00','Logistik lain tetap dapat membaca batas tiba');
select ok(not (pg_temp.detail('tiba') ?| array['foto','alasan_lokasi','keterangan','lintang','bujur']),
  'Logistik lain hanya menerima ringkasan');
select ok(not hrd_boleh_baca_foto_logistik(pg_temp.foto()),'RLS menahan foto kiriman Logistik lain');
select pg_temp.sebagai('inventory');
select throws_ok($$select pg_temp.detail('tiba')$$,'42501','AKSES_DITOLAK','Inventory tidak bisa meminta rincian Checkpoint');
select * from finish();
rollback;
