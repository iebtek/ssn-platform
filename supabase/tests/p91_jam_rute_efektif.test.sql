begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(7);

insert into public.undangan(alamat,peran)
values ('qa-p91-jam-efektif'||chr(64)||'example.test','owner');
insert into auth.users(id,email,raw_app_meta_data)
values (md5('qa-p91-jam-efektif')::uuid,'qa-p91-jam-efektif'||chr(64)||'example.test','{"provider":"google"}');

insert into hrd.rute_param(hari,outlet,tiba)
values (3,array['01','02'],array['09:00','12:30:40']::time[])
on conflict(hari) do update set outlet=excluded.outlet,tiba=excluded.tiba;
insert into hrd.rute_pengecualian(tanggal,jenis,outlet,tiba)
values ('2026-12-02','Tambah rute',array['01','03'],array[]::time[]),
  ('2026-12-09','Tambah rute',array['01','03'],array['15:00','16:00']::time[]),
  ('2099-01-07','Tambah rute',array['03'],array['14:20:30']::time[])
on conflict(tanggal) do update set jenis=excluded.jenis,outlet=excluded.outlet,tiba=excluded.tiba;

set local role authenticated;
select set_config('request.jwt.claim.sub',md5('qa-p91-jam-efektif')::uuid::text,true);

select is((select e->'tiba_efektif' from jsonb_array_elements(hrd_atur_rute()->'pengecualian') e
  where e->>'tanggal'='2026-12-02'),'["09:00:00","12:30:40"]'::jsonb,
  'RPC Atur rute memakai batas outlet overlap dan batas terakhir untuk outlet tambahan lama');
select is((select e->'tiba_efektif' from jsonb_array_elements(hrd_atur_rute()->'pengecualian') e
  where e->>'tanggal'='2026-12-09'),'["15:00:00","16:00:00"]'::jsonb,
  'Batas eksplisit tetap menang ketika outlet bertumpuk');
select throws_ok($$select hrd_simpan_rute('{"mode":"rutin","hari":3,"outlet":["01","02"],"tiba":["09:00:10","09:00:45"]}')$$,
  'P0001','Isi jam tiba dalam menit penuh tanpa detik.','Dua jam dalam menit sama tidak lolos melalui RPC Reguler');
select throws_ok($$select hrd_simpan_rute('{"mode":"pengecualian","tanggal":"2099-01-07","jenis":"Tambah rute","outlet":["03"],"tiba":["14:21:01"]}')$$,
  'P0001','Isi jam tiba dalam menit penuh tanpa detik.','Jam Khusus baru juga menolak detik nonnol');
select throws_ok($$select hrd_simpan_rute('{"mode":"pengecualian","tanggal":"2099-01-07","jenis":"Tambah rute","outlet":["03"],"tiba":["12:30"]}')$$,
  'P0001','Jam sudah dipakai oleh jadwal reguler.','Khusus tidak memakai menit yang sama dengan Reguler lama');
select throws_ok($$select hrd_simpan_rute('{"mode":"rutin","hari":3,"outlet":["01","02"],"tiba":["09:00","14:20"]}')$$,
  'P0001','Jam sudah dipakai oleh jadwal khusus tanggal 07/01/2099.','Reguler tidak memakai menit yang sama dengan Khusus lama');

reset role;
select is((select tiba from hrd.rute_pengecualian where tanggal='2026-12-02'),array[]::time[],
  'Membaca daftar dan menolak simpan tidak menulis kembali Jadwal Khusus lama');
select * from finish();
rollback;
