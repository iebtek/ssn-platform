begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(12);

create function pg_temp.faktur_dengan_foto(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare foto text:=auth.uid()::text||'/'||gen_random_uuid()::text||'.png';
begin
  insert into storage.objects(bucket_id,name) values('ck-nota',foto);
  return public.ck_simpan_faktur(data||jsonb_build_object('foto_nota',array[foto]));
end $$;

insert into public.undangan(alamat,peran)
select alias||chr(64)||'example.test', peran::public.peran
from (values ('p9d-inventory','inventory'),('p9d-manager','manager'),('p9d-owner','owner'),('p9d-hrd','hrd')) as akun(alias,peran);
insert into auth.users(id,email,raw_app_meta_data)
select md5(alias)::uuid,alias||chr(64)||'example.test','{"provider":"google"}'
from (values ('p9d-inventory'),('p9d-manager'),('p9d-owner'),('p9d-hrd')) as akun(alias);

set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p9d-inventory')::uuid::text,true);
create temp table uji as
select ck_simpan_bahan(jsonb_build_object(
  'nama','[Contoh] Beranda SQL','sku','P9D-SQL','monitor',true,'min_stok',120,
  'frekuensi_opname','{"setiap":2,"periode":"minggu","hari":["Senin"],"mulai":"2026-01-12"}'::jsonb,
  'satuan','[{"satuan":"g","konversi_ke_dasar":1}]'::jsonb
)) id, (now() at time zone 'Asia/Jakarta')::date hari;
select is((select frekuensi_opname->>'mulai' from ck_bahan where id=(select id from uji)),
  '2026-01-12','RPC Bahan Baku menyimpan mulai di JSONB');
select ck_simpan_opname(jsonb_build_object('tanggal',hari-8,'baris',
  jsonb_build_array(jsonb_build_object('item_id',id,'rincian_satuan','{"g":100}'::jsonb)))) from uji;
select ck_simpan_opname(jsonb_build_object('tanggal',hari,'baris',
  jsonb_build_array(jsonb_build_object('item_id',id,'rincian_satuan','{"g":90}'::jsonb)))) from uji;
create temp table vendor_uji as select ck_simpan_supplier('{"nama":"[Contoh] Vendor Beranda","telepon":"uji"}') id;
create temp table total_awal as
select coalesce(sum((data->>'nilai')::numeric),0) as nilai from jsonb_array_elements(ck_beranda()->'pembelian') data
where data->>'tanggal'=(select (hari-1)::text from uji);
create temp table faktur_uji as
select pg_temp.faktur_dengan_foto(jsonb_build_object('tanggal',hari-1,'supplier_id',vendor_uji.id,'baris',
  jsonb_build_array(jsonb_build_object('bahan_id',uji.id,'satuan','g','qty',1,'harga_satuan',12)))) hasil
from uji cross join vendor_uji;
select is((select data->>'status' from jsonb_array_elements(ck_beranda()->'stok') data where data->>'id'=(select id::text from uji)),
  'Di bawah Min','saldo kecil muncul');
select is((select data->>'terakhir' from jsonb_array_elements(ck_beranda()->'jadwal') data where data->>'id'=(select id::text from uji)),
  (select hari::text from uji),'opname final hari ini dibaca');
select is((select count(*) from jsonb_array_elements(ck_beranda()->'telat') data
  where data->>'id'=(select hasil->>'id' from faktur_uji)),1::bigint,'Telat Input ditampilkan sekali per dokumen');
select ok((ck_beranda()->>'nilaiStok')::numeric >= 90 * 12, 'Nilai stok membaca harga modal aktual');
select is((select (data->>'nilai')::numeric - (select nilai from total_awal)
  from jsonb_array_elements(ck_beranda()->'pembelian') data
  where data->>'tanggal'=(select (hari-1)::text from uji)), 12::numeric, 'Pembelian berasal dari faktur final');

reset role;
update ck.stok_saldo set saldo=-2,status_stok='Minus' where item_id=(select id from uji);
set local role authenticated;
select is((select data->>'status' from jsonb_array_elements(ck_beranda()->'stok') data where data->>'id'=(select id::text from uji)),
  'Minus','saldo minus muncul');
select lives_ok('select ck_beranda()','Inventory dapat membuka Beranda');
select set_config('request.jwt.claim.sub',md5('p9d-manager')::uuid::text,true);
select lives_ok('select ck_beranda()','Manager dapat membuka Beranda');
select set_config('request.jwt.claim.sub',md5('p9d-owner')::uuid::text,true);
select lives_ok('select ck_beranda()','Owner dapat membuka Beranda');
select set_config('request.jwt.claim.sub',md5('p9d-hrd')::uuid::text,true);
select throws_ok('select ck_beranda()','42501','AKSES_DITOLAK','HRD ditolak oleh RPC');
set local role anon;
select throws_ok('select ck_beranda()','42501',null,'Anon tidak punya GRANT');
select * from finish();
rollback;
