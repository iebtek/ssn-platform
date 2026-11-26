begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();
-- Satu transaksi QA lokal. Pulihkan daftar persis seperti semula saat rollback.
truncate table public.profil, public.undangan;
set constraints all immediate;

create function pg_temp.alamat(text) returns text language sql immutable as $$ select $1 || chr(64) || 'example.test' $$;
create function pg_temp.uid(text) returns uuid language sql immutable as $$ select md5('uji-p1-' || $1)::uuid $$;
create function pg_temp.pengguna(n text, provider text default 'google') returns void language sql as $$
  insert into auth.users (id,email,raw_app_meta_data) values (pg_temp.uid(n),pg_temp.alamat(n),jsonb_build_object('provider',provider))
$$;
create function pg_temp.hook(n text, provider text) returns jsonb language sql as $$
  select public.periksa_undangan_baru(jsonb_build_object('user',jsonb_build_object(
    'email',pg_temp.alamat(n),'app_metadata',jsonb_build_object('provider',provider))))
$$;
insert into public.undangan (alamat,peran)
  select upper(pg_temp.alamat(r::text)),r from unnest(enum_range(null::public.peran)) r;
select is((select count(*) from public.undangan where alamat = lower(alamat)),5::bigint,'alamat disimpan huruf kecil');
select throws_ok($$insert into public.undangan(alamat,peran) values (upper(pg_temp.alamat('owner')),'hrd')$$,'23505',null,'alamat unik');
select is(pg_temp.hook('baru','google') #>> '{error,message}', 'BELUM_DIUNDANG','hook menolak tanpa undangan');
select is(pg_temp.hook('owner','email') #>> '{error,message}', 'BELUM_DIUNDANG','hook memerlukan Google');
select is(pg_temp.hook('owner','google'), '{}'::jsonb,'hook mengizinkan Google yang diundang');
select throws_ok($$select pg_temp.pengguna('baru')$$,'P0001','BELUM_DIUNDANG','pembuatan akun ditolak walau tanpa hook');
select throws_ok($$select pg_temp.pengguna('owner','email')$$,'P0001','BELUM_DIUNDANG','penyedia selain Google ditolak');
select is((select count(*) from auth.users where id=pg_temp.uid('baru')),0::bigint,'tanpa undangan tidak memiliki akun');
select is((select count(*) from public.profil where id=pg_temp.uid('baru')),0::bigint,'tanpa undangan tidak memiliki profil');
select throws_ok($$insert into auth.sessions(id,user_id) values(gen_random_uuid(),pg_temp.uid('baru'))$$,'23503',null,'tanpa undangan tidak memperoleh sesi');
select pg_temp.pengguna(r::text) from unnest(enum_range(null::public.peran)) r;
select throws_ok($$update public.undangan set aktif=false where peran='owner'$$,'P0001','OWNER_TERAKHIR','Owner terakhir tidak bisa dicabut');
select throws_ok($$update public.undangan set peran='hrd' where peran='owner'$$,'P0001','OWNER_TERAKHIR','Owner terakhir tidak bisa diturunkan');
set local role authenticated;
create function pg_temp.cek_peran(r public.peran) returns setof text language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub',pg_temp.uid(r::text)::text,true);
  return next is(public.peran_saya(), r, r || ' mendapatkan peran dari undangan');
  return next is(public.boleh_lihat_harga(),r in ('owner','manager','inventory'),r || ' hak harga sesuai');
  return next is((select array_agg(id) from public.profil),array[pg_temp.uid(r::text)],r || ' hanya membaca profil sendiri');
  return next is((select count(*) from public.undangan),case when r='owner' then 5 else 0 end::bigint,r || ' visibilitas undangan');
  if r <> 'owner' then
    return next throws_ok($q$insert into public.undangan(alamat,peran) values(pg_temp.alamat('lain'),'owner')$q$,'42501',null,r || ' tidak dapat mengundang');
    return next is_empty($q$update public.undangan set peran='owner' returning id$q$,r || ' tidak dapat mengganti peran');
  end if;
end $$;
select pg_temp.cek_peran(r) from unnest(enum_range(null::public.peran)) r;
select set_config('request.jwt.claim.sub',pg_temp.uid('owner')::text,true);
insert into public.undangan(alamat,peran) values(pg_temp.alamat('lain'),'hrd');
select is((select diundang_oleh from public.undangan where alamat=pg_temp.alamat('lain')),pg_temp.uid('owner'),'pencatat undangan berasal dari sesi');
update public.undangan set peran='inventory',aktif=false where alamat=pg_temp.alamat('hrd');
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select is(public.peran_saya(),null::public.peran,'sesi dicabut tidak mendapat peran');
select is(public.boleh_lihat_harga(),false,'sesi dicabut tidak dapat harga');
select is_empty('select id from public.profil','sesi dicabut tidak melihat profil');
select is_empty('select id from public.undangan','sesi dicabut tidak melihat undangan');
reset role;
select is(public.periksa_token(jsonb_build_object('user_id',pg_temp.uid('hrd'))) #>> '{error,message}','AKSES_DICABUT','Auth menolak memperbarui token pengguna dicabut');
select is(pg_temp.hook('hrd','google') #>> '{error,message}','AKSES_DICABUT','hook membedakan dicabut');
select is(public.periksa_token(jsonb_build_object('user_id',pg_temp.uid('hrd'),'authentication_method','oauth')) #>> '{error,message}','AKSES_DICABUT','Auth menolak penerbitan token login baru setelah dicabut');
update public.undangan set aktif=true where alamat=pg_temp.alamat('hrd');
set local role authenticated;
select is(public.peran_saya(),'inventory'::public.peran,'aktif kembali memakai peran baru');
select throws_ok('select public.periksa_undangan_baru(null)','42501',null,'hook tidak dapat dipanggil pengguna');
set local role anon;
select throws_ok('select * from public.undangan','42501',null,'anon tidak boleh membaca undangan');
select * from finish();
rollback;
