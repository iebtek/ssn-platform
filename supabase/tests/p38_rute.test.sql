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

set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p38-inventory')::uuid::text,true);
select throws_ok($$select hrd_atur_rute('{}')$$,'42501','AKSES_DITOLAK','Inventory tidak dapat membuka pengaturan');
select set_config('request.jwt.claim.sub',md5('p38-logistik')::uuid::text,true);
select throws_ok($$select hrd_simpan_rute('{"mode":"rutin","hari":2}')$$,'42501','AKSES_DITOLAK','Logistik tidak mengubah jadwal');
select set_config('request.jwt.claim.sub',md5('p38-manager')::uuid::text,true);
select lives_ok($$select hrd_simpan_rute('{"mode":"pengecualian","tanggal":"2026-12-15","jenis":"Tambah rute","outlet":["05","02"]}')$$,
  'Manager bisa menambah outlet pada rute rutin tanpa jam baru');
select throws_ok($$select hrd_simpan_rute('{"mode":"pengecualian","tanggal":"2026-12-20","jenis":"Tambah rute","outlet":["03"]}')$$,
  'P0001','Isi batas berangkat dan urutkan batas tiba.','Rute tambahan di hari kosong perlu jam');
select lives_ok($$select hrd_simpan_rute('{"mode":"pengecualian","tanggal":"2026-12-20","jenis":"Tambah rute","outlet":["03"],"berangkat":"08:00","tiba":["09:00"]}')$$,
  'Rute mandiri diterima dengan batas jam');
select lives_ok($$select hrd_simpan_rute('{"mode":"pengecualian","tanggal":"2026-12-18","jenis":"Diganti"}')$$,
  'Manager bisa mengecualikan rute');
select throws_ok($$select hrd_simpan_rute('{"mode":"rutin","aksi":"hapus","hari":2}')$$,
  'P0001','Lengkapi jam pengecualian Tambah rute sebelum menghapus hari rutin.','Rute tambahan yang masih bergantung tetap aman');
select set_config('request.jwt.claim.sub',md5('p38-owner')::uuid::text,true);
select is(jsonb_array_length(hrd_atur_rute('{}')->'rutin'),2,'Owner memperoleh dua hari rutin');
reset role;

select is((select outlet from hrd.rute_logistik('2026-12-15')),array['01','02','03','04','05'],'Urutan rutin tetap dan outlet tambahan unik');
select is((select berangkat::text from hrd.rute_logistik('2026-12-20')),'08:00:00','Jam rute tambahan mandiri dipakai');
select is((select berangkat from hrd.rute_logistik('2026-12-18')),null::time,'Rute Diganti tidak punya batas berangkat');
select * from finish();
rollback;
