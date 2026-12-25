begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.id(n text) returns uuid language sql immutable as $$ select md5('p149ck:'||n)::uuid $$;
create function pg_temp.sebagai(n text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',pg_temp.id(n)::text,true)
$$;
create function pg_temp.hari() returns date language sql stable as $$
  select (statement_timestamp() at time zone 'Asia/Jakarta')::date
$$;
create function pg_temp.nota(n text, pembeli text default 'outlet', tambahan jsonb default '{}') returns jsonb language sql as $$
  select jsonb_build_object('tanggal',pg_temp.hari(),'pembeli_id',pg_temp.id(pembeli),
    'baris',jsonb_build_array(jsonb_build_object('jenis_item','bahan','item_id',pg_temp.id('barang'),'qty',2)))||tambahan
$$;
create temp table hasil(nama text primary key, isi jsonb);
grant select,insert on hasil to authenticated;
create function pg_temp.pj(n text) returns text language sql as $$ select isi->>'id' from hasil where nama=n $$;
create function pg_temp.final(n text, pembeli text default 'outlet', tambahan jsonb default '{}') returns void language sql as $$
  insert into hasil values(n,public.ck_final_penjualan(pg_temp.nota(n,pembeli,tambahan)))
$$;
create function pg_temp.tugas(n text) returns jsonb language sql as $$
  select t from jsonb_array_elements(public.hrd_daftar_ambil('{}')->'daftar') t where t->>'id'=pg_temp.pj(n)
$$;
create function pg_temp.lapor(n text, foto text, hasil_ambil text default 'Sudah diambil') returns jsonb language sql as $$
  select jsonb_build_object('id',pg_temp.pj(n),'dari_po',false,'hasil',hasil_ambil,'foto_id',pg_temp.id(foto),'lintang',0,'bujur',0)
$$;

delete from hrd.rute_param;
insert into hrd.rute_param(hari,outlet,berangkat,tiba)
values (extract(isodow from pg_temp.hari()),array['01'],'00:00',array['23:59']::time[]);
delete from hrd.rute_pengecualian where tanggal>=pg_temp.hari();

insert into public.undangan(alamat,peran)
select 'p149ck-'||n||chr(64)||'example.test',p::public.peran from (values
  ('owner','owner'),('purchasing','purchasing'),('inventory','inventory'),('logistik','logistik')) u(n,p);
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.id(n),'p149ck-'||n||chr(64)||'example.test','{"provider":"google"}'
from unnest(array['owner','purchasing','inventory','logistik']) n;
insert into ck.bahan(id,sku,nama,bisa_dijual,harga_modal_awal) values (pg_temp.id('barang'),'P149-B','Sirup Uji',true,4);
insert into ck.bahan_satuan(bahan_id,urutan,satuan,konversi_ke_dasar,sku) values (pg_temp.id('barang'),1,'pcs',1,'P149-B');
insert into ck.stok_saldo(jenis_item,item_id,harga_modal) values ('bahan',pg_temp.id('barang'),4);
insert into ck.pembeli(id,nama,telepon) values
  (pg_temp.id('outlet'),'Pembeli Outlet Uji','uji'),(pg_temp.id('bebas'),'Pembeli Bebas Uji','uji');
insert into storage.objects(bucket_id,name)
select 'hrd-logistik',pg_temp.id('logistik')::text||'/'||pg_temp.id(f)::text||'.jpg' from unnest(array['ambil','serah','x']) f;

set local role authenticated;
select pg_temp.sebagai('logistik');
select throws_ok($$select ck_outlet_pembeli()$$,'42501','AKSES_DITOLAK','Logistik tidak membaca pilihan outlet Pembeli');

select pg_temp.sebagai('owner');
select lives_ok($$select ck_ubah_harga_jual(jsonb_build_object('jenis_item','bahan','item_id',pg_temp.id('barang'),'harga',10))$$,'Harga uji');
select throws_ok($$select ck_simpan_pembeli(jsonb_build_object('id',pg_temp.id('outlet'),'nama','Pembeli Outlet Uji','telepon','uji','outlet_id','HO'))$$,
  'P0001','Pilih outlet yang masih aktif.','Head Office bukan outlet pembeli');
select pg_temp.sebagai('inventory');
select lives_ok($$select ck_simpan_pembeli(jsonb_build_object('id',pg_temp.id('outlet'),'nama','Pembeli Outlet Uji','telepon','uji','outlet_id','01'))$$,
  'Hak isian Outlet mengikuti hak Pembeli');
select lives_ok($$select ck_simpan_pembeli(jsonb_build_object('id',pg_temp.id('outlet'),'nama','Pembeli Outlet Uji','telepon','uji'))$$,
  'Simpan tanpa isian outlet');
select is((select outlet_id from ck_pembeli where id=pg_temp.id('outlet')),'01','Tautan outlet tidak terhapus');

select lives_ok($$insert into hasil values('draf',ck_simpan_penjualan(pg_temp.nota('draf')))$$,'Simpan Draf');
select pg_temp.final('antar');
select pg_temp.final('sendiri','outlet','{"diantar":false}');
select pg_temp.final('bebas','bebas');
insert into hasil values('mati',ck_simpan_penjualan(pg_temp.nota('mati','outlet','{"diantar":false}')));
select lives_ok($$select ck_final_penjualan(jsonb_build_object('id',pg_temp.pj('mati'),'diantar',null))$$,
  'Final dengan diantar null memakai nilai sebelumnya, tanpa galat 23502');
select throws_ok($$select ck_final_penjualan(jsonb_build_object('id',pg_temp.pj('antar')))$$,
  'P0001','DOKUMEN_TERKUNCI','Simpan Final ulang ditolak');
select throws_ok($$select pg_temp.final('lewat','outlet',jsonb_build_object('ambil_kapan',pg_temp.hari()-1))$$,
  'P0001','Ambil kapan sudah lewat. Ganti tanggalnya.','Tanggal antar lampau ditolak');
reset role;
update hrd.outlet set aktif=false where id='01';
set local role authenticated;
select throws_ok($$select pg_temp.final('nonaktif')$$,
  'P0001','Outlet pembeli sudah nonaktif. Matikan Diantar Logistik atau ganti outlet Pembeli.',
  'Final tidak membuat tugas ke outlet nonaktif');
select lives_ok($$select pg_temp.final('nonaktif-mati','outlet','{"diantar":false}')$$,
  'Outlet nonaktif: Final tetap bisa dengan sakelar mati');
reset role;
update hrd.outlet set aktif=true where id='01';
set local role authenticated;
select pg_temp.final('void-awal');
select pg_temp.final('void-bawa');

reset role;
select is((select count(*) from hrd.ambil_barang where nota_id in (select (isi->>'id')::uuid from hasil)),3::bigint,
  'Hanya Final dengan sakelar menyala dan pembeli beroutlet yang membuat tugas');
update ck.pembeli set outlet_id=null where id=pg_temp.id('outlet');
set local role authenticated;

select pg_temp.sebagai('logistik');
select is(pg_temp.tugas('antar')->>'jenis','CK','Jenis CK');
select is(pg_temp.tugas('antar')->>'supplier','Central Kitchen','Ambil di Central Kitchen');
select is(pg_temp.tugas('antar')->>'tujuan','01','Tujuan tetap outlet saat Final');
select is(pg_temp.tugas('antar')->'barang'->0->>'nama','Sirup Uji','Barang mengikuti Nota');

select is(hrd_lapor_ambil(pg_temp.lapor('void-bawa','ambil')),'Dalam perjalanan','CK diambil');
select pg_temp.sebagai('owner');
select lives_ok($$select ck_void_penjualan(jsonb_build_object('id',pg_temp.pj('void-awal'),'alasan_void','uji'))$$,'Void sebelum diambil');
select lives_ok($$select ck_void_penjualan(jsonb_build_object('id',pg_temp.pj('void-bawa'),'alasan_void','uji'))$$,'Void sesudah diambil');
select is(pg_temp.tugas('void-awal')->>'status','Dibatalkan','Void sebelum diambil membatalkan tugas');
select is(pg_temp.tugas('void-bawa')->>'status','Dalam perjalanan','Void sesudah diambil tidak membatalkan');
select is(pg_temp.tugas('void-bawa')->>'perlu_dicek','true','Void sesudah diambil ditandai Perlu dicek');
select pg_temp.sebagai('logistik');
select throws_ok($$select hrd_lapor_ambil(pg_temp.lapor('void-awal','x'))$$,
  'P0001','Pengambilan belum tersedia.','Tugas Nota Void tidak bisa diambil');
select is(hrd_serah_ambil(jsonb_build_object('id',pg_temp.pj('void-bawa'),'dari_po',false,'foto_id',pg_temp.id('serah'),
  'lintang',0,'bujur',0)),'Diserahkan','Barang yang sudah dibawa tetap bisa diserahkan');
select is(hrd_lapor_ambil(pg_temp.lapor('antar','x','Tidak bisa diambil')-'foto_id'||'{"alasan":"Central Kitchen tutup"}'),
  'Menunggu konfirmasi','Alasan Central Kitchen tutup');

select * from finish();
rollback;
