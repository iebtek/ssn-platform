begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(6);

insert into public.undangan(alamat,peran)
values ('p165-crew'||chr(64)||'example.test','crew');
insert into auth.users(id,email,raw_app_meta_data)
values (md5('p165-crew')::uuid,'p165-crew'||chr(64)||'example.test','{"provider":"google"}');
insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
values ('P165-crew',md5('p165-crew')::uuid,'03','Crew Uji','Staff',true);

create function pg_temp.izin(rincian text, awal integer, lama integer) returns jsonb language sql stable as $$
  select jsonb_build_object('jenis','izin','rincian',rincian,'tanggal',hari+awal,'sampai',hari+awal+lama,
    'sebab','pribadi','masuk','10:00','pulang','16:00','alasan','Izin uji')
  from (select (statement_timestamp() at time zone 'Asia/Jakarta')::date as hari) t
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub',md5('p165-crew')::uuid::text,true);
select throws_ok($$select hrd_m2_ajukan(pg_temp.izin('masuk_sebagian',0,1))$$,
  'P0001','Masuk sebagian dan Lembur hanya untuk satu tanggal.','Masuk sebagian menolak rentang');
select throws_ok($$select hrd_m2_ajukan(pg_temp.izin('lembur',0,1))$$,
  'P0001','Masuk sebagian dan Lembur hanya untuk satu tanggal.','Lembur menolak rentang');
select is(jsonb_array_length(hrd_m2_daftar('{"lingkup":"sendiri"}')),0,'Rentang yang ditolak tidak membuat pengajuan');
select is(jsonb_array_length(hrd_m2_ajukan(pg_temp.izin('masuk_sebagian',0,0)-'sampai')),1,'Masuk sebagian satu tanggal diterima');
select is(jsonb_array_length(hrd_m2_ajukan(pg_temp.izin('lembur',1,0))),1,'Lembur dengan Sampai yang sama diterima');
select is(jsonb_array_length(hrd_m2_ajukan(pg_temp.izin('tidak_masuk',2,1))),2,'Tidak masuk masih menerima rentang');
select * from finish();
rollback;
