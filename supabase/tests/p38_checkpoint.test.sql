begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

-- Kasus P38/P42 di bawah menggunakan koordinat fiktif dan radius yang tetap.
update hrd.titik_logistik
set lintang=0, bujur=outlet_id::integer*0.01, radius_meter=150
where outlet_id in ('00','01','02','03','04','05');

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
select throws_ok($$select hrd_catat_checkpoint(pg_temp.cp_online(1,'00','0 minutes'))$$,
  'P0001','Checkpoint sekarang hanya menerima catatan tiba.','Berangkat online baru ditolak');
select throws_ok($$select hrd_catat_checkpoint(pg_temp.cp(1,'00','09:20',jsonb_build_object(
  'jam_hp',statement_timestamp()+interval '1 minute','offline',true)))$$,
  'P0001','Checkpoint sekarang hanya menerima catatan tiba.','Berangkat offline sesudah tanggal peralihan ditolak');
select throws_ok($$select hrd_catat_checkpoint(pg_temp.cp(1,'00','09:20'))$$,
  'P0001','Isi alasan lokasi saat GPS bermasalah atau di luar radius.','GPS kosong wajib alasan');
select throws_ok($$select hrd_catat_checkpoint(pg_temp.cp(1,'00','09:20','{"lintang":0,"bujur":0}'))$$,
  'P0001','Pilih penyebab keterlambatan.','Telat perlu penyebab');
select is(hrd_catat_checkpoint(pg_temp.cp(1,'00','09:20','{"lintang":0,"bujur":0,"penyebab_telat":"Barang belum siap"}'))->>'status',
  'Perlu dicek','Antrean Berangkat sebelum peralihan tetap diterima dan perlu dicek');
select ok(not (hrd_checkpoint_hari()->'rute' ? 'berangkat')
  and not exists(select from jsonb_array_elements(hrd_checkpoint_hari()->'lokasi') l where l->>'id'='00'),
  'Checkpoint harian tidak mengirim jam lama atau pilihan CK');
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
from hrd_catat_checkpoint(pg_temp.cp_online(11,'04','-1 day')||'{"penyebab_telat":"Antrean"}') c;
reset role;
delete from hrd.log_checkpoint where id=md5('p38-cp-11')::uuid;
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

select is((select urutan from hrd.log_checkpoint c where c.id=md5('p38-cp-3')::uuid),1,'Kedatangan offline tidak menulis ulang catatan sebelumnya');
select is((select hrd.status_checkpoint(c) from hrd.log_checkpoint c where c.id=md5('p38-cp-3')::uuid),
  'Tepat','Persetujuan lokasi memakai batas outlet yang tersimpan');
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
-- Keputusan Owner 10 B. Gunakan UUID baru dan siapkan slot bersih khusus skenario kirim ulang.
delete from hrd.log_checkpoint where pelaku=md5('p38-cp-logistik')::uuid;
delete from hrd.rute_pengecualian where tanggal=(statement_timestamp() at time zone 'Asia/Jakarta')::date-1;
insert into storage.objects(bucket_id,name)
select 'hrd-logistik',md5('p38-cp-logistik')::uuid::text||'/'||md5('p38-cp-'||i)::uuid::text||'.jpg'
from unnest(array[15,16,17,18,19,20,21]) i;
insert into hrd.checkpoint_penolakan(id,pelaku,bukti,jam)
values (md5('p38-cp-kedaluwarsa')::uuid,md5('p38-cp-logistik')::uuid,'[]',statement_timestamp()-interval '25 hours');

create function pg_temp.coba_checkpoint(n int, lokasi text, tambahan jsonb default '{}') returns jsonb language sql as $$
  select pg_temp.cp_online(n,lokasi,'0 minutes')||'{"lintang":0.01,"rekam_penolakan":true}'||tambahan
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p38-cp-logistik')::uuid::text,true);
select ok(c.relrowsecurity and not has_table_privilege(c.oid,'SELECT') and
  not has_table_privilege(c.oid,'INSERT') and not has_table_privilege(c.oid,'UPDATE'),
  'P42: RLS aktif dan akun API tidak dapat membaca atau menulis cap sendiri')
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='hrd' and c.relname='checkpoint_penolakan';
select is(hrd_catat_checkpoint(pg_temp.coba_checkpoint(15,'01','{"jam_server":"2000-01-01"}'))->>'penolakan',
  'Isi alasan lokasi saat GPS bermasalah atau di luar radius.','P42: penolakan online dikembalikan tanpa membatalkan cap');
select is(hrd_catat_checkpoint(pg_temp.coba_checkpoint(16,'02'))->>'penolakan',
  'Isi alasan lokasi saat GPS bermasalah atau di luar radius.','P42: UUID kedua juga memiliki cap penolakan sendiri');
