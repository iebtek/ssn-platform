begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

insert into public.undangan(alamat,peran)
select 'p14c2-'||r||chr(64)||'example.test',r::public.peran
from unnest(array['owner','manager','purchasing','inventory']) r;
insert into auth.users(id,email,raw_app_meta_data)
select md5('p14c2-'||r)::uuid,'p14c2-'||r||chr(64)||'example.test','{"provider":"google"}'
from unnest(array['owner','manager','purchasing','inventory']) r;
create function pg_temp.pakai(r text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',md5('p14c2-'||r)::uuid::text,true)
$$;
create temp table uji(k uuid, foto text, pb uuid);
grant select,insert,update on uji to authenticated;
set local role authenticated;
select pg_temp.pakai('purchasing');
insert into uji(k,foto) select ck_simpan_supplier('{"nama":"Pemasok termin uji","telepon":"uji"}'),
  auth.uid()::text||'/'||gen_random_uuid()||'.jpg';
select is((select termin_hari from ck_supplier where id=k),1::smallint,'Bawaan termin satu hari') from uji;
insert into storage.objects(bucket_id,name) select 'ck-supplier-qris',foto from uji;
select is(ck_simpan_supplier(jsonb_build_object('id',k,'nama','Pemasok termin uji','telepon','uji','termin_hari',0,
  'revisi_metode_bayar',ck_rincian_metode_supplier(jsonb_build_object('supplier',k))->'revisi','metode_bayar',jsonb_build_array('{"jenis":"tunai"}'::jsonb,
    '{"jenis":"transfer","penyedia":"Bank uji","nomor":"0000","atas_nama":"Supplier uji"}'::jsonb,
    jsonb_build_object('jenis','qris','foto_qris',foto)))),k,'Purchasing menyimpan termin dan metode') from uji;
select is((ck_rincian_metode_supplier(jsonb_build_object('supplier',k))#>>'{metode,0,jenis}'),'qris','QRIS diprioritaskan') from uji;
select is((ck_rincian_metode_supplier(jsonb_build_object('supplier',k))#>>'{metode,1,jenis}'),'transfer','Transfer diikuti Tunai') from uji;
select is(jsonb_array_length(ck_rincian_metode_supplier(jsonb_build_object('supplier',k))->'riwayat'),1,'Riwayat tercatat') from uji;
select throws_ok($$select ck_simpan_supplier(jsonb_build_object('id',k,'nama','Pemasok termin uji','telepon','uji',
  'revisi_metode_bayar',ck_rincian_metode_supplier(jsonb_build_object('supplier',k))->'revisi','metode_bayar','[{"jenis":"transfer"}]'::jsonb)) from uji$$,'P0001','Isi penyedia, nomor, dan atas nama untuk Transfer.','Transfer tak lengkap ditolak');
select throws_ok($$select ck_simpan_supplier(jsonb_build_object('id',k,'nama','Pemasok termin uji','telepon','uji',
  'revisi_metode_bayar',ck_rincian_metode_supplier(jsonb_build_object('supplier',k))->'revisi','metode_bayar','[{"jenis":"qris"}]'::jsonb)) from uji$$,'P0001','Unggah foto QRIS terlebih dahulu.','QRIS tanpa foto ditolak');
select pg_temp.pakai('inventory');
select throws_ok($$select ck_simpan_supplier(jsonb_build_object('id',k,'nama','Pemasok termin uji','telepon','uji','termin_hari',2))
  from uji$$,'42501','AKSES_DITOLAK','Inventory tidak mengubah termin');
select throws_ok($$select ck_rincian_metode_supplier(jsonb_build_object('supplier',k)) from uji$$,
  '42501','AKSES_DITOLAK','Inventory tidak membuka tujuan bayar');
select pg_temp.pakai('manager');
select is(jsonb_array_length(ck_rincian_metode_supplier(jsonb_build_object('supplier',k))->'metode'),3,'Manager membaca metode') from uji;
select is((select count(*) from storage.objects where name=uji.foto and bucket_id='ck-supplier-qris'),1::bigint,'Manager bisa melihat foto terkait') from uji;
reset role;
insert into ck.faktur(nomor,tanggal,status,supplier_id,sumber,dibuat_oleh)
select 'FP-P14C2-DRAF',date '2026-12-07','Draf',k,'Tanpa PO',auth.uid() from uji;
select is((select jatuh_tempo from ck.faktur where nomor='FP-P14C2-DRAF'),null::date,'Draf belum punya jatuh tempo');
update ck.faktur set status='Diterima',tanggal=date '2026-12-08' where nomor='FP-P14C2-DRAF';
select is((select jatuh_tempo from ck.faktur where nomor='FP-P14C2-DRAF'),date '2026-12-08','Tunai jatuh tempo di tanggal final');
update ck.supplier set termin_hari=3 where id=(select k from uji);
insert into ck.faktur(nomor,tanggal,status,supplier_id,sumber,dibuat_oleh)
select 'FP-P14C2-FINAL',date '2026-12-30','Diterima',k,'Tanpa PO',auth.uid() from uji;
select is((select jatuh_tempo from ck.faktur where nomor='FP-P14C2-FINAL'),date '2027-01-02','Termin melintasi akhir tahun');
select is((select jatuh_tempo from ck.faktur where nomor='FP-P14C2-DRAF'),date '2026-12-08','Perubahan termin tidak mengubah Faktur final');
select * from finish();
rollback;
