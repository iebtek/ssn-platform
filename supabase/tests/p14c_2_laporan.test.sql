begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(12);

create function pg_temp.uid(p text) returns uuid language sql immutable as $$
  select md5('p14c2-laporan-'||p)::uuid
$$;
insert into public.undangan(alamat,peran)
select 'laporan-'||p||chr(64)||'example.test',p::public.peran
from unnest(array['owner','manager','finance','purchasing','inventory']) p;
insert into auth.users(id,email,raw_app_meta_data,raw_user_meta_data)
select pg_temp.uid(p),'laporan-'||p||chr(64)||'example.test','{"provider":"google"}','{"full_name":"Pengguna contoh"}'
from unnest(array['owner','manager','finance','purchasing','inventory']) p;
create function pg_temp.pakai(p text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',pg_temp.uid(p)::text,true)
$$;
select pg_temp.pakai('owner');

insert into ck.supplier(id,nama,telepon)
values (pg_temp.uid('supplier'),'Supplier contoh Laporan','uji');
insert into ck.faktur(id,nomor,tanggal,status,supplier_id,sumber,dibuat_oleh,status_bayar,total)
values (pg_temp.uid('faktur'),'FP-UJI-LAPORAN',current_date,'Diterima',pg_temp.uid('supplier'),'Tanpa PO',
  pg_temp.uid('finance'),'siap_bayar',42000);
insert into storage.objects(bucket_id,name)
values ('fin-bukti-bayar',pg_temp.uid('finance')||'/'||pg_temp.uid('bukti')||'.pdf'),
       ('fin-bukti-bayar',pg_temp.uid('finance')||'/'||pg_temp.uid('lain')||'.pdf');

set local role authenticated;
select pg_temp.pakai('finance');
select lives_ok($$select fin_bayar_faktur(jsonb_build_object(
  'faktur',jsonb_build_array(pg_temp.uid('faktur')),
  'tanggal',(now() at time zone 'Asia/Jakarta')::date,'metode','qris','akun_wallet','contoh-c',
  'bukti',pg_temp.uid('finance')||'/'||pg_temp.uid('bukti')||'.pdf','total',42000))$$,
  'Finance menyimpan QRIS untuk Faktur contoh');
select ok(fin_laporan_pembayaran() @> '[{"faktur":["FP-UJI-LAPORAN"],"metode":"qris","peran":"finance","nama_pembayar":"Pengguna contoh","total":42000}]',
  'Laporan menunjukkan metode aktual dan peran pembayar');
select pg_temp.pakai('owner');
select lives_ok('select fin_laporan_pembayaran()', 'Owner boleh membaca');
select pg_temp.pakai('manager');
select lives_ok('select fin_laporan_pembayaran()', 'Manager boleh membaca');
select pg_temp.pakai('purchasing');
select ok(fin_laporan_pembayaran() @> '[{"supplier":"Supplier contoh Laporan","status_wallet":"belum_tercatat"}]',
  'Purchasing boleh membaca pembayaran');
select is((select count(*) from storage.objects where bucket_id='fin-bukti-bayar'
  and split_part(name,'/',1)=pg_temp.uid('finance')::text),1::bigint,
  'Purchasing hanya melihat bukti yang sudah dipakai');
select throws_ok($$select fin_bayar_faktur('{}')$$,'42501','AKSES_DITOLAK','Purchasing tidak boleh membayar');
select throws_ok($$insert into storage.objects(bucket_id,name) values
  ('fin-bukti-bayar',pg_temp.uid('purchasing')||'/'||pg_temp.uid('bukti')||'.pdf')$$,
  '42501',null,'Purchasing tidak boleh mengunggah bukti');
select pg_temp.pakai('inventory');
select throws_ok($$select fin_laporan_pembayaran()$$,'42501','AKSES_DITOLAK','Inventory dilarang membaca Laporan');
select throws_ok($$select * from fin.pembayaran$$,'42501',null,'Inventory dilarang membaca tabel pembayaran');
select is((select count(*) from storage.objects where bucket_id='fin-bukti-bayar'
  and name=pg_temp.uid('finance')||'/'||pg_temp.uid('lain')||'.pdf'),0::bigint,
  'Izin bukti detail Faktur tidak membuka lampiran yang belum terkait pembayaran');
reset role;
select is((select id from fin.akun_bayar() limit 1),'contoh-c','Akun yang terakhir dipakai diurutkan paling awal');
select * from finish();
rollback;
