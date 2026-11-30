begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public,extensions;
select plan(8);

insert into public.undangan(alamat,peran) values
  ('p9z-inventory'||chr(64)||'example.test','inventory'),
  ('p9z-hrd'||chr(64)||'example.test','hrd');
insert into auth.users(id,email,raw_app_meta_data) values
  (md5('p9z-inventory')::uuid,'p9z-inventory'||chr(64)||'example.test','{"provider":"google"}'),
  (md5('p9z-hrd')::uuid,'p9z-hrd'||chr(64)||'example.test','{"provider":"google"}');

select has_column('ck','bahan','bisa_dijual','kolom tanda tersedia');
set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p9z-inventory')::uuid::text,true);
select ok(ck_simpan_bahan('{"nama":"[Contoh] Dagang P9z","sku":"P9Z-SQL","satuan":[{"satuan":"pcs","konversi_ke_dasar":1}]}') is not null,
  'Inventory dapat menyimpan dengan payload lama dan menerima UUID');
select is((select bisa_dijual from ck_bahan where sku='P9Z-SQL'),false,'tanda bawaan false');
select ck_simpan_bahan(jsonb_build_object('id',(select id from ck_bahan where sku='P9Z-SQL'),
  'nama','[Contoh] Dagang P9z','sku','P9Z-SQL','satuan','[{"satuan":"pcs","konversi_ke_dasar":1}]'::jsonb,'bisa_dijual',true));
select is((select bisa_dijual from ck_bahan where sku='P9Z-SQL'),true,'tanda simpan true dapat dibaca dari view');
select ck_simpan_bahan(jsonb_build_object('id',(select id from ck_bahan where sku='P9Z-SQL'),
  'nama','[Contoh] Dagang P9z','sku','P9Z-SQL','satuan','[{"satuan":"pcs","konversi_ke_dasar":1}]'::jsonb));
select is((select bisa_dijual from ck_bahan where sku='P9Z-SQL'),true,'ubah dengan payload lama mempertahankan tanda');
select ck_simpan_bahan(jsonb_build_object('id',(select id from ck_bahan where sku='P9Z-SQL'),
  'nama','[Contoh] Dagang P9z','sku','P9Z-SQL','satuan','[{"satuan":"pcs","konversi_ke_dasar":1}]'::jsonb,'bisa_dijual',false));
select is((select bisa_dijual from ck_bahan where sku='P9Z-SQL'),false,'tanda dapat dihapus');
select set_config('request.jwt.claim.sub',md5('p9z-hrd')::uuid::text,true);
select is((select count(*) from ck_bahan where sku='P9Z-SQL'),0::bigint,'HRD tidak dapat membaca tanda');
select throws_ok($$select ck_simpan_bahan('{"bisa_dijual":true}')$$,'42501','AKSES_DITOLAK','HRD tidak dapat menyimpan tanda');
select * from finish();
rollback;
