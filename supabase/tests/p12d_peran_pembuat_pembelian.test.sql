begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(8);

create function pg_temp.id(n text) returns uuid language sql immutable
as $$ select md5('p12d-peran:'||n)::uuid $$;

insert into public.undangan(alamat,peran)
select 'p12d-peran-'||r||chr(64)||'example.test',r
from unnest(array['owner','inventory','manager','logistik','purchasing']::public.peran[]) r;
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.id(r),'p12d-peran-'||r||chr(64)||'example.test','{"provider":"google"}'
from unnest(array['owner','inventory','manager','logistik','purchasing']) r;
insert into ck.supplier(id,nama) values(pg_temp.id('supplier'),'Supplier Uji P12d');
insert into ck.purchase_order(id,nomor,tanggal,status,supplier_id,dibuat_oleh,peran_pembuat)
values(pg_temp.id('po-lama'),'P12D-PO-LAMA','2026-12-02','Draf',pg_temp.id('supplier'),pg_temp.id('inventory'),null);
insert into ck.faktur(id,nomor,tanggal,status,supplier_id,sumber,dibuat_oleh,peran_pembuat)
values(pg_temp.id('fp-lama'),'P12D-FP-LAMA','2026-12-02','Draf',pg_temp.id('supplier'),'Tanpa PO',pg_temp.id('manager'),null);

create function pg_temp.payload() returns jsonb language sql immutable
as $$ select jsonb_build_object('tanggal','2026-12-02','draf',true,'supplier_id',pg_temp.id('supplier'),'baris','[]'::jsonb) $$;
create temp table hasil(jenis text, id uuid);
grant select,insert on hasil to authenticated;

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.id('purchasing')::text,true);
insert into hasil select 'PO',(ck_simpan_po(pg_temp.payload())->>'id')::uuid;
select set_config('request.jwt.claim.sub',pg_temp.id('manager')::text,true);
insert into hasil select 'FP',(ck_simpan_faktur(pg_temp.payload())->>'id')::uuid;

select is((select peran_pembuat::text from ck_purchase_order where id=(select id from hasil where jenis='PO')),
  'purchasing','PO menyimpan peran pembuat saat pertama disimpan');
select is((select peran_pembuat::text from ck_faktur where id=(select id from hasil where jenis='FP')),
  'manager','Faktur menyimpan peran pembuat saat pertama disimpan');
select is((select peran_pembuat::text from ck_purchase_order where id=pg_temp.id('po-lama')),
  null,'PO lama tidak menebak peran pembuat');
select is((select peran_pembuat::text from ck_faktur where id=pg_temp.id('fp-lama')),
  null,'Faktur lama tidak menebak peran pembuat');

select set_config('request.jwt.claim.sub',pg_temp.id('owner')::text,true);
update public.undangan set peran='manager' where alamat='p12d-peran-purchasing'||chr(64)||'example.test';
update public.undangan set peran='inventory' where alamat='p12d-peran-manager'||chr(64)||'example.test';
select ck_simpan_po(pg_temp.payload()||jsonb_build_object('id',id,'catatan','Diedit Owner')) from hasil where jenis='PO';
select ck_simpan_faktur(pg_temp.payload()||jsonb_build_object('id',id,'catatan','Diedit Owner')) from hasil where jenis='FP';
select is((select peran_pembuat::text from ck_purchase_order where id=(select id from hasil where jenis='PO')),
  'purchasing','Peran pembuat PO tetap setelah perubahan peran dan edit');
select is((select peran_pembuat::text from ck_faktur where id=(select id from hasil where jenis='FP')),
  'manager','Peran pembuat Faktur tetap setelah perubahan peran dan edit');

select set_config('request.jwt.claim.sub',pg_temp.id('logistik')::text,true);
select is_empty($$select peran_pembuat from ck_purchase_order$$,'Logistik tetap tidak dapat membaca PO');
select is_empty($$select peran_pembuat from ck_faktur$$,'Logistik tetap tidak dapat membaca Faktur');

select * from finish();
rollback;
