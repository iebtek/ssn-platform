begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.uid(peran text) returns uuid language sql immutable as $$
  select md5('p14b-'||peran)::uuid
$$;
insert into public.undangan(alamat,peran) select 'p14b-'||r||chr(64)||'example.test',r::public.peran
from unnest(array['owner','manager','purchasing','inventory']) r;
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid(r),'p14b-'||r||chr(64)||'example.test','{"provider":"google"}'
from unnest(array['owner','manager','purchasing','inventory']) r;

create function pg_temp.pakai(peran text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',pg_temp.uid(peran)::text,true)::text
$$;
create function pg_temp.foto() returns text language plpgsql security definer set search_path='' as $$
declare jalur text:=auth.uid()::text||'/'||gen_random_uuid()||'.png';
begin
  insert into storage.objects(bucket_id,name) values('ck-nota',jalur);
  return jalur;
end $$;
create function pg_temp.mulai(peran text, k uuid, ulang boolean default false) returns uuid language sql security definer set search_path='' as $$
  select (public.nota_mulai(jsonb_build_object('pelaku',pg_temp.uid(peran),'id',k,'ulang',ulang))->>'upaya')::uuid
$$;
create function pg_temp.hasil(upaya uuid, harga numeric, alasan text) returns boolean
language sql security definer set search_path='' as $$
  select public.nota_selesai(jsonb_build_object('upaya',upaya,'contoh',true,'model','contoh',
    'alasan',$3,'hasil',jsonb_build_object('baris','[]'::jsonb),'kecocokan',jsonb_build_array(
    jsonb_build_object('id',l.id,'hargaNota',harga,'jumlahNota',5))))
  from ck.faktur_baca_nota n join ck.faktur_baris l on l.faktur_id=n.faktur_id where n.id=upaya
$$;

set local role authenticated;
select pg_temp.pakai('owner');
create temp table uji_nota as
select ck_simpan_bahan('{"nama":"Kencur P14b","sku":"P14B-K","satuan":[{"satuan":"kg","konversi_ke_dasar":1}]}')::uuid bahan,
  ck_simpan_supplier('{"nama":"Pemasok P14b","telepon":"uji"}')::uuid supplier;
alter table uji_nota add column po uuid, add column baris_po uuid, add column payload jsonb, add column faktur uuid, add column upaya uuid;
update uji_nota set po=(ck_simpan_po(jsonb_build_object('tanggal','2026-12-04','supplier_id',supplier,'baris',
  jsonb_build_array(jsonb_build_object('bahan_id',bahan,'satuan','kg','qty',40,'harga_satuan',40000))))->>'id')::uuid;
update uji_nota set baris_po=(select id from ck_purchase_order_baris where po_id=po);
update uji_nota set payload=jsonb_build_object('tanggal','2026-12-04','supplier_id',supplier,'po_id',po,'baris',
  jsonb_build_array(jsonb_build_object('bahan_id',bahan,'satuan','kg','qty_diterima',5,'po_baris_id',baris_po,'harga_satuan',1,'nominal',1)));
select pg_temp.pakai('inventory');
select throws_ok('select ck_simpan_faktur(payload) from uji_nota','P0001',
  'Tambahkan minimal 1 foto nota supplier sebelum Simpan Final.','Foto wajib melalui RPC');
select throws_ok($$select ck_simpan_faktur(payload||'{"foto_nota":["tidak-ada"]}') from uji_nota$$,'P0001',
  'Foto nota tidak tersedia.','Nama objek saja tidak cukup');
select throws_ok($$select ck_simpan_faktur(payload||jsonb_build_object('foto_nota',
  array['a','b','c','d','e','f'])) from uji_nota$$,'P0001','Maksimal 5 foto nota supplier.','Batas foto diperiksa sebelum Final');
update uji_nota set faktur=(ck_simpan_faktur(payload||jsonb_build_object('foto_nota',array[pg_temp.foto()]))->>'id')::uuid;
select is((select status_bayar from ck_faktur where id=faktur),'menunggu_baca','Final masuk antrian baca') from uji_nota;
select is((select saldo::numeric from ck_stok_saldo where item_id=bahan),5::numeric,'Stok langsung masuk') from uji_nota;
select is((select harga_satuan::numeric from ck_faktur_baris where faktur_id=faktur),40000::numeric,'Harga yang dikirim klien diabaikan') from uji_nota;
update uji_nota set upaya=pg_temp.mulai('inventory',faktur);
select is(pg_temp.mulai('inventory',faktur),null::uuid,'Dua pemanggilan tidak mendaftarkan pekerjaan yang sama') from uji_nota;
select ok(pg_temp.hasil(upaya,45000,'Harga beda'),'Pembacaan berhasil direkam') from uji_nota;
select is((select status_bayar from ck_faktur where id=faktur),'perlu_cek','Selisih harga perlu ditinjau') from uji_nota;
select throws_ok($$select public.nota_selesai('{}')$$,'42501',null,'Klien tidak dapat menulis hasil AI');
select throws_ok($$select public.nota_mulai('{}')$$,'42501',null,'Klien tidak dapat membuat klaim tanpa Edge');
select throws_ok($$select ck_rincian_cek_nota(jsonb_build_object('id',faktur)) from uji_nota$$,'42501',
  'Aksi pembelian ini hanya dapat dilakukan Owner, Manager, atau Purchasing.','Inventory tidak membuka layar harga');

create function pg_temp.putusan(mode text,harga numeric, alasan text) returns void language sql as $$
  select ck_putuskan_harga_nota(jsonb_build_object('id',faktur,'upaya',upaya,'keputusan',mode,'alasan',alasan,
    'harga',jsonb_build_object((select id::text from ck_faktur_baris where faktur_id=faktur),harga))) from uji_nota
$$;
select throws_ok($$select pg_temp.putusan('setujui',null,null)$$,'42501',
  'Aksi pembelian ini hanya dapat dilakukan Owner, Manager, atau Purchasing.','Inventory tidak setujui');
select throws_ok($$select pg_temp.putusan('ubah',45000,null)$$,'42501',
  'Aksi pembelian ini hanya dapat dilakukan Owner, Manager, atau Purchasing.','Inventory tidak ubah harga');
select throws_ok($$select pg_temp.mulai('inventory',faktur,true) from uji_nota$$,'42501',
  'Aksi pembelian ini hanya dapat dilakukan Owner, Manager, atau Purchasing.','Inventory tidak baca ulang');

select pg_temp.pakai('purchasing');
select ok((ck_rincian_cek_nota(jsonb_build_object('id',faktur))->>'contoh')::boolean,'Rincian menandai mode Contoh') from uji_nota;
select throws_ok($$select pg_temp.putusan('ubah',46000,null)$$,'P0001',
  'Isi alasan jika harga berbeda dari nota.','Alasan wajib untuk koreksi manual');
select lives_ok($$select pg_temp.putusan('ubah',45000,null)$$,'Purchasing memilih harga nota');
select is((select status_bayar from ck_faktur where id=faktur),'siap_bayar','Koreksi membuat Faktur siap bayar') from uji_nota;
select is((select total::numeric from ck_faktur where id=faktur),225000::numeric,'Total Faktur memakai harga yang disetujui') from uji_nota;
select is((select saldo::numeric from ck_stok_saldo where item_id=bahan),5::numeric,'Koreksi harga tidak mengubah stok') from uji_nota;
select is((select harga_modal::numeric from ck_stok_saldo where item_id=bahan),45000::numeric,'Putar ulang menghitung harga modal baru') from uji_nota;
reset role;
select is((select harga_faktur_per_dasar::numeric from ck.riwayat_harga_bahan where faktur_id=faktur),45000::numeric,'Riwayat harga ikut terkoreksi') from uji_nota;
select is((select count(*) from ck.faktur_cek_harga where faktur_id=faktur and keputusan='ubah' and perubahan->0->>'lama'='40000'),1::bigint,
  'Koreksi tercatat bersama harga lama') from uji_nota;

set local role authenticated;
create function pg_temp.matriks(peran text) returns setof text language plpgsql as $$
begin
  perform pg_temp.pakai(peran);
  update uji_nota set faktur=(ck_simpan_faktur(payload||jsonb_build_object('foto_nota',array[pg_temp.foto()]))->>'id')::uuid;
  update uji_nota set upaya=pg_temp.mulai(peran,faktur);
  perform pg_temp.hasil(upaya,null,'Nota belum terbaca') from uji_nota;
  update uji_nota set upaya=pg_temp.mulai(peran,faktur,true);
  return next ok((select upaya is not null from uji_nota),peran||' boleh baca ulang');
  perform pg_temp.hasil(upaya,45000,'Harga beda') from uji_nota;
  perform pg_temp.putusan('setujui',null,null);
  return next is((select f.total::numeric from ck_faktur f,uji_nota u where f.id=u.faktur),200000::numeric,peran||' Setujui tidak mengubah harga');

  update uji_nota set faktur=(ck_simpan_faktur(payload||jsonb_build_object('foto_nota',array[pg_temp.foto()]))->>'id')::uuid;
  update uji_nota set upaya=pg_temp.mulai(peran,faktur);
  perform pg_temp.hasil(upaya,45000,'Harga beda') from uji_nota;
  perform pg_temp.putusan('ubah',44000,'Harga dikonfirmasi ke pemasok');
  return next is((select f.total::numeric from ck_faktur f,uji_nota u where f.id=u.faktur),220000::numeric,peran||' menyimpan koreksi dengan alasan');
end $$;
select pg_temp.matriks(r) from unnest(array['owner','manager','purchasing']) r;
select pg_temp.pakai('purchasing');
update uji_nota set faktur=(ck_simpan_faktur(payload||jsonb_build_object('foto_nota',array[pg_temp.foto()]))->>'id')::uuid;
update uji_nota set upaya=pg_temp.mulai('purchasing',faktur);
select pg_temp.hasil(upaya,40000,null) from uji_nota;
select is((select status_bayar from ck_faktur where id=faktur),'siap_bayar','Cocok otomatis siap dibayar') from uji_nota;
reset role;
select is((select count(*) from ck.faktur_cek_harga
  where keputusan='setujui' and perubahan->0->>'lama'='40000' and perubahan->0->>'baru'='40000'),
  3::bigint,'Setujui mencatat harga tetap per baris untuk ketiga peran');

create function pg_temp.hasil_p14y(upaya uuid, penyebab text) returns boolean
language sql security definer set search_path='' as $$
  select public.nota_selesai(jsonb_build_object('upaya',$1,'penyebab',$2,'model','uji',
    'hasil',jsonb_build_object('yakin',0.3),
    'kecocokan',jsonb_build_array(jsonb_build_object('id',l.id,'hargaNota',40000,'jumlahNota',5))))
  from ck.faktur_baca_nota n join ck.faktur_baris l on l.faktur_id=n.faktur_id where n.id=$1
$$;
set local role authenticated;
select pg_temp.pakai('purchasing');
update uji_nota set faktur=(ck_simpan_faktur(jsonb_build_object('tanggal',payload->>'tanggal',
  'supplier_id',supplier,'foto_nota',array[pg_temp.foto()],
  'baris',jsonb_build_array(jsonb_build_object('bahan_id',bahan,'satuan','kg','qty',5,'harga_satuan',40000))))->>'id')::uuid;
update uji_nota set upaya=pg_temp.mulai('purchasing',faktur);
select ok(pg_temp.hasil_p14y(upaya,'yakin_rendah'),'Hasil kurang yakin tersimpan') from uji_nota;
select is((select status_bayar from ck_faktur where id=faktur),'perlu_cek','Angka cocok tetapi kurang yakin wajib diperiksa') from uji_nota;
select is(ck_rincian_cek_nota(jsonb_build_object('id',faktur))->>'penyebab','yakin_rendah','Rincian menyertakan penyebab') from uji_nota;
select is(ck_rincian_cek_nota(jsonb_build_object('id',faktur))#>>'{baris,0,nota,hargaNota}','40000','Angka tetap tersedia') from uji_nota;
update uji_nota set upaya=pg_temp.mulai('purchasing',faktur,true);
select ok(upaya is not null,'Purchasing bisa membaca ulang hasil kurang yakin') from uji_nota;
select ok(pg_temp.hasil_p14y(upaya,'ai_ditolak'),'Penyebab gagal tersimpan') from uji_nota;
select is(ck_rincian_cek_nota(jsonb_build_object('id',faktur))->>'penyebab','ai_ditolak','Rincian menampilkan penyebab terbaru') from uji_nota;
reset role;

update ck.bahan set status='nonaktif' where id=(select bahan from uji_nota);
set local role authenticated;
select pg_temp.pakai('purchasing');
select is((select bahan_aktif from ck_purchase_order_baris where id=baris_po),false,
  'PO lama menampilkan status bahan nonaktif') from uji_nota;
select is((select nama_bahan::text from ck_purchase_order_baris where id=baris_po),'Kencur P14b',
  'PO lama tetap mengembalikan nama bahan') from uji_nota;
create function pg_temp.galat_bahan(pakai_faktur boolean) returns text language plpgsql as $$
declare p jsonb; rincian text;
begin
  select payload||'{"draf":true}' into p from uji_nota;
  if pakai_faktur then perform ck_simpan_faktur(p); else perform ck_simpan_po(p-'po_id'); end if;
  return null;
exception when raise_exception then
  get stacked diagnostics rincian = PG_EXCEPTION_DETAIL;
  return sqlerrm||':'||(rincian::jsonb->>'nama');
end $$;
select is(pg_temp.galat_bahan(false),'BARANG_TIDAK_AKTIF:Kencur P14b','RPC PO menyebut bahan yang ditolak');
select pg_temp.pakai('inventory');
select is(pg_temp.galat_bahan(true),'BARANG_TIDAK_AKTIF:Kencur P14b','RPC Faktur dari PO menyebut bahan yang ditolak');
reset role;
update ck.bahan set dihapus_pada=now() where id=(select bahan from uji_nota);
set local role authenticated;
select is((select nama_bahan::text from ck_purchase_order_baris where id=baris_po),'Kencur P14b',
  'PO lama menyimpan nama bahan yang dihapus lunak') from uji_nota;
select is(pg_temp.galat_bahan(true),'BARANG_TIDAK_AKTIF:Kencur P14b','RPC juga menyebut bahan yang dihapus lunak');
select * from finish();
rollback;
