begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(5);

insert into public.undangan(alamat, peran)
values ('p6k-terbuang' || chr(64) || 'example.test', 'owner');
insert into auth.users(id, email, raw_app_meta_data)
values (md5('p6k-terbuang')::uuid, 'p6k-terbuang' || chr(64) || 'example.test', '{"provider":"google"}');
set local role authenticated;
select set_config('request.jwt.claim.sub', md5('p6k-terbuang')::uuid::text, true);

create temp table bahan_uji as
select ck_simpan_bahan('{"nama":"Tepung Terbuang Uji","sku":"P6K-ST","satuan":[{"satuan":"g","sku":"P6K-ST-G","konversi_ke_dasar":1}]}') as id;
select ck_simpan_opname(jsonb_build_object('tanggal','2026-02-01','baris',
  jsonb_build_array(jsonb_build_object('item_id',id,'rincian_satuan','{"g":100}'::jsonb)))) from bahan_uji;
create temp table terbuang_uji as
select jsonb_build_object('tanggal','2026-02-02','baris',
  jsonb_build_array(jsonb_build_object('item_id',id,'satuan','g','qty',10,'alasan','Rusak'))) as data
from bahan_uji;
alter table terbuang_uji add column hasil jsonb;
update terbuang_uji set hasil=ck_simpan_terbuang(data || '{"draf":true}');

select is(hasil #>> '{baris,0,item_id}',(select id from bahan_uji)::text,'hasil draf memuat ID barang')
from terbuang_uji;
select is(hasil #>> '{baris,0,id}',(select id::text from ck_stok_terbuang_baris
  where terbuang_id=(hasil->>'id')::uuid),'hasil draf memuat ID baris yang tersimpan')
from terbuang_uji;
select throws_ok($$select ck_simpan_terbuang(data || jsonb_build_object('id',hasil->>'id'))
  from terbuang_uji$$,'P0001','FOTO_TERBUANG_WAJIB','final tanpa foto tetap ditolak');

insert into storage.objects(bucket_id,name,metadata)
select 'ck-terbuang-foto',(hasil->>'id') || '/' || (hasil #>> '{baris,0,id}') || '.jpg',
  '{"mimetype":"image/jpeg","size":100}' from terbuang_uji;
select is(ck_simpan_terbuang(data || jsonb_build_object('id',hasil->>'id','draf',true)) #>> '{baris,0,id}',
  hasil #>> '{baris,0,id}','pemulihan draf mempertahankan ID baris foto') from terbuang_uji;
select is(ck_simpan_terbuang(data || jsonb_build_object('id',hasil->>'id'))->>'status',
  'Menunggu persetujuan','draf bisa diajukan setelah foto berhasil diunggah') from terbuang_uji;

select * from finish();
rollback;
