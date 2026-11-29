begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public,extensions;
select plan(13);

insert into public.undangan(alamat,peran) values
  ('p8f-inventory'||chr(64)||'example.test','inventory'),
  ('p8f-manager'||chr(64)||'example.test','manager'),
  ('p8f-hrd'||chr(64)||'example.test','hrd');
insert into auth.users(id,email,raw_app_meta_data) values
  (md5('p8f-inventory')::uuid,'p8f-inventory'||chr(64)||'example.test','{"provider":"google"}'),
  (md5('p8f-manager')::uuid,'p8f-manager'||chr(64)||'example.test','{"provider":"google"}'),
  (md5('p8f-hrd')::uuid,'p8f-hrd'||chr(64)||'example.test','{"provider":"google"}');

set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p8f-inventory')::uuid::text,true);
select ok(ck_simpan_pembeli('{"nama":"  [Contoh] Pembeli uji ","telepon":"fiktif","kota":"Kota Contoh"}') is not null,
  'Inventory bisa membuat pembeli');
select is((select kota from ck_pembeli where nama='[Contoh] Pembeli uji'), 'Kota Contoh','pembeli terbaca dengan nama yang dirapikan');
select throws_ok($$select ck_simpan_pembeli('{"nama":"[contoh] pembeli uji","telepon":"fiktif"}')$$,
  'P0001','Nama pembeli sudah dipakai.','nama kembar ditolak');
select throws_ok($$select ck_simpan_pembeli('{"nama":"[Contoh] Tanpa telepon","telepon":" "}')$$,
  'P0001','TELEPON_WAJIB','telepon wajib');
select ck_simpan_pembeli(jsonb_build_object('id',(select id from ck_pembeli where nama='[Contoh] Pembeli uji'),
  'nama','[Contoh] Pembeli uji','telepon','fiktif','status','nonaktif'));
select is((select status::text from ck_pembeli where nama='[Contoh] Pembeli uji'),'nonaktif','Inventory dapat menonaktifkan');
select throws_ok($$select ck_hapus_pembeli('{}')$$,'42501','AKSES_DITOLAK','Inventory tidak bisa menghapus');
select throws_ok($$insert into public.ck_pembeli(nama) values ('[Contoh] Langsung')$$,'42501',null,'view tidak bisa ditulis langsung');
select throws_ok($$select * from ck.pembeli$$,'42501',null,'tabel privat tidak bisa diakses langsung');

select set_config('request.jwt.claim.sub',md5('p8f-hrd')::uuid::text,true);
select is((select count(*) from ck_pembeli),0::bigint,'HRD tidak membaca data pembeli');
select throws_ok($$select ck_simpan_pembeli('{}')$$,'42501','AKSES_DITOLAK','HRD tidak bisa mengubah');
select set_config('request.jwt.claim.sub',md5('p8f-manager')::uuid::text,true);
select lives_ok($$select ck_hapus_pembeli(jsonb_build_object('id',(select id from ck_pembeli where nama='[Contoh] Pembeli uji')))$$,
  'Manager dapat menghapus pembeli');
select is((select count(*) from ck_pembeli where nama='[Contoh] Pembeli uji'),0::bigint,'pembeli terhapus tersembunyi');
set local role anon;
select throws_ok($$select * from ck_pembeli$$,'42501',null,'anon tidak membaca view');
select * from finish();
rollback;
