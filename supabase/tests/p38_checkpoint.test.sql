begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

insert into public.undangan(alamat,peran)
select 'qa-p38-checkpoint-'||r||chr(64)||'example.test',r::public.peran
from unnest(array['manager','logistik','inventory']) r;
insert into auth.users(id,email,raw_app_meta_data)
select md5('p38-cp-'||peran)::uuid,alamat,'{"provider":"google"}'
from public.undangan where alamat like 'qa-p38-checkpoint-%';

create function pg_temp.cp(n int, lokasi text, jam time, data jsonb default '{}') returns jsonb
language sql as $$
  select jsonb_build_object('id',md5('p38-cp-'||n)::uuid,'jenis',case when lokasi='00' then 'Berangkat' else 'Tiba' end,
    'outlet_id',lokasi,'jam_hp',(((statement_timestamp() at time zone 'Asia/Jakarta')::date - 1) + jam) at time zone 'Asia/Jakarta') || data
$$;
insert into hrd.rute_param
values (extract(isodow from ((statement_timestamp() at time zone 'Asia/Jakarta')::date-1)),
  array['01','02'],'09:00',array['09:30','12:30']::time[])
on conflict on constraint rute_param_pkey do update set outlet=excluded.outlet,berangkat=excluded.berangkat,tiba=excluded.tiba;

insert into storage.objects(bucket_id,name)
select 'hrd-logistik',md5('p38-cp-logistik')::uuid::text||'/'||md5('p38-cp-'||i)::uuid::text||'.jpg'
from unnest(array[1,2,3,4,5,6,8,9,10,11,12,13,14]) i;

insert into hrd.rute_param
values (extract(isodow from statement_timestamp() at time zone 'Asia/Jakarta'),
  array['01','02','03'],'24:00',array['00:00','24:00','24:00']::time[])
on conflict on constraint rute_param_pkey do update set outlet=excluded.outlet,berangkat=excluded.berangkat,tiba=excluded.tiba;

create function pg_temp.cp_online(n int, lokasi text, selisih interval) returns jsonb language sql as $$
  select pg_temp.cp(n,lokasi,'00:00',jsonb_build_object('jam_hp',statement_timestamp()-selisih,
    'offline',false,'lintang',0,'bujur',lokasi::numeric/100,'penyebab_telat','Antrean'))
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p38-cp-inventory')::uuid::text,true);
select throws_ok($$select hrd_checkpoint_hari('{}')$$,'42501','AKSES_DITOLAK','Inventory tidak membaca CheckPoint');
select throws_ok($$select hrd_catat_checkpoint(pg_temp.cp(1,'00','09:20'))$$,'42501','AKSES_DITOLAK','Inventory tidak mencatat CheckPoint');
select set_config('request.jwt.claim.sub',md5('p38-cp-logistik')::uuid::text,true);
select throws_ok($$select hrd_catat_checkpoint(pg_temp.cp(1,'00','09:20'))$$,
  'P0001','Isi alasan lokasi saat GPS bermasalah atau di luar radius.','GPS kosong wajib alasan');
select throws_ok($$select hrd_catat_checkpoint(pg_temp.cp(1,'00','09:20','{"lintang":0,"bujur":0}'))$$,
  'P0001','Pilih penyebab keterlambatan.','Telat perlu penyebab');
select is(hrd_catat_checkpoint(pg_temp.cp(1,'00','09:20','{"lintang":0,"bujur":0,"penyebab_telat":"Barang belum siap"}'))->>'status',
  'Perlu dicek','Berangkat offline dengan GPS sesuai tetap perlu dicek');
select is(hrd_catat_checkpoint(pg_temp.cp(1,'00','09:20','{"lintang":0,"bujur":0,"penyebab_telat":"Barang belum siap"}'))->>'id',
  md5('p38-cp-1')::uuid::text,'Pengiriman ulang memakai catatan yang sama');
