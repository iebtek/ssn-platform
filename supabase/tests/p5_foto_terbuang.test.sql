begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

insert into public.undangan(alamat, peran)
  select 'p5-foto-' || r || chr(64) || 'example.test', r
  from unnest(enum_range(null::public.peran)) r;
insert into auth.users(id, email, raw_app_meta_data)
  select md5('p5-foto-' || r)::uuid, 'p5-foto-' || r || chr(64) || 'example.test', '{"provider":"google"}'
  from unnest(enum_range(null::public.peran)) r;

select ok(not public and file_size_limit=2097152 and allowed_mime_types=array['image/jpeg'],
  'bucket privat hanya JPEG sampai 2 MB') from storage.buckets where id='ck-terbuang-foto';
set local role authenticated;
select set_config('request.jwt.claim.sub', md5('p5-foto-owner')::uuid::text, true);

create temp table bahan_foto as
select ck_simpan_bahan('{"nama":"Tepung Foto Uji","sku":"P5-FOTO-UJI","satuan":[{"satuan":"g","sku":"P5-FOTO-UJI-G","konversi_ke_dasar":1}]}') as id;
select ck_simpan_opname(jsonb_build_object('tanggal','2026-02-01','baris',
  jsonb_build_array(jsonb_build_object('item_id',id,'rincian_satuan','{"g":100}'::jsonb)))) from bahan_foto;
create temp table foto_uji as
select jsonb_build_object('tanggal','2026-02-02','baris',
  jsonb_build_array(jsonb_build_object('item_id',id,'satuan','g','qty',100,'alasan','Rusak',
    'foto_path','palsu.jpg','otomatis_sistem',true))) as data from bahan_foto;

select throws_ok($$select ck_simpan_terbuang(data) from foto_uji$$,
  'P0001','FOTO_TERBUANG_WAJIB','final manual tanpa berkas ditolak meski payload mengaku otomatis');
alter table foto_uji add column id uuid, add column path text;
update foto_uji set id=(ck_simpan_terbuang(data || '{"draf":true}')->>'id')::uuid;
update foto_uji t set path=t.id || '/' || b.id || '.jpg' from ck_stok_terbuang_baris b where b.terbuang_id=t.id;
select is(b.foto_path,null,'draf boleh tanpa foto') from ck_stok_terbuang_baris b, foto_uji t where b.terbuang_id=t.id;

select set_config('request.jwt.claim.sub', md5('p5-foto-hrd')::uuid::text, true);
select throws_ok($$insert into storage.objects(bucket_id,name) select 'ck-terbuang-foto',path from foto_uji$$,
  '42501',null,'peran non-CK tidak bisa unggah');
select set_config('request.jwt.claim.sub', md5('p5-foto-inventory')::uuid::text, true);
select throws_ok($$insert into storage.objects(bucket_id,name) select 'ck-terbuang-foto',id||'/palsu.jpg' from foto_uji$$,
  '42501',null,'unggah wajib memakai jalur baris draf');
insert into storage.objects(bucket_id,name,metadata)
  select 'ck-terbuang-foto',path,'{"mimetype":"image/jpeg","size":100}' from foto_uji;
select lives_ok($$update storage.objects set metadata='{"mimetype":"image/jpeg","size":101}'
  where bucket_id='ck-terbuang-foto' and name=(select path from foto_uji)$$,'Inventory bisa mengganti foto draf');
select set_config('request.jwt.claim.sub', md5('p5-foto-hrd')::uuid::text, true);
select is_empty($$select id from storage.objects where bucket_id='ck-terbuang-foto'$$,'peran non-CK tidak bisa membaca');
-- Simulasikan jalur Storage API tanpa menyentuh berkas di tes transaksional.
set local storage.allow_delete_query = true;
update storage.objects set metadata='{"size":3}' where bucket_id='ck-terbuang-foto' and name=(select path from foto_uji);
delete from storage.objects where bucket_id='ck-terbuang-foto' and name=(select path from foto_uji);
select set_config('request.jwt.claim.sub', md5('p5-foto-inventory')::uuid::text, true);
select is((select metadata->>'size' from storage.objects where bucket_id='ck-terbuang-foto'
  and name=(select path from foto_uji)), '101', 'peran non-CK tidak bisa mengganti atau menghapus');
select is(ck_simpan_terbuang(data || jsonb_build_object('id',id))->>'status','Menunggu persetujuan',
  'ajukan manual dengan foto berhasil') from foto_uji;
select is(b.foto_path,t.path,'jalur foto dan ID baris tetap saat final')
  from ck_stok_terbuang_baris b,foto_uji t where b.terbuang_id=t.id;
delete from storage.objects where bucket_id='ck-terbuang-foto' and name=(select path from foto_uji);
select ok(exists(select from storage.objects where bucket_id='ck-terbuang-foto'
  and name=(select path from foto_uji)), 'foto final tidak bisa dihapus');

select set_config('request.jwt.claim.sub', md5('p5-foto-owner')::uuid::text, true);
select ck_putuskan_terbuang(jsonb_build_object('id',id,'keputusan','setujui',
  'diubah_pada',(select d.diubah_pada from ck_stok_terbuang d where d.id=foto_uji.id))) from foto_uji;
select ck_hapus_bahan(jsonb_build_object('id',id)) from bahan_foto;
select is(ck_void_terbuang(jsonb_build_object('id',id,'alasan_void','Uji'))->>'status','Void',
  'Void tetap berjalan saat penyesuaian otomatis diperlukan') from foto_uji;
select ok(d.otomatis_sistem and b.foto_path is null,'penyesuaian otomatis ditandai dan sah tanpa foto')
  from ck_stok_terbuang d join ck_stok_terbuang_baris b on d.id=b.terbuang_id
  where b.item_id=(select id from bahan_foto) and d.status='Tersimpan';
select throws_ok($$select ck_void_terbuang(jsonb_build_object('id',d.id,'alasan_void','Uji'))
  from ck_stok_terbuang d join ck_stok_terbuang_baris b on d.id=b.terbuang_id
  where d.otomatis_sistem and b.item_id=(select id from bahan_foto)$$,
  'P0001','Stok Terbuang penyesuaian Void Faktur tidak bisa di-Void langsung.',
  'penyesuaian otomatis tidak dapat di-Void langsung lewat RPC');
select is((select saldo::numeric from ck_stok_saldo where item_id=(select id from bahan_foto)),0::numeric,
  'penyesuaian otomatis langsung mengurangi stok bahan terhapus');
select ok(exists(select from storage.objects where bucket_id='ck-terbuang-foto'
  and name=(select path from foto_uji)), 'foto tetap ada setelah Void');
select * from finish();
rollback;
