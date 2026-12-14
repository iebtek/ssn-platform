begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

insert into public.undangan(alamat,peran)
select 'qa-p38-rute-sql-'||r||chr(64)||'example.test',r::public.peran
from unnest(array['owner','manager','logistik','inventory']) r;
insert into auth.users(id,email,raw_app_meta_data)
select md5('p38-'||peran)::uuid,alamat,'{"provider":"google"}'
from public.undangan where alamat like 'qa-p38-rute-sql-%';

select is((select outlet from hrd.rute_logistik('2026-12-15')),array['01','02','03','04'],'Jadwal Selasa baku');
select is((select tiba::text from hrd.rute_logistik('2026-12-18')),'{14:30:00,16:30:00}','Batas Jumat baku');
select is((select count(*) from hrd.titik_logistik),6::bigint,'Titik CK dan lima outlet disiapkan');

-- Bentuk jadwal khusus sebelum P91, memakai jam tiba terakhir dari jadwal reguler.
insert into hrd.rute_pengecualian(tanggal,jenis,outlet)
values ('2026-12-22','Tambah rute',array['05']);

set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p38-inventory')::uuid::text,true);
select throws_ok($$select hrd_atur_rute('{}')$$,'42501','AKSES_DITOLAK','Inventory tidak dapat membuka pengaturan');
select set_config('request.jwt.claim.sub',md5('p38-logistik')::uuid::text,true);
select throws_ok($$select hrd_simpan_rute('{"mode":"rutin","hari":2}')$$,'42501','AKSES_DITOLAK','Logistik tidak mengubah jadwal');
select set_config('request.jwt.claim.sub',md5('p38-manager')::uuid::text,true);
select lives_ok($$select hrd_simpan_rute('{"mode":"pengecualian","tanggal":"2026-12-15","jenis":"Tambah rute","outlet":["05"],"tiba":["18:10"]}')$$,
  'Manager menambah outlet dengan jam tiba tersendiri');
select throws_ok($$select hrd_simpan_rute('{"mode":"pengecualian","tanggal":"2026-12-20","jenis":"Tambah rute","outlet":["03"]}')$$,
  'P0001','Isi jam tiba untuk setiap outlet dalam urutan naik ketat.','Rute tambahan mandiri perlu jam tiba');
select lives_ok($$select hrd_simpan_rute('{"mode":"pengecualian","tanggal":"2026-12-20","jenis":"Tambah rute","outlet":["03"],"tiba":["09:00"]}')$$,
  'Rute mandiri diterima dengan batas jam');
select lives_ok($$select hrd_simpan_rute('{"mode":"pengecualian","tanggal":"2026-12-18","jenis":"Diganti"}')$$,
  'Manager bisa mengecualikan rute');
select lives_ok($$select hrd_simpan_rute('{"mode":"rutin","hari":1,"outlet":["03","04"],"tiba":["06:00","07:31"]}')$$,
  'Jadwal reguler baru hanya memerlukan jam tiba');
select throws_ok($$select hrd_simpan_rute('{"mode":"rutin","aksi":"hapus","hari":2}')$$,
  'P0001','Lengkapi jam pengecualian Tambah rute sebelum menghapus hari rutin.','Rute tambahan yang masih bergantung tetap aman');
select throws_ok($$select hrd_simpan_rute('{"mode":"rutin","hari":1,"outlet":["01","02"],"tiba":["09:31","09:31"]}')$$,
  'P0001','Isi jam tiba untuk setiap outlet dalam urutan naik ketat.','Jam yang sama ditolak di server');
select throws_ok($$select hrd_simpan_rute('{"mode":"rutin","hari":1,"outlet":["01","01"],"tiba":["09:31","10:30"]}')$$,
  'P0001','Pilih outlet yang valid.','Outlet yang sama ditolak di server');
select throws_ok($$select hrd_simpan_rute('{"mode":"rutin","hari":1,"outlet":["01","02"],"tiba":["09:31"]}')$$,
  'P0001','Isi jam tiba untuk setiap outlet dalam urutan naik ketat.','Jam wajib untuk setiap outlet');
select set_config('request.jwt.claim.sub',md5('p38-owner')::uuid::text,true);
select is(jsonb_array_length(hrd_atur_rute('{}')->'rutin'),3,'Owner memperoleh tiga hari rutin');
select ok(not exists(select from jsonb_array_elements(hrd_atur_rute('{}')->'rutin') r where r ? 'berangkat'),
  'Data Atur rute tidak memuat jam Berangkat lama');
reset role;

select is((select outlet from hrd.rute_logistik('2026-12-15')),array['01','02','03','04','05'],'Urutan rutin tetap dan outlet tambahan unik');
select is((select tiba[5] from hrd.rute_logistik('2026-12-15')),'18:10'::time,'Jam tambahan melekat pada outlet tambahan');
select is((select tiba[5] from hrd.rute_logistik('2026-12-22')),'17:30'::time,'Jadwal khusus lama masih memperoleh batas terakhir');
select is((select tiba[1] from hrd.rute_logistik('2026-12-20')),'09:00'::time,'Jam tiba rute tambahan mandiri dipakai');
select is((select berangkat from hrd.rute_param where hari=2),'09:00'::time,'Jam berangkat jadwal lama tetap tersimpan');
select is((select cardinality(outlet) from hrd.rute_logistik('2026-12-18')),0,'Rute Diganti tidak punya tujuan');
select * from finish();
rollback;
