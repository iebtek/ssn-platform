begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(9);

insert into public.undangan(alamat, peran)
values ('qa-c1-tap' || chr(64) || 'example.test', 'owner');
insert into auth.users(id, email, raw_app_meta_data)
values (md5('qa-c1-tap')::uuid, 'qa-c1-tap' || chr(64) || 'example.test', '{"provider":"google"}');
set local role authenticated;
select set_config('request.jwt.claim.sub', md5('qa-c1-tap')::uuid::text, true);

create temp table induk_uji as select
  ck_simpan_bahan('{"nama":"[C#1] Bahan TAP","sku":"C1-TAP",
    "satuan":[{"satuan":"g","sku":"C1-TAP-G","konversi_ke_dasar":1},
    {"satuan":"pak","sku":"C1-TAP-P","konversi_ke_dasar":25}]}') bahan,
  ck_simpan_supplier('{"nama":"[C#1] Supplier TAP","telepon":"Fiktif"}') supplier;

select throws_ok($$select ck_simpan_bahan('{"nama":"[C#1] Kembar","sku":"C1-TAP-P",
  "satuan":[{"satuan":"g","konversi_ke_dasar":1}]}')$$,
  'P0001','SKU_KEMBAR','SKU satuan cadangan tidak bisa menjadi SKU bahan lain');
select throws_ok($$select ck_simpan_bahan('{"nama":"[C#1] Kembar","sku":"C1-TAP-2",
  "satuan":[{"satuan":"g","sku":"C1-TAP","konversi_ke_dasar":1}]}')$$,
  'P0001','SKU_KEMBAR','SKU bahan tidak bisa menjadi SKU satuan bahan lain');
select throws_ok($$select ck_simpan_bahan('{"nama":"[C#1] Kembar","sku":"C1-TAP-2",
  "satuan":[{"satuan":"g","sku":"C1-TAP-G","konversi_ke_dasar":1}]}')$$,
  'P0001','SKU_KEMBAR','SKU satuan dasar tidak bisa dipakai ulang');
select throws_ok($$select ck_simpan_supplier('{"nama":" [C#1] SUPPLIER TAP ","telepon":"Fiktif"}')$$,
  'P0001','SUPPLIER_KEMBAR','nama supplier unik tanpa spasi tepi dan tanpa membedakan huruf');

create temp table po_induk_uji as
select ck_simpan_po(jsonb_build_object('tanggal','2026-11-27','draf',true,'supplier_id',supplier,
 'baris',jsonb_build_array(jsonb_build_object('bahan_id',bahan,'satuan','g','qty',1,'harga_satuan',1)))) hasil
from induk_uji;

select throws_ok($$select ck_simpan_bahan(jsonb_build_object('id',bahan,'nama','[C#1] Bahan TAP','sku','C1-TAP',
 'satuan','[{"satuan":"kg","konversi_ke_dasar":1}]'::jsonb)) from induk_uji$$,
 'P0001','SATUAN_DASAR_TERKUNCI','satuan dasar tetap terkunci sesudah PO memakai bahan');
select throws_ok($$select ck_hapus_bahan(jsonb_build_object('id',bahan)) from induk_uji$$,
 'P0001','MASIH_DIPAKAI','bahan yang dipakai PO draf tidak bisa dihapus');
select throws_ok($$select ck_hapus_supplier(jsonb_build_object('id',supplier)) from induk_uji$$,
 'P0001','MASIH_DIPAKAI','supplier yang dipakai PO draf tidak bisa dihapus');

select ck_hapus_po_draf(hasil) from po_induk_uji;
select lives_ok($$select ck_hapus_bahan(jsonb_build_object('id',bahan)) from induk_uji$$,'bahan bebas bisa dihapus');
select lives_ok($$select ck_hapus_supplier(jsonb_build_object('id',supplier)) from induk_uji$$,'supplier bebas bisa dihapus');
select * from finish();
rollback;
