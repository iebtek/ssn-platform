begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.uid(n text) returns uuid language sql immutable as $$
  select md5('p91-lampau-'||n)::uuid
$$;
create function pg_temp.hari() returns date language sql stable as $$
  select (transaction_timestamp() at time zone 'Asia/Jakarta')::date
$$;

insert into public.undangan(alamat,peran)
values ('qa-p91-rute-lampau'||chr(64)||'example.test','owner');
insert into auth.users(id,email,raw_app_meta_data)
values (pg_temp.uid('owner'),'qa-p91-rute-lampau'||chr(64)||'example.test','{"provider":"google"}');
update hrd.titik_logistik set lintang=0,bujur=0 where outlet_id in ('01','02','03','04');

-- Dua outlet mendapat batas khusus kemarin. Tanggal lama lain memakai bentuk tanpa jam.
insert into hrd.rute_pengecualian(tanggal,jenis,outlet,tiba)
values (pg_temp.hari()-1,'Tambah rute',array['02','01'],array['13:00','15:00']::time[]),
  (pg_temp.hari()-8,'Tambah rute',array['01','05'],array[]::time[]),
  (pg_temp.hari(),'Tambah rute',array['04'],array['23:59']::time[]),
  (pg_temp.hari()+1,'Tambah rute',array['04'],array['23:59']::time[])
on conflict(tanggal) do update set jenis=excluded.jenis,outlet=excluded.outlet,tiba=excluded.tiba;

insert into hrd.log_checkpoint(id,pelaku,tanggal,jenis,outlet_id,jam_server,waktu,batas,status_waktu,
  jadwal_dikecualikan,radius_meter,batas_per_outlet,jarak_meter)
values (pg_temp.uid('tersimpan'),pg_temp.uid('owner'),pg_temp.hari()-1,'Tiba','03',
  ((pg_temp.hari()-1)+time '10:45') at time zone 'Asia/Jakarta',
  ((pg_temp.hari()-1)+time '10:45') at time zone 'Asia/Jakarta','10:30','Telat',false,100,true,0);
insert into storage.objects(bucket_id,name)
select 'hrd-logistik',pg_temp.uid('owner')::text||'/'||pg_temp.uid(n)::text||'.jpg'
from unnest(array['tepat','telat','ganda','lewat']) n;

create function pg_temp.offline(n text, outlet text, waktu timestamptz, alasan text default '') returns jsonb
language sql as $$
  select hrd_catat_checkpoint(jsonb_build_object('id',pg_temp.uid(n),'jenis','Tiba','outlet_id',outlet,
    'jam_hp',waktu,'offline',true,'lintang',0,'bujur',0,'penyebab_telat',alasan))
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
select lives_ok($$select hrd_simpan_rute(jsonb_build_object('mode','rutin',
  'hari',extract(isodow from pg_temp.hari()-1),'outlet',array['01','02','03'],
  'tiba',array['09:00','16:00','17:00']))$$,'Hari ini boleh menyimpan Reguler yang bertumpuk dengan Khusus kemarin');
select throws_ok($$select hrd_simpan_rute(jsonb_build_object('mode','rutin',
  'hari',extract(isodow from pg_temp.hari()),'outlet',array['04'],'tiba',array['09:00']))$$,
  'P0001',format('Outlet sudah ada dalam jadwal khusus tanggal %s.',to_char(pg_temp.hari(),'DD/MM/YYYY')),
  'Simpan Reguler tetap memeriksa benturan outlet hari ini WIB');
select throws_ok($$select hrd_simpan_rute(jsonb_build_object('mode','rutin',
  'hari',extract(isodow from pg_temp.hari()+1),'outlet',array['01'],'tiba',array['23:59']))$$,
  'P0001',format('Jam sudah dipakai oleh jadwal khusus tanggal %s.',to_char(pg_temp.hari()+1,'DD/MM/YYYY')),
  'Simpan Reguler tetap memeriksa benturan jam mendatang');
reset role;

select is((select outlet from hrd.rute_logistik(pg_temp.hari()-1)),array['01','02','03'],
  'Outlet yang bertumpuk tetap unik dan urutan Reguler dipertahankan');
select is((select tiba from hrd.rute_logistik(pg_temp.hari()-1)),array['15:00','13:00','17:00']::time[],
  'Rute efektif kemarin mempertahankan jam Khusus per outlet');
select is((select tiba from hrd.rute_logistik(pg_temp.hari()-8)),array['09:00','16:00','17:00','17:00']::time[],
  'Khusus lama tanpa jam eksplisit mengikuti batas per outlet dan fallback terakhir');
select is((select tiba from hrd.rute_logistik(pg_temp.hari()+6)),array['09:00','16:00','17:00']::time[],
  'Reguler pada pekan berikutnya memakai jam baru tanpa membawa jam Khusus lampau');

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
select lives_ok($$select pg_temp.offline('tepat','01',((pg_temp.hari()-1)+time '14:00') at time zone 'Asia/Jakarta')$$,
  'Sinkron lintas hari menerima Tiba 14.00 tanpa alasan telat bila batas Khusus 15.00');
select throws_ok($$select pg_temp.offline('telat','02',((pg_temp.hari()-1)+time '14:00') at time zone 'Asia/Jakarta')$$,
  'P0001','Pilih penyebab keterlambatan.','Batas Khusus 13.00 tetap meminta sebab walau Reguler memberi 16.00');
select results_eq($$select c->>'batas',c->>'status_waktu',c->>'status'
  from pg_temp.offline('telat','02',((pg_temp.hari()-1)+time '14:00') at time zone 'Asia/Jakarta','Lalu lintas') c$$,
  $$values ('13:00:00'::text,'Telat'::text,'Perlu dicek'::text)$$,'Tiba telat offline tersimpan setelah memberi sebab');
select lives_ok($$do $uji$
begin
  if pg_temp.offline('tepat','01',((pg_temp.hari()-1)+time '14:00') at time zone 'Asia/Jakarta')->>'id'
    is distinct from pg_temp.uid('tepat')::text then
    raise exception 'ID berbeda';
  end if;
end $uji$
$$,'Kirim ulang ID yang sama mengembalikan catatan yang sama');
select throws_ok($$select pg_temp.offline('ganda','01',((pg_temp.hari()-1)+time '14:00') at time zone 'Asia/Jakarta')$$,
  'P0001','CheckPoint untuk lokasi ini sudah tercatat hari itu.','ID lain tidak menggandakan kunjungan');
select throws_ok($$select pg_temp.offline('lewat','04',statement_timestamp()-interval '72 hours 1 second')$$,
  'P0001','Catatan offline melewati batas 3 hari atau jam HP tidak sesuai.','Batas antrean 72 jam tetap berlaku');
reset role;

select results_eq($$select tanggal,batas,status_waktu,hrd.status_checkpoint(c),penyebab_telat
  from hrd.log_checkpoint c where id=pg_temp.uid('tepat')$$,
  $$select pg_temp.hari()-1,time '15:00','Tepat'::text,'Perlu dicek'::text,''::text$$,
  'Simpan tanggal WIB kemarin, batas 15.00, penilaian Tepat, dan penanda pemeriksaan offline');
select results_eq($$select batas,status_waktu,hrd.status_checkpoint(c)
  from hrd.log_checkpoint c where id=pg_temp.uid('tersimpan')$$,
  $$values (time '10:30','Telat'::text,'Telat'::text)$$,'Batas dan penilaian catatan yang sudah disimpan tetap utuh');
select * from finish();
rollback;
