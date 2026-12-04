begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.faktur_dengan_foto(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare foto text:=auth.uid()::text||'/'||gen_random_uuid()::text||'.png';
begin
  insert into storage.objects(bucket_id,name) values('ck-nota',foto);
  return public.ck_simpan_faktur(data||jsonb_build_object('foto_nota',array[foto]));
end $$;

insert into public.undangan(alamat,peran)
select 'p14a-'||r||chr(64)||'example.test',r from unnest(enum_range(null::public.peran)) r;
insert into auth.users(id,email,raw_app_meta_data)
select md5('p14a-'||r)::uuid,'p14a-'||r||chr(64)||'example.test','{"provider":"google"}'
from unnest(enum_range(null::public.peran)) r;

create function pg_temp.pakai(r text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',md5('p14a-'||r)::uuid::text,true)
$$;

create function pg_temp.matriks(r public.peran) returns setof text language plpgsql as $$
declare
  bahan uuid;
  supplier uuid;
  nota jsonb;
  draf uuid;
  po uuid;
  terima uuid;
  izin boolean:=r<>'inventory';
  harga_awal jsonb;
  bahan_lama jsonb;
  harga_baru jsonb;
  perintah jsonb;
  pembelian constant text:='Aksi pembelian ini hanya dapat dilakukan Owner, Manager, atau Purchasing.';
  harga constant text:='Harga beli hanya dapat diubah Owner, Manager, atau Purchasing.';
begin
  perform pg_temp.pakai('owner');
  harga_awal:=jsonb_build_object('nama','Bahan P14a '||r,'sku','P14A-'||r,'satuan',
    '[{"satuan":"g","konversi_ke_dasar":1,"harga_beli":12},{"satuan":"pak","konversi_ke_dasar":10,"harga_beli":110}]'::jsonb);
  bahan:=ck_simpan_bahan(harga_awal);
  supplier:=ck_simpan_supplier(jsonb_build_object('nama','Pemasok P14a '||r,'telepon','uji'));
  nota:=jsonb_build_object('tanggal','2026-12-03','supplier_id',supplier,'baris',
    jsonb_build_array(jsonb_build_object('bahan_id',bahan,'satuan','g','qty',10,'harga_satuan',12)));
  if not izin then
    draf:=(ck_simpan_po(nota||'{"draf":true}')->>'id')::uuid;
    po:=(ck_simpan_po(nota)->>'id')::uuid;
  end if;

  perform pg_temp.pakai(r::text);
  return next is(peran_saya(),r,r||' mendapat peran');
  return next ok(boleh_buka_ck() and boleh_lihat_harga(),r||' membuka CK dan melihat harga');
  return next is((select harga_beli::numeric from ck_bahan_satuan where bahan_id=bahan and satuan='pak'),110::numeric,r||' melihat harga satuan');

  if izin then
    draf:=(ck_simpan_po(nota||'{"draf":true}')->>'id')::uuid;
    return next is((select status from ck_purchase_order where id=draf),'Draf',r||' membuat PO');
    perform ck_simpan_po(nota||jsonb_build_object('id',draf,'draf',true,'catatan','Uji ubah'));
    return next is((select catatan from ck_purchase_order where id=draf),'Uji ubah',r||' mengubah PO');
    po:=(ck_simpan_po(nota||jsonb_build_object('id',draf))->>'id')::uuid;
    return next is((select status from ck_purchase_order where id=po),'Menunggu',r||' menyimpan PO Final');
    return next is((select peran_pembuat from ck_purchase_order where id=po),r,r||' label pembuat PO');
    return next lives_ok(format('select ck_izin_kirim_po(%L)',jsonb_build_object('id',po)),r||' boleh menyiapkan kirim WA');
    draf:=(ck_simpan_po(nota||'{"draf":true}')->>'id')::uuid;
    return next lives_ok(format('select ck_hapus_po_draf(%L)',jsonb_build_object('id',draf)),r||' menghapus Draf PO');
  else
    return next throws_ok(format('select ck_simpan_po(%L)',nota||'{"draf":true}'),'42501',pembelian,r||' tidak membuat PO');
    return next throws_ok(format('select ck_simpan_po(%L)',nota||jsonb_build_object('id',draf,'draf',true,'catatan','Uji ubah')),
      '42501',pembelian,r||' tidak mengubah Draf PO');
    return next throws_ok(format('select ck_simpan_po(%L)',nota||jsonb_build_object('id',draf)),
      '42501',pembelian,r||' tidak menyimpan PO Final');
    return next throws_ok(format('select ck_izin_kirim_po(%L)',jsonb_build_object('id',po)),
      '42501',pembelian,r||' tidak menyiapkan kirim WA');
    return next throws_ok(format('select ck_hapus_po_draf(%L)',jsonb_build_object('id',draf)),
      '42501',pembelian,r||' tidak menghapus Draf PO');
  end if;
  return next is((select total::numeric from ck_purchase_order where id=po),120::numeric,r||' melihat nilai PO');

  perintah:=jsonb_build_object('tanggal','2026-12-03','supplier_id',supplier,'po_id',po,'baris',
    jsonb_build_array(jsonb_build_object('bahan_id',bahan,'satuan','g','qty_diterima',4,'harga_satuan',15,
      'po_baris_id',(select id from ck_purchase_order_baris where po_id=po))));
  terima:=(pg_temp.faktur_dengan_foto(perintah)->>'id')::uuid;
  return next is((select total::numeric from ck_faktur where id=terima),48::numeric,r||' menerima PO dengan harga PO terkunci');
  return next is((select peran_pembuat from ck_faktur where id=terima),r,r||' label pembuat Faktur');
  return next lives_ok(format('select pg_temp.faktur_dengan_foto(%L)',(perintah-'po_id')||jsonb_build_object('baris',
    jsonb_build_array(jsonb_build_object('bahan_id',bahan,'satuan','g','qty_diterima',1,'harga_satuan',16)))),
    r||' membuat Faktur tanpa PO');
  if izin then
    perform ck_void_faktur(jsonb_build_object('id',terima,'alasan_void','Uji'));
    return next is((select status from ck_faktur where id=terima),'Void',r||' Void Faktur');
    perform ck_void_po(jsonb_build_object('id',po,'alasan_void','Uji'));
    return next is((select status from ck_purchase_order where id=po),'Void',r||' Void PO');
  else
    return next throws_ok(format('select ck_void_faktur(%L)',jsonb_build_object('id',terima,'alasan_void','Uji')),
      '42501',pembelian,r||' tidak Void Faktur');
    return next throws_ok(format('select ck_void_po(%L)',jsonb_build_object('id',po,'alasan_void','Uji')),
      '42501',pembelian,r||' tidak Void PO');
  end if;

  bahan_lama:=harga_awal||jsonb_build_object('id',bahan);
  harga_baru:=jsonb_set(bahan_lama,'{satuan,1,harga_beli}','115');
  if izin then
    perform ck_simpan_bahan(harga_baru);
    return next is((select harga_beli::numeric from ck_bahan_satuan where bahan_id=bahan and satuan='pak'),115::numeric,r||' mengubah harga');
  else
    return next throws_ok(format('select ck_simpan_bahan(%L)',harga_baru),'42501',harga,r||' tidak mengubah harga');
    return next throws_ok(format('select ck_simpan_bahan(%L)',jsonb_set(bahan_lama,'{satuan,1,harga_beli}','null')),
      '42501',harga,r||' tidak mengosongkan harga');
    return next throws_ok(format('select ck_simpan_bahan(%L)',bahan_lama#-'{satuan,1}'),
      '42501',harga,r||' tidak menghapus satuan berharga');
    return next throws_ok(format('select ck_simpan_bahan(%L)',harga_awal||'{"nama":"Bahan baru","sku":"P14A-BARU"}'),
      '42501',harga,r||' tidak mengisi harga bahan baru');
    perform ck_simpan_bahan((bahan_lama#-'{satuan,0,harga_beli}'#-'{satuan,1,harga_beli}')||'{"monitor":true}');
    return next ok((select monitor from ck_bahan where id=bahan),r||' masih mengubah data nonharga');
    return next is((select harga_beli::numeric from ck_bahan_satuan where bahan_id=bahan and satuan='pak'),110::numeric,
      r||' data nonharga tidak mengubah harga');
  end if;
end $$;

set local role authenticated;
select pg_temp.matriks(r) from unnest(array['owner','manager','purchasing','inventory']::public.peran[]) r;
select pg_temp.pakai('owner');
create temp table harga_jual_p14a as select
  ck_simpan_pembeli('{"nama":"Pembeli P14a","telepon":"uji"}') pembeli,
  ck_simpan_bahan('{"nama":"Bahan jual P14a","sku":"P14A-JUAL","bisa_dijual":true,"satuan":[{"satuan":"g","konversi_ke_dasar":1}]}') bahan;
select pg_temp.pakai('purchasing');
select throws_ok($$select ck_simpan_penjualan(jsonb_build_object('tanggal','2026-12-03','pembeli_id',pembeli,
  'baris',jsonb_build_array(jsonb_build_object('jenis_item','bahan','item_id',bahan,'qty',1,'harga',100,'harga_diubah',true))))
  from harga_jual_p14a$$,'P0001','Harga baris hanya bisa diubah Owner atau Manager.',
  'Purchasing mengikuti batas Inventory untuk harga jual nota');
select throws_ok($$select ck_hapus_bahan('{}')$$,'42501','AKSES_DITOLAK','Purchasing tidak mewarisi hak hapus Owner/Manager');
select ok(not has_table_privilege('authenticated','public.ck_bahan_satuan','update'),
  'view publik harga satuan hanya dapat dibaca');
select throws_ok($$update ck.bahan_satuan set harga_beli=1$$,'42501',null,'mutasi langsung tabel ditolak');
select * from finish();
rollback;
