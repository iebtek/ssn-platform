begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(8);

create function pg_temp.uid(nama text) returns uuid language sql immutable as $$
  select md5('p103-'||nama)::uuid
$$;
insert into public.undangan(alamat,peran)
select 'p103-'||p||chr(64)||'example.test',p::public.peran
from unnest(array['owner','manager','finance','purchasing','inventory','hrd','logistik']) p;
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid(p),'p103-'||p||chr(64)||'example.test','{"provider":"google"}'
from unnest(array['owner','manager','finance','purchasing','inventory','hrd','logistik']) p;
create function pg_temp.pakai(p text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',pg_temp.uid(p)::text,true)
$$;
select pg_temp.pakai('finance');

insert into ck.supplier(id,nama,telepon)
values (pg_temp.uid('supplier'),'Supplier Uji P103','uji');
insert into ck.faktur(id,nomor,tanggal,status,supplier_id,sumber,dibuat_oleh,status_bayar,total)
select pg_temp.uid(nomor),nomor,current_date,'Diterima',pg_temp.uid('supplier'),'Tanpa PO',
  pg_temp.uid('finance'),'siap_bayar',42000
from unnest(array['FP-P103-03','FP-P103-01','FP-P103-02']) nomor;
insert into fin.pembayaran(id,nomor,supplier_id,tanggal,total,metode,akun_wallet,kategori_wallet,catatan,bukti,dibuat_oleh)
values (pg_temp.uid('bayar-1'),'BYR-P103-01',pg_temp.uid('supplier'),current_date,42000,'tunai','contoh','contoh','uji','bukti-1.pdf',pg_temp.uid('finance')),
  (pg_temp.uid('bayar-2'),'BYR-P103-02',pg_temp.uid('supplier'),current_date,84000,'tunai','contoh','contoh','uji','bukti-2.pdf',pg_temp.uid('finance'));
insert into fin.pembayaran_faktur(pembayaran_id,faktur_id,nilai)
values (pg_temp.uid('bayar-1'),pg_temp.uid('FP-P103-03'),42000),
  (pg_temp.uid('bayar-2'),pg_temp.uid('FP-P103-02'),42000),
  (pg_temp.uid('bayar-2'),pg_temp.uid('FP-P103-01'),42000);

create function pg_temp.laporan(nomor text) returns jsonb language sql stable as $$
  select baris from jsonb_array_elements(fin_laporan_pembayaran()) baris where baris->>'nomor'=laporan.nomor
$$;
create function pg_temp.faktur(nomor text) returns jsonb language sql stable as $$
  select jsonb_build_object('id',pg_temp.uid(nomor),'nomor',nomor)
$$;

set local role authenticated;
select is(pg_temp.laporan('BYR-P103-01')->'faktur_rincian',jsonb_build_array(pg_temp.faktur('FP-P103-03')),
  'Finance menerima ID dan nomor satu Faktur');
select is(pg_temp.laporan('BYR-P103-02')->'faktur_rincian',
  jsonb_build_array(pg_temp.faktur('FP-P103-01'),pg_temp.faktur('FP-P103-02')),
  'Faktur dalam satu pembayaran terurut dan ID cocok dengan nomornya');
select is(pg_temp.laporan('BYR-P103-02')->'faktur','["FP-P103-01","FP-P103-02"]'::jsonb,
  'Bentuk daftar nomor Faktur lama tetap kompatibel');
select pg_temp.pakai('owner');
select ok(pg_temp.laporan('BYR-P103-02')->'faktur_rincian' @> jsonb_build_array(pg_temp.faktur('FP-P103-01')),
  'Owner boleh membaca rincian Faktur lewat laporan');
select pg_temp.pakai('manager');
select ok(pg_temp.laporan('BYR-P103-02')->'faktur_rincian' @> jsonb_build_array(pg_temp.faktur('FP-P103-01')),
  'Manager boleh membaca rincian Faktur lewat laporan');
select pg_temp.pakai('purchasing');
select ok(pg_temp.laporan('BYR-P103-02')->'faktur_rincian' @> jsonb_build_array(pg_temp.faktur('FP-P103-01'))
  and exists(select from public.ck_faktur where id=pg_temp.uid('FP-P103-01')),
  'Purchasing boleh membaca laporan dan rincian Faktur yang ditautkan');
select pg_temp.pakai('inventory');
select throws_ok('select fin_laporan_pembayaran()','42501','AKSES_DITOLAK','Inventory tetap ditolak oleh laporan');
select pg_temp.pakai('hrd');
select throws_ok('select fin_laporan_pembayaran()','42501','AKSES_DITOLAK','HRD tetap ditolak oleh laporan');
select * from finish();
rollback;