select throws_ok($$select hrd_catat_checkpoint(pg_temp.cp(2,'00','09:20','{"lintang":0,"bujur":0,"penyebab_telat":"Barang belum siap"}'))$$,
  'P0001','CheckPoint untuk lokasi ini sudah tercatat hari itu.','UUID lain tidak menggandakan CheckPoint');
select is(hrd_catat_checkpoint(pg_temp.cp(3,'02','12:20','{"alasan_lokasi":"GPS mati","penyebab_telat":"Antrean"}'))->>'status',
  'Perlu dicek','Tiba dengan GPS bermasalah masuk pemeriksaan');
select is(hrd_catat_checkpoint(pg_temp.cp(4,'01','09:20','{"lintang":0,"bujur":0.01}'))->>'status',
  'Perlu dicek','Jam HP sebelum batas tidak membuat Tiba offline langsung Tepat');
select is(hrd_catat_checkpoint(pg_temp.cp(5,'04','13:00','{"lintang":0,"bujur":0.04}'))->>'status_waktu',
  'Di luar jadwal','Outlet luar rute diterima tanpa keterangan');
select throws_ok($$select hrd_catat_checkpoint(pg_temp.cp(6,'03','13:00','{"jam_hp":"2000-01-01T00:00:00Z"}'))$$,
  'P0001','Catatan offline melewati batas 3 hari atau jam HP tidak sesuai.','Antrean lebih dari 72 jam ditolak server');
select throws_ok($$select hrd_catat_checkpoint(pg_temp.cp(7,'03','13:00','{"alasan_lokasi":"GPS mati"}'))$$,
  'P0001','Foto CheckPoint belum diunggah.','Catatan tanpa foto ditolak server');
select is(hrd_catat_checkpoint(pg_temp.cp_online(8,'01','0 minutes'))->>'status',
  case when date_trunc('minute',statement_timestamp() at time zone 'Asia/Jakarta')::time='00:00' then 'Tepat' else 'Telat' end,
  'Online normal dinilai dengan batas jam server');
select is(hrd_catat_checkpoint(pg_temp.cp_online(9,'02','5 minutes'))->>'status',
  'Tepat','Online tepat pada ambang lima menit tidak memerlukan pemeriksaan');
select is(hrd_catat_checkpoint(pg_temp.cp_online(10,'03','6 minutes'))->>'status',
  'Perlu dicek','Online dengan jam HP mundur enam menit perlu dicek');
select ok((c->>'tanggal')::date=(statement_timestamp() at time zone 'Asia/Jakarta')::date and
  (c->>'jam_hp')::timestamptz>(c->>'jam_server')::timestamptz and c->>'status'='Perlu dicek',
  'Jam HP maju disimpan dan diperiksa tanpa mengambil slot CheckPoint besok')
from hrd_catat_checkpoint(pg_temp.cp_online(11,'00','-1 day')) c;
reset role;
update hrd.rute_param
set outlet=outlet||array['04','05'], tiba=array_fill(
  greatest(date_trunc('minute',statement_timestamp() at time zone 'Asia/Jakarta') - interval '1 minute',
    date_trunc('day',statement_timestamp() at time zone 'Asia/Jakarta'))::time,array[5])
where hari=extract(isodow from statement_timestamp() at time zone 'Asia/Jakarta');
set local role authenticated;
select throws_ok($$select hrd_catat_checkpoint(pg_temp.cp_online(13,'04','4 minutes')||'{"lintang":0.01}')$$,
  'P0001','Isi alasan lokasi saat GPS bermasalah atau di luar radius.','P42: kiriman online di luar radius ditolak bila alasan belum diisi');
select ok(c->>'offline'='false' and c->>'status'='Perlu dicek',
  'P42: setelah alasan dilengkapi, lokasi yang tetap di luar radius memerlukan pemeriksaan tanpa tanda Offline')
