begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(11);

insert into public.undangan(alamat,peran) values
  ('p44-owner'||chr(64)||'example.test','owner'),
  ('p44-finance'||chr(64)||'example.test','finance');
insert into auth.users(id,email,raw_app_meta_data)
select md5(split_part(alamat,chr(64),1))::uuid,alamat,'{"provider":"google"}'
from public.undangan where alamat like 'p44-%';
insert into fin.wallet_kategori(id,nama) values
  ('p44-id-pertama','Kategori Uji'),('p44-id-kedua','Kategori Uji');
insert into fin.wallet_akun_diizinkan(id_akun,nama,diizinkan) values
  ('p44-ck','Akun CK Uji',false),('p44-ho','Akun HO Uji',false),('p44-supplier','Akun Supplier Uji',true);

set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p44-owner')::uuid::text,true);
select lives_ok($$select hrd_m2_wallet_simpan('{"aksi":"outlet","outlet":{"00":"p44-ck","HO":"p44-ho"}}')$$,
  'Owner menyimpan akun terpisah untuk CK dan HO');
select is((select count(*) from jsonb_array_elements(hrd_m2_wallet_pengaturan('{}')) o where o->>'outlet' in ('00','HO')
  and o->>'akun' is not null),2::bigint,'Kedua akun tampil kembali');
select throws_ok($$select hrd_m2_wallet_simpan('{"aksi":"outlet","outlet":{"00":"p44-supplier"}}')$$,
  'P0001','Pilih akun outlet yang tersedia dan terpisah dari akun supplier.','Akun supplier tetap terpisah');
select throws_ok($$select hrd_m2_wallet_simpan('{"aksi":"outlet","outlet":{"00":"p44-ck","HO":"p44-ck"}}')$$,
  'P0001','Tiap outlet harus memakai akun Wallet yang berbeda.','CK dan HO tidak berbagi akun');
select lives_ok($$select fin_simpan_kategori_wallet('{"tab":"transfer","perubahan":{"kompensasi":"p44-id-kedua"}}')$$,
  'Pengaturan Kompensasi menyimpan ID meski namanya ganda');
select is((select x->>'kategori_id' from jsonb_array_elements(fin_kategori_wallet_pengaturan()->'transfer') x
  where x->>'jenis'='kompensasi'),'p44-id-kedua','Pilihan Kompensasi kembali dengan ID yang tepat');
select lives_ok($$select ck_simpan_supplier('{"nama":"Supplier P44 uji","telepon":"uji","kategori_wallet_id":"p44-id-kedua"}')$$,
  'Form Supplier menyimpan ID yang dipilih');
select is((select x->>'kategori_id' from jsonb_array_elements(fin_kategori_wallet_pengaturan()->'supplier') x
  where x->>'nama'='Supplier P44 uji'),'p44-id-kedua','Tab Wallet membaca ID yang sama dengan form Supplier');
select lives_ok($$select fin_simpan_kategori_wallet(jsonb_build_object('tab','supplier','perubahan',
  jsonb_build_object((select id from public.ck_supplier where nama='Supplier P44 uji'),'p44-id-pertama')))$$,
  'Tagihan supplier dapat diatur lewat tab Wallet');
select set_config('request.jwt.claim.sub',md5('p44-finance')::uuid::text,true);
select throws_ok($$select fin_simpan_kategori_wallet('{"tab":"transfer","perubahan":{"kompensasi":"p44-id-pertama"}}')$$,
  '42501','AKSES_DITOLAK','Finance tidak mengubah pengaturan kategori');
select throws_ok($$select hrd_m2_wallet_simpan('{"aksi":"outlet","outlet":{"HO":"p44-ho"}}')$$,
  '42501','AKSES_DITOLAK','Finance tidak mengubah pemetaan outlet');
reset role;

select * from finish();
rollback;
