begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.uid(n text) returns uuid language sql immutable as $$
  select md5('p35-kompensasi-'||n)::uuid
$$;
create function pg_temp.alamat(n text) returns text language sql immutable as $$
  select 'p35-kompensasi-'||n||chr(64)||'example.test'
$$;
insert into public.undangan(alamat,peran)
select pg_temp.alamat(n),'crew' from unnest(array['spv','wakil','staff','kasir','keluar']) n;
insert into public.undangan(alamat,peran) values(pg_temp.alamat('manager'),'manager');
insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,email)
select 'P35-'||n,'03','Karyawan uji '||n,jabatan,true,pg_temp.alamat(n) from
  (values ('spv','SPV'),('wakil','Wakil SPV'),('staff','Staff'),('kasir','Kasir'),('keluar','SPV'),('manager','SPV')) t(n,jabatan);
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid(n),pg_temp.alamat(n),'{"provider":"google"}'
from unnest(array['spv','wakil','staff','kasir','keluar','manager']) n;
update hrd.karyawan set akun_id=pg_temp.uid('manager') where id='P35-manager';
update hrd.karyawan set tanggal_keluar=(now() at time zone 'Asia/Jakarta')::date-1 where id='P35-keluar';

set local role authenticated;
create function pg_temp.cek(pengguna text, boleh boolean) returns text language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub',pg_temp.uid(pengguna)::text,true);
  return is(public.hrd_boleh_ajukan_kompensasi(),boleh,'akses kompensasi '||pengguna);
end $$;
select pg_temp.cek(n,boleh) from (values
  ('spv',true),('wakil',true),('staff',false),('kasir',false),
  ('keluar',false),('manager',false),('tidak-tercatat',false)
) t(n,boleh);
reset role;
set local role anon;
select throws_ok('select public.hrd_boleh_ajukan_kompensasi()','42501',null,'anon tidak memeriksa peran');
select * from finish();
rollback;