from hrd_catat_checkpoint(pg_temp.cp_online(13,'04','4 minutes')||'{"lintang":0.01,"alasan_lokasi":"Lokasi diperiksa."}') c;
select ok(c->>'offline'='false' and c->>'waktu'=c->>'jam_server' and
  c->>'status'=case when date_trunc('minute',(c->>'jam_server')::timestamptz at time zone 'Asia/Jakarta')::time='00:00'
    then 'Tepat' else 'Telat' end,
  'P42: jam penerimaan online menentukan Tepat/Telat, walau jam HP mundur empat menit')
from hrd_catat_checkpoint(pg_temp.cp_online(12,'05','4 minutes')) c;
reset role;
-- Kosongkan slot yang sudah diperiksa agar RPC membuat catatan dengan UUID baru.
delete from hrd.log_checkpoint where id=md5('p38-cp-10')::uuid;
set local role authenticated;
select ok(c->>'id'=md5('p38-cp-14')::uuid::text and c->>'offline'='false' and c->>'status'='Perlu dicek',
  'P42: catatan online baru dengan selisih enam menit perlu dicek tanpa tanda Offline')
from hrd_catat_checkpoint(pg_temp.cp_online(14,'03','6 minutes')) c;
select throws_ok($$select hrd_putuskan_checkpoint(jsonb_build_object('keputusan','Setujui','ids',array[md5('p38-cp-3')::uuid]))$$,
  '42501','AKSES_DITOLAK','Logistik tidak memutuskan sendiri');
select set_config('request.jwt.claim.sub',md5('p38-cp-manager')::uuid::text,true);
select is(hrd_checkpoint_hari('{}')->>'boleh_catat','false','Manager dapat melihat rute dengan akses baca saja');
select throws_ok($$select hrd_putuskan_checkpoint(jsonb_build_object('keputusan','Setujui','ids',array[md5('p38-cp-3')::uuid,gen_random_uuid()]))$$,
  'P0001','Pilihan berisi CheckPoint yang sudah berubah.','Keputusan massal dibatalkan bila ada pilihan tak sah');
select is(hrd_putuskan_checkpoint(jsonb_build_object('keputusan','Setujui','ids',array[md5('p38-cp-3')::uuid,md5('p38-cp-5')::uuid])),
  2,'Manager menyetujui dua kejadian');
select ok(public.hrd_boleh_baca_foto_logistik(md5('p38-cp-logistik')::uuid::text||'/'||md5('p38-cp-1')::uuid::text||'.jpg'),
  'Manager bisa meminta foto CheckPoint yang tercatat');
reset role;

select is((select urutan from hrd.log_checkpoint c where c.id=md5('p38-cp-3')::uuid),2,'Kedatangan offline menggeser urutan');
select is((select hrd.status_checkpoint(c) from hrd.log_checkpoint c where c.id=md5('p38-cp-3')::uuid),
  'Tepat','Persetujuan lokasi memakai batas urutan kedatangan yang sudah diperbarui');
select is((select hrd.status_checkpoint(c) from hrd.log_checkpoint c where c.id=md5('p38-cp-5')::uuid),
  'Tepat','Persetujuan pemberhentian luar jadwal dihitung tepat');
select ok((select jam_server>jam_hp from hrd.log_checkpoint c where c.id=md5('p38-cp-4')::uuid),
  'Jam server dan jam offline disimpan terpisah');
select is((select status_waktu from hrd.log_checkpoint where id=md5('p38-cp-4')::uuid),
  'Tepat','Perkiraan hasil jam HP masih tersedia untuk pemeriksa');
select ok((select offline and selisih_jam_detik>300 from hrd.log_checkpoint where id=md5('p38-cp-4')::uuid),
  'Laporan bisa membedakan sumber offline dan selisih jam');
insert into hrd.rute_pengecualian(tanggal,jenis)
select c.tanggal,'Tidak jalan' from hrd.log_checkpoint c where c.id=md5('p38-cp-4')::uuid;
select is((select hrd.status_checkpoint(c) from hrd.log_checkpoint c where c.id=md5('p38-cp-4')::uuid),
  'Tidak dihitung','Pengecualian baru juga berlaku untuk CheckPoint yang sudah tercatat');
select * from finish();
rollback;
