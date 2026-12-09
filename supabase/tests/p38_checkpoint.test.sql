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
from generate_series(1,6) i;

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
  'Telat','Berangkat telat dengan GPS sesuai');
select is(hrd_catat_checkpoint(pg_temp.cp(1,'00','09:20','{"lintang":0,"bujur":0,"penyebab_telat":"Barang belum siap"}'))->>'id',
  md5('p38-cp-1')::uuid::text,'Pengiriman ulang memakai catatan yang sama');
select throws_ok($$select hrd_catat_checkpoint(pg_temp.cp(2,'00','09:20','{"lintang":0,"bujur":0,"penyebab_telat":"Barang belum siap"}'))$$,
  'P0001','CheckPoint untuk lokasi ini sudah tercatat hari itu.','UUID lain tidak menggandakan CheckPoint');
select is(hrd_catat_checkpoint(pg_temp.cp(3,'02','12:20','{"alasan_lokasi":"GPS mati","penyebab_telat":"Antrean"}'))->>'status',
  'Perlu dicek','Tiba dengan GPS bermasalah masuk pemeriksaan');
select is(hrd_catat_checkpoint(pg_temp.cp(4,'01','09:20','{"lintang":0,"bujur":0.01}'))->>'status',
  'Tepat','Tiba lama yang baru disinkronkan diurut berdasarkan jam kejadian');
select is(hrd_catat_checkpoint(pg_temp.cp(5,'04','13:00','{"lintang":0,"bujur":0.04}'))->>'status_waktu',
  'Di luar jadwal','Outlet luar rute diterima tanpa keterangan');
select throws_ok($$select hrd_catat_checkpoint(pg_temp.cp(6,'03','13:00','{"jam_hp":"2000-01-01T00:00:00Z"}'))$$,
  'P0001','Catatan offline melewati batas 3 hari atau jam HP tidak sesuai.','Antrean lebih dari 72 jam ditolak server');
select throws_ok($$select hrd_catat_checkpoint(pg_temp.cp(7,'03','13:00','{"alasan_lokasi":"GPS mati"}'))$$,
  'P0001','Foto CheckPoint belum diunggah.','Catatan tanpa foto ditolak server');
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
insert into hrd.rute_pengecualian(tanggal,jenis)
select c.tanggal,'Tidak jalan' from hrd.log_checkpoint c where c.id=md5('p38-cp-4')::uuid;
select is((select hrd.status_checkpoint(c) from hrd.log_checkpoint c where c.id=md5('p38-cp-4')::uuid),
  'Tidak dihitung','Pengecualian baru juga berlaku untuk CheckPoint yang sudah tercatat');
select * from finish();
rollback;
