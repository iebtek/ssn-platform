begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;

select plan(5);
create function pg_temp.id(n text) returns uuid language sql immutable
as $$ select md5('p11e-peran:'||n)::uuid $$;

insert into public.undangan(alamat,peran)
select 'p11e-peran-'||r||chr(64)||'example.test',r
from unnest(array['owner','inventory','hrd']::public.peran[]) r;
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.id(r),'p11e-peran-'||r||chr(64)||'example.test','{"provider":"google"}'
from unnest(array['owner','inventory','hrd']) r;
insert into ck.pembeli(id,nama,telepon) values(pg_temp.id('pembeli'),'Pembeli Uji Peran','uji');

insert into ck.penjualan(id,nomor,tanggal,pembeli_id,status,dibuat_oleh,peran_pembuat)
values(pg_temp.id('lama'),'P11E-PERAN-LAMA','2026-12-01',pg_temp.id('pembeli'),'Draf',pg_temp.id('inventory'),null);
create temp table hasil(id uuid);
grant select,insert on hasil to authenticated;

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.id('inventory')::text,true);
insert into hasil
select (ck_simpan_penjualan(jsonb_build_object('tanggal','2026-12-01','pembeli_id',pg_temp.id('pembeli')))->>'id')::uuid;
select is((select peran_pembuat::text from ck_penjualan where id=(select id from hasil)),
  'inventory','RPC membekukan peran Inventory saat membuat Nota');
select is((select peran_pembuat::text from ck_penjualan where id=pg_temp.id('lama')),
  'inventory','Nota lama memakai peran yang dapat ditelusuri');
select set_config('request.jwt.claim.sub',pg_temp.id('owner')::text,true);
update public.undangan set peran='manager' where alamat='p11e-peran-inventory'||chr(64)||'example.test';
select ck_simpan_penjualan(jsonb_build_object('id',(select id from hasil),'catatan','Uji ubah dari Owner'));
select is((select peran_pembuat::text from ck_penjualan where id=(select id from hasil)),
  'inventory','Perubahan peran atau penyunting lain tidak mengubah peran pembuat');
select set_config('request.jwt.claim.sub',pg_temp.id('hrd')::text,true);
select is((select count(*) from ck_penjualan where id=(select id from hasil)),
  0::bigint,'Akun luar CK tidak dapat membaca peran pembuat dari Nota');
reset role;
select ok(not has_table_privilege('anon','public.ck_penjualan','SELECT'),'Anon tetap tidak memiliki hak baca view');

select * from finish();
rollback;
