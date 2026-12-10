begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(5);

insert into storage.objects(bucket_id,name,created_at) values
 ('hrd-logistik','p38-kedaluwarsa',statement_timestamp()-interval '60 days 1 minute'),
 ('hrd-logistik','p38-aktif',statement_timestamp()-interval '59 days 23 hours'),
 ('hrd-logistik','p38-baru-dirujuk',statement_timestamp()),
 ('ck-nota','p38-bucket-lain',statement_timestamp()-interval '61 days');
insert into hrd.log_checkpoint(id,pelaku,tanggal,jenis,outlet_id,jam_server,waktu,status_waktu,
  jadwal_dikecualikan,foto,radius_meter)
values(gen_random_uuid(),gen_random_uuid(),'2038-12-01','Berangkat','00',statement_timestamp(),
  statement_timestamp(),'Tepat',false,'p38-baru-dirujuk',100);
update storage.objects set created_at=statement_timestamp()-interval '61 days'
where bucket_id='hrd-logistik' and name='p38-baru-dirujuk';
select throws_ok($$insert into hrd.log_checkpoint(id,pelaku,tanggal,jenis,outlet_id,jam_server,waktu,
  status_waktu,jadwal_dikecualikan,foto,radius_meter)
  values(gen_random_uuid(),gen_random_uuid(),'2038-12-02','Berangkat','00',statement_timestamp(),
    statement_timestamp(),'Tepat',false,'p38-kedaluwarsa',100)$$,'P0001','Unggah kembali foto bukti.',
  'Unggahan lama yang menunggu dihapus tidak bisa dirujuk ulang');

set local role authenticated;
select throws_ok($$select hrd_foto_logistik_kedaluwarsa()$$,'42501',
  'permission denied for function hrd_foto_logistik_kedaluwarsa','Pengguna tidak dapat membaca jalur foto yang kedaluwarsa');
set local role service_role;
select results_eq($$select f from hrd_foto_logistik_kedaluwarsa() f where f like 'p38-%'$$,
  $$select 'p38-kedaluwarsa'::text$$,'Hanya foto logistik lama tanpa kaitan baru yang dipilih');
reset role;
select ok(exists(select from storage.objects where name='p38-kedaluwarsa'),'Daftar tidak menghapus metadata objek SQL');
select ok(not has_function_privilege('authenticated','hrd.jalankan_retensi_logistik()','execute'),'Pemicu cron bukan RPC pengguna');
select * from finish();
rollback;