select is(hrd_catat_checkpoint(pg_temp.coba_checkpoint(18,'05'))->>'penolakan',
  'Isi alasan lokasi saat GPS bermasalah atau di luar radius.','P42: UUID ketiga ditolak untuk membuktikan pengikatan bukti');
select is(hrd_catat_checkpoint(pg_temp.coba_checkpoint(19,'05'))->>'penolakan',
  'Isi alasan lokasi saat GPS bermasalah atau di luar radius.','P42: siapkan cap untuk batas tepat lima menit');
select throws_ok($$select hrd_catat_checkpoint(pg_temp.coba_checkpoint(17,'03','{"offline":true}'))$$,
  'P0001','Isi alasan lokasi saat GPS bermasalah atau di luar radius.','P42: penolakan offline tetap berupa galat lama');
select throws_ok($$select hrd_catat_checkpoint(pg_temp.coba_checkpoint(20,'03',
  jsonb_build_object('keterangan',repeat('x',501))))$$,
  'P0001','Keterangan maksimal 500 karakter.','P42: keterangan panjang ditolak meski alasan lokasi juga kosong');
select throws_ok($$select hrd_catat_checkpoint(pg_temp.coba_checkpoint(21,'01','{"lintang":91}'))$$,
  'P0001','Koordinat GPS belum valid.','P42: koordinat tidak valid tidak mencatat cap');
select throws_ok($$select hrd_catat_checkpoint(pg_temp.coba_checkpoint(22,'01'))$$,
  'P0001','Foto CheckPoint belum diunggah.','P42: penolakan tanpa foto tidak mencatat cap');
reset role;
select is((select count(*) from hrd.checkpoint_penolakan where id=md5('p38-cp-kedaluwarsa')::uuid),0::bigint,
  'P42: penolakan baru membersihkan cap berumur lebih dari satu hari');
select is((select count(*) from hrd.checkpoint_penolakan where id in (
    md5('p38-cp-20')::uuid,md5('p38-cp-21')::uuid,md5('p38-cp-22')::uuid)),0::bigint,
  'P42: tidak ada cap untuk keterangan panjang, koordinat salah, atau foto kosong');
select ok(jam between transaction_timestamp() and statement_timestamp(),
  'P42: cap pertama berasal dari penerimaan server, nilai kiriman diabaikan')
from hrd.checkpoint_penolakan where id=md5('p38-cp-15')::uuid;
select is((select count(*) from hrd.checkpoint_penolakan where id=md5('p38-cp-17')::uuid),0::bigint,
  'P42: offline tidak memakai catatan penolakan online');

-- Simulasikan waktu yang berlalu tanpa mengubah jam database.
update hrd.checkpoint_penolakan
set jam=statement_timestamp()-interval '3 minutes',jam_hp=statement_timestamp()-interval '3 minutes'
where id=md5('p38-cp-15')::uuid;
update hrd.checkpoint_penolakan
set jam=statement_timestamp()-interval '6 minutes',jam_hp=statement_timestamp()-interval '6 minutes'
where id=md5('p38-cp-16')::uuid;
update hrd.titik_logistik set radius_meter=2000 where outlet_id in ('01','02','05');
create temp table p42_waktu as select id,jam,jam_hp from hrd.checkpoint_penolakan;
grant select on p42_waktu to authenticated;
-- Batas untuk slot pertama adalah menit cap asli. Siapkan juga rute jika melintasi tengah malam WIB.
insert into hrd.rute_param(hari,outlet,berangkat,tiba)
select extract(isodow from jam at time zone 'Asia/Jakarta'),array['01','02','03','04','05'],'00:00',
  array_fill(date_trunc('minute',jam at time zone 'Asia/Jakarta')::time,array[5])
from p42_waktu where id=md5('p38-cp-15')::uuid
on conflict (hari) do update set outlet=excluded.outlet,berangkat=excluded.berangkat,tiba=excluded.tiba;
set local role authenticated;
select ok((c->>'waktu')::timestamptz=w.jam and (c->>'jam_server')::timestamptz=w.jam
  and (c->>'jam_hp')::timestamptz=w.jam_hp and c->>'status'='Tepat',
  'P42: tiga menit ditambatkan ke jam server pertama, sekalipun jam HP dan jam percobaan dipalsukan')
from p42_waktu w cross join lateral hrd_catat_checkpoint(pg_temp.coba_checkpoint(15,'01',
  jsonb_build_object('alasan_lokasi','Sudah diperiksa.','jam_hp',w.jam-interval '1 hour',
    'jam_hp_kirim_ulang',w.jam-interval '1 hour',
    'jam_percobaan_pertama',w.jam-interval '2 hours'))) c
