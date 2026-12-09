begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.uid(n text) returns uuid language sql immutable as $$
  select md5('p35-notifikasi-'||n)::uuid
$$;
create function pg_temp.alamat(n text) returns text language sql immutable as $$
  select 'p35-notifikasi-'||n||chr(64)||'example.test'
$$;
insert into public.undangan(alamat,peran)
values (pg_temp.alamat('owner'),'owner'),(pg_temp.alamat('hrd'),'hrd'),
  (pg_temp.alamat('hrd-2'),'hrd'),(pg_temp.alamat('logistik'),'logistik');
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid(n),pg_temp.alamat(n),'{"provider":"google"}' from unnest(array['owner','hrd','hrd-2','logistik']) n;
update public.undangan set aktif=false where alamat=pg_temp.alamat('hrd-2');
select is(hrd.buat_pemberitahuan('Periksa laporan','Laporan uji siap','/head-office/maintenance/', akun=>pg_temp.uid('owner')),1,'pesan per akun');
select cmp_ok(hrd.buat_pemberitahuan('Periksa pengajuan','Pengajuan uji siap','/head-office/verifikasi-pengajuan/', peran=>'hrd'),'>=',1,'pesan per peran');
select is_empty($$select id from hrd.pemberitahuan where penerima=pg_temp.uid('hrd-2')$$,'akun nonaktif tidak menerima');
select throws_ok($$select hrd.buat_pemberitahuan('Uji','Uji','//contoh.invalid', akun=>pg_temp.uid('owner'))$$,'23514',null,'menolak tautan luar');
select throws_ok($$select hrd.buat_pemberitahuan('Uji','Uji','/outlet/')$$,'22023',null,'tujuan wajib jelas');
select set_config('uji.pesan_id',(select id::text from hrd.pemberitahuan where penerima=pg_temp.uid('owner')),true);
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('logistik')::text,true);
select is(public.hrd_pemberitahuan(),'{"pesan":[],"belum":0}'::jsonb,'akun lain tak melihat pesan');
select lives_ok($$select public.hrd_baca_pemberitahuan(current_setting('uji.pesan_id')::uuid)$$,'id akun lain tidak dapat ditandai');
select throws_ok($$select hrd.buat_pemberitahuan('Uji','Uji','/outlet/')$$,'42501',null,'klien tidak boleh membuat pesan');
select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
select is(public.hrd_pemberitahuan()->>'belum','1','hitung belum dibaca milik penerima saja');
select is(public.hrd_pemberitahuan()#>>'{pesan,0,judul}','Periksa laporan','judul tepat');
select is(public.hrd_pemberitahuan()#>>'{pesan,0,alamat}','/head-office/maintenance/','tujuan tepat');
select lives_ok($$select public.hrd_baca_pemberitahuan(current_setting('uji.pesan_id')::uuid)$$,'penerima menandai dibaca');
select is(public.hrd_pemberitahuan()->>'belum','0','jumlah berkurang');
select lives_ok($$select public.hrd_baca_pemberitahuan(current_setting('uji.pesan_id')::uuid)$$,'tandai ulang aman');
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select is(public.hrd_pemberitahuan()#>>'{pesan,0,judul}','Periksa pengajuan','peran tujuan mendapat pesan');
select * from finish();
rollback;
