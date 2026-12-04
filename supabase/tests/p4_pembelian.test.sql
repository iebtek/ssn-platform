begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(19);

create function pg_temp.faktur_dengan_foto(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare foto text:=auth.uid()::text||'/'||gen_random_uuid()::text||'.png';
begin
  insert into storage.objects(bucket_id,name) values('ck-nota',foto);
  return public.ck_simpan_faktur(data||jsonb_build_object('foto_nota',array[foto]));
end $$;

insert into public.undangan(alamat,peran)
select 'p4-tap-'||r||chr(64)||'example.test',r
from unnest(array['owner','manager','inventory','logistik','purchasing']::public.peran[]) r;
insert into auth.users(id,email,raw_app_meta_data)
select md5('p4-tap-'||r)::uuid,'p4-tap-'||r||chr(64)||'example.test','{"provider":"google"}'
from unnest(array['owner','manager','inventory','logistik','purchasing']::public.peran[]) r;

set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p4-tap-owner')::uuid::text,true);
select ck_impor_awal('{
  "bahan":[{"nama":"Bahan P4 TAP","kategori":"Kategori P4 TAP","satuan":[{"satuan":"g","konversi_ke_dasar":"1"}]}],
  "produk":[],
  "supplier":[{"nama":"Pemasok P4 TAP"}]
}');
create temp table payload as
select jsonb_build_object('tanggal','2040-01-04','draf',true,'supplier_id',s.id,'baris',
  jsonb_build_array(jsonb_build_object('bahan_id',b.id,'satuan','g','qty',2,'harga_satuan',100))) d
from ck_supplier s cross join ck_bahan b
where s.nama='Pemasok P4 TAP' and b.nama='Bahan P4 TAP';
create temp table dokumen(jenis text primary key, d jsonb);
insert into dokumen select 'PO',ck_simpan_po(d) from payload;
insert into dokumen select 'FP',ck_simpan_faktur(d||'{"nomor_supplier":"  FAK-42  "}') from payload;

select is((select nomor_supplier::text from ck_faktur where id=(select (d->>'id')::uuid from dokumen where jenis='FP')),
  'FAK-42','nomor supplier tersimpan di view');
select throws_ok($$select ck_simpan_faktur(d||jsonb_build_object('nomor_supplier',repeat('x',51))) from payload$$,
  'P0001','NOMOR_SUPPLIER_TERLALU_PANJANG','nomor supplier dibatasi 50 karakter');
select ck_simpan_faktur(p.d||jsonb_build_object('id',k.d->>'id')) from payload p,dokumen k where k.jenis='FP';
select is((select nomor_supplier::text from ck_faktur where id=(select (d->>'id')::uuid from dokumen where jenis='FP')),
  'FAK-42','pemanggil lama mempertahankan nomor supplier');
select ck_simpan_faktur(p.d||jsonb_build_object('id',k.d->>'id','nomor_supplier','')) from payload p,dokumen k where k.jenis='FP';
select is((select nomor_supplier::text from ck_faktur where id=(select (d->>'id')::uuid from dokumen where jenis='FP')),
  null,'nomor supplier bisa dikosongkan');

select set_config('request.jwt.claim.sub',md5('p4-tap-logistik')::uuid::text,true);
select throws_ok($$select ck_hapus_po_draf(d) from dokumen where jenis='PO'$$,
  '42501','AKSES_DITOLAK','Logistik tidak bisa menghapus draf');
select is_empty($$select nomor_supplier from ck_faktur$$,'Logistik tidak dapat membaca view faktur');

select set_config('request.jwt.claim.sub',md5('p4-tap-purchasing')::uuid::text,true);
select throws_ok($$select ck_void_po(d||'{"alasan_void":"Uji"}') from dokumen where jenis='PO'$$,
  'P0001','DOKUMEN_TERKUNCI','Void PO draf ditolak');
select throws_ok($$select ck_void_faktur(d||'{"alasan_void":"Uji"}') from dokumen where jenis='FP'$$,
  'P0001','DOKUMEN_TERKUNCI','Void faktur draf ditolak');
select lives_ok($$select ck_hapus_po_draf(d) from dokumen where jenis='PO'$$,'Purchasing dapat menghapus PO draf');
select set_config('request.jwt.claim.sub',md5('p4-tap-inventory')::uuid::text,true);
select lives_ok($$select ck_hapus_faktur_draf(d) from dokumen where jenis='FP'$$,'Inventory dapat menghapus faktur draf');
select is_empty($$select id from ck_purchase_order where id=(select (d->>'id')::uuid from dokumen where jenis='PO')$$,'kepala PO terhapus');
select is_empty($$select id from ck_purchase_order_baris where po_id=(select (d->>'id')::uuid from dokumen where jenis='PO')$$,'baris PO terhapus');
select is_empty($$select id from ck_faktur where id=(select (d->>'id')::uuid from dokumen where jenis='FP')$$,'kepala faktur terhapus');
select is_empty($$select id from ck_faktur_baris where faktur_id=(select (d->>'id')::uuid from dokumen where jenis='FP')$$,'baris faktur terhapus');
select is_empty($$select id from ck_riwayat_status where dokumen_id in (select (d->>'id')::uuid from dokumen)$$,'riwayat dua draf terhapus');

select set_config('request.jwt.claim.sub',md5('p4-tap-purchasing')::uuid::text,true);
insert into dokumen select 'PO-final',ck_simpan_po(d||'{"draf":false}') from payload;
insert into dokumen select 'FP-final',pg_temp.faktur_dengan_foto(d||'{"draf":false,"nomor_supplier":"FAK-FINAL"}') from payload;
select isnt((select d->>'nomor' from dokumen where jenis='PO-final'),(select d->>'nomor' from dokumen where jenis='PO'),'nomor PO tidak dipakai ulang');
select isnt((select d->>'nomor' from dokumen where jenis='FP-final'),(select d->>'nomor' from dokumen where jenis='FP'),'nomor faktur tidak dipakai ulang');
select throws_ok($$select ck_hapus_po_draf(d) from dokumen where jenis='PO-final'$$,
  'P0001','DOKUMEN_TERKUNCI','PO final tidak bisa dihapus');
select throws_ok($$select ck_hapus_faktur_draf(d) from dokumen where jenis='FP-final'$$,
  'P0001','DOKUMEN_TERKUNCI','faktur final tidak bisa dihapus');

select * from finish();
rollback;