where w.id=md5('p38-cp-15')::uuid;
select ok((c->>'waktu')::timestamptz=statement_timestamp() and (c->>'jam_server')::timestamptz<>w.jam
  and (c->>'jam_hp')::timestamptz=statement_timestamp() and (c->>'selisih_jam_detik')::int=0
  and c->>'offline'='false','P42: setelah enam menit memakai jam penerimaan dan jam HP terbaru')
from p42_waktu w cross join lateral hrd_catat_checkpoint(pg_temp.coba_checkpoint(16,'02',
  jsonb_build_object('alasan_lokasi','Sudah diperiksa.','jam_hp',w.jam_hp,'jam_hp_kirim_ulang',statement_timestamp()))) c
where w.id=md5('p38-cp-16')::uuid;
select ok(c->>'offline'='true' and c->>'waktu'=c->>'jam_hp' and c->>'status'='Perlu dicek',
  'P42: kirim ulang offline tetap memakai jam HP sebagai perkiraan')
from hrd_catat_checkpoint(pg_temp.coba_checkpoint(17,'03',
  jsonb_build_object('offline',true,'jam_hp',statement_timestamp()-interval '10 minutes','alasan_lokasi','Sudah diperiksa.'))) c;
select is((c->>'waktu')::timestamptz,statement_timestamp(),
  'P42: UUID yang sama tidak membawa cap lama ke outlet yang berbeda')
from hrd_catat_checkpoint(pg_temp.coba_checkpoint(18,'04','{"alasan_lokasi":"Sudah diperiksa."}')) c;
reset role;
delete from hrd.log_checkpoint where id=md5('p38-cp-17')::uuid;
set local role authenticated;
select ok((c->>'waktu')::timestamptz=statement_timestamp() and c->>'offline'='false' and c->>'status'='Perlu dicek',
  'P42: kirim ulang setelah penolakan 501 karakter memakai jam terbaru; lokasi tetap perlu dicek')
from hrd_catat_checkpoint(pg_temp.coba_checkpoint(20,'03','{"alasan_lokasi":"Sudah diperiksa."}')) c;
select throws_ok($$select hrd_catat_checkpoint(pg_temp.coba_checkpoint(21,'03'))$$,
  'P0001','CheckPoint untuk lokasi ini sudah tercatat hari itu.','P42: duplikat ditolak sebelum memeriksa alasan lokasi');
reset role;
create function pg_temp.kirim_tepat_lima_menit() returns jsonb language plpgsql as $$
begin
  update hrd.checkpoint_penolakan
  set jam=statement_timestamp()-interval '5 minutes',jam_hp=statement_timestamp()-interval '5 minutes'
  where id=md5('p38-cp-19')::uuid;
  return hrd_catat_checkpoint(pg_temp.coba_checkpoint(19,'05','{"alasan_lokasi":"Sudah diperiksa."}'));
end $$;
select is((pg_temp.kirim_tepat_lima_menit()->>'waktu')::timestamptz,statement_timestamp()-interval '5 minutes',
  'P42: tepat lima menit masih memakai cap penolakan pertama');
select is((select count(*) from hrd.checkpoint_penolakan where pelaku=md5('p38-cp-logistik')::uuid),0::bigint,
  'P42: keberhasilan membersihkan cap penolakan satu kali pakai');
delete from hrd.log_checkpoint where pelaku=md5('p38-cp-logistik')::uuid;
insert into storage.objects(bucket_id,name)
values ('hrd-logistik',md5('p38-cp-logistik')::uuid::text||'/'||md5('p38-cp-23')::uuid::text||'.jpg');
set local role authenticated;
select is(hrd_catat_checkpoint(pg_temp.coba_checkpoint(23,'04',jsonb_build_object(
    'jam_hp',statement_timestamp()-interval '71 hours 59 minutes','jam_hp_kirim_ulang',statement_timestamp()
  )))->>'penolakan',
  'Isi alasan lokasi saat GPS bermasalah atau di luar radius.','P42: catatan lama tanpa cap masih dapat ditolak untuk dilengkapi');
reset role;
update hrd.checkpoint_penolakan
set jam=jam-interval '2 minutes',jam_hp=jam_hp-interval '2 minutes',jam_hp_awal=jam_hp_awal-interval '2 minutes'
where id=md5('p38-cp-23')::uuid;
set local role authenticated;
select throws_ok($$select hrd_catat_checkpoint(pg_temp.coba_checkpoint(23,'04',jsonb_build_object(
    'alasan_lokasi','Sudah diperiksa.','jam_hp_kirim_ulang',statement_timestamp()
  )))$$,
  'P0001','Catatan offline melewati batas 3 hari atau jam HP tidak sesuai.',
  'P42: jam HP kiriman terbaru tidak memperpanjang batas usia catatan');
reset role;
select * from finish();
rollback;
