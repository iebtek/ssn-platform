begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

-- Use a synthetic FK actor without creating a login. The role source is supplied
-- by the harness here. p14c2_supplier exercises the real login and policy path.
create or replace function privat.buat_profil() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.id <> md5('p120-pgtap')::uuid then raise exception 'Hanya aktor fixture P120'; end if;
  return new;
end $$;
insert into auth.users(id) values (md5('p120-pgtap')::uuid);
create or replace function public.peran_saya() returns public.peran
language sql stable security definer set search_path='' as $$
  select nullif(current_setting('p120.peran',true),'')::public.peran
$$;
create function pg_temp.revisi(k uuid) returns bigint language sql as $$
  select (ck_rincian_metode_supplier(jsonb_build_object('supplier',k))->>'revisi')::bigint
$$;
create function pg_temp.simpan(k uuid, revisi bigint, metode jsonb, nama text default 'Pemasok P120')
returns uuid language sql as $$
  select ck_simpan_supplier(jsonb_build_object(
    'id',k,'nama',nama,'telepon','uji','revisi_metode_bayar',revisi,'metode_bayar',metode))
$$;

create temporary table kotak (k uuid, lain uuid, metode jsonb, revisi bigint, riwayat jsonb);
grant all on kotak to authenticated;
insert into kotak(k,lain,metode) values (md5('p120-a')::uuid,md5('p120-b')::uuid,'[]');
insert into ck.supplier(id,nama,telepon) values
  (md5('p120-a')::uuid,'Pemasok P120','uji'), (md5('p120-b')::uuid,'Pemasok P120 lain','uji');
insert into storage.objects(bucket_id,name,owner_id)
values ('ck-supplier-qris',md5('p120-pgtap')::uuid::text||'/'||md5('p120-foto')::uuid::text||'.jpg',md5('p120-pgtap')::uuid::text);

select ok((select relrowsecurity from pg_class where oid='ck.supplier_metode_bayar'::regclass), 'RLS metode tetap aktif');
select ok((select relrowsecurity from pg_class where oid='ck.supplier_metode_bayar_riwayat'::regclass), 'RLS riwayat tetap aktif');
select ok(not has_table_privilege('authenticated','ck.supplier_metode_bayar','INSERT, UPDATE, DELETE'), 'Tabel menolak tulis langsung');
select ok(not has_function_privilege('authenticated','ck.simpan_metode_supplier(uuid,jsonb,bigint)','EXECUTE'), 'Guard internal bukan RPC publik');
select ok(not has_function_privilege('anon','public.ck_simpan_supplier(jsonb)','EXECUTE'), 'Anon tidak bisa menyimpan');

set local role authenticated;
set local "p120.peran" = 'owner';
do $$ begin perform set_config('request.jwt.claim.sub',md5('p120-pgtap')::uuid::text,true); end $$;
select lives_ok($$ select pg_temp.simpan(k,0,jsonb_build_array(
  jsonb_build_object('jenis','qris','foto_qris',md5('p120-pgtap')::uuid::text||'/'||md5('p120-foto')::uuid::text||'.jpg'),
  '{"jenis":"transfer","penyedia":"Uji","nomor":"Uji","atas_nama":"Uji"}'::jsonb,'{"jenis":"tunai"}'::jsonb)) from kotak $$,
  'Owner bisa menyimpan tiga jenis');
update kotak set revisi=pg_temp.revisi(k), metode=ck_rincian_metode_supplier(jsonb_build_object('supplier',k))->'metode';
select throws_ok(format('select pg_temp.simpan(k,revisi,metode || jsonb_build_object(''jenis'',%L)) from kotak',j),
  'P0001','Pilih jenis metode pembayaran yang belum ada.','Duplikat baru ditolak untuk '||j)
from unnest(array['qris','transfer','tunai']) j;
select throws_ok($$ select pg_temp.simpan(k,revisi,jsonb_set(metode,'{1,jenis}','"tunai"')) from kotak $$,
  'P0001','Pilih jenis metode pembayaran yang belum ada.','Pemindahan ke jenis terisi ditolak');
set local "p120.peran" = 'manager';
select lives_ok($$ select pg_temp.simpan(lain,0,'[{"jenis":"tunai"}]','Pemasok P120 lain') from kotak $$,
  'Manager bisa memakai jenis yang sama di supplier lain');
select throws_ok($$ select pg_temp.simpan(lain,pg_temp.revisi(lain),jsonb_build_array(metode->2),'Pemasok P120 lain') from kotak $$,
  'P0001','Metode pembayaran tidak valid.','ID metode supplier lain ditolak');
set local "p120.peran" = 'purchasing';
select lives_ok($$ select pg_temp.simpan(k,revisi,jsonb_set(metode,'{1,atas_nama}','"Contoh baru"')) from kotak $$,
  'Purchasing bisa memperbarui metode');
select throws_ok($$ select pg_temp.simpan(k,revisi,metode - 2,'Atribut yang harus batal') from kotak $$,
  'P0001','Metode pembayaran sudah berubah. Muat ulang sebelum menyimpan.','Versi lama tidak dapat menimpa atau menghapus metode');
select is((select nama from ck_supplier where id=md5('p120-a')::uuid), 'Pemasok P120', 'Atribut ikut rollback');
set local "p120.peran" = 'finance';
select throws_ok($$ select pg_temp.simpan(k,revisi,metode) from kotak $$,'42501','AKSES_DITOLAK','Finance tidak bisa menyimpan metode');
set local "p120.peran" = 'inventory';
select throws_ok($$ select pg_temp.simpan(k,revisi,metode) from kotak $$,'42501','AKSES_DITOLAK','Inventory tidak bisa menyimpan metode');

reset role;
insert into ck.supplier_metode_bayar(supplier,jenis,diubah_oleh)
values (md5('p120-a')::uuid,'tunai',md5('p120-pgtap')::uuid);
set local role authenticated;
set local "p120.peran" = 'owner';
update kotak set revisi=pg_temp.revisi(k), metode=ck_rincian_metode_supplier(jsonb_build_object('supplier',k))->'metode',
  riwayat=ck_rincian_metode_supplier(jsonb_build_object('supplier',k))->'riwayat';
select lives_ok($$ select ck_simpan_supplier(jsonb_build_object('id',k,'nama','Atribut biasa','telepon','uji')) from kotak $$,
  'Atribut Supplier bisa disimpan tanpa memuat metode');
select lives_ok($$ select pg_temp.simpan(k,revisi,metode) from kotak $$,'Ganda lama dapat dipertahankan');
select throws_ok($$ select pg_temp.simpan(k,revisi,metode || '{"jenis":"tunai"}'::jsonb,'Atribut yang harus batal') from kotak $$,
  'P0001','Pilih jenis metode pembayaran yang belum ada.','Anggota baru dalam kelompok lama ditolak');
select throws_ok($$ select pg_temp.simpan(k,revisi,(metode - 3) || '{"jenis":"tunai"}'::jsonb) from kotak $$,
  'P0001','Pilih jenis metode pembayaran yang belum ada.','Pertukaran anggota lama dengan ID baru ditolak');
select is((select ck_rincian_metode_supplier(jsonb_build_object('supplier',k))->'metode' from kotak),
  (select metode from kotak),'Metode sama setelah penolakan');
select is((select ck_rincian_metode_supplier(jsonb_build_object('supplier',k))->'riwayat' from kotak),
  (select riwayat from kotak),'Riwayat sama setelah penolakan');
select lives_ok($$ select pg_temp.simpan(k,revisi,metode - 2) from kotak $$,'Penghapusan manual satu anggota sah');
select is((select count(*) from kotak cross join lateral jsonb_array_elements(
  ck_rincian_metode_supplier(jsonb_build_object('supplier',k))->'metode') m where m->>'jenis'='tunai'),
  1::bigint,'Tetap ada satu Tunai');
select is((select jsonb_array_length(ck_rincian_metode_supplier(jsonb_build_object('supplier',k))->'riwayat')
  - jsonb_array_length(riwayat) from kotak),1,'Pengurangan ganda hanya menambah satu riwayat');

select * from finish();
rollback;
