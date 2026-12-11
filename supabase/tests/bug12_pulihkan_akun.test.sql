begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

create function pg_temp.uid(nama text) returns uuid language sql immutable as $$select md5('bug12-'||nama)::uuid$$;
create function pg_temp.alamat(nama text) returns text language sql immutable as $$select 'bug12-'||nama||chr(64)||'example.test'$$;
create function pg_temp.aktor(nama text) returns text language sql as $$
  select set_config('request.jwt.claim.sub',pg_temp.uid(nama)::text,true)
$$;

insert into public.undangan(alamat,peran)
select pg_temp.alamat(nama),peran::public.peran
from (values ('admin','owner'),('manager','manager'),('finance','finance'),('hrd','hrd'),
  ('owner','owner'),('crew','crew'),('ganda','manager'),('ganda-tertaut','manager')) u(nama,peran);
insert into auth.users(id,email,raw_app_meta_data)
select pg_temp.uid(nama),pg_temp.alamat(nama),'{"provider":"google"}'
from unnest(array['admin','manager','finance','hrd','owner','crew','ganda','ganda-tertaut']) nama;
update public.undangan set aktif=false where alamat like 'bug12-%' and alamat<>pg_temp.alamat('admin');

insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web,email)
select 'BUG12-'||nama,case when nama in ('manager','finance','hrd','owner','ganda-tertaut') then pg_temp.uid(nama) end,
  '03','Karyawan Contoh '||nama,'Staff',false,pg_temp.alamat(nama)
from unnest(array['manager','finance','hrd','owner','crew','ganda','ganda-tertaut']) nama;
insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,email)
values ('BUG12-lain','03','Karyawan Contoh Lain','Staff',pg_temp.alamat('ganda')),
  ('BUG12-lain-tertaut','03','Karyawan Contoh Lain Tertaut','Staff',pg_temp.alamat('ganda-tertaut'));

insert into hrd.karyawan_riwayat(karyawan_id,aksi,sebelum,sesudah)
select k.id,'cabut','{"tampil_di_web":true}', case when k.id='BUG12-hrd'
  then '{"tampil_di_web":false,"peran":"crew"}'::jsonb else '{"tampil_di_web":false}'::jsonb end
from hrd.karyawan k where k.id like 'BUG12-%' and k.id not like 'BUG12-lain%';

set local role authenticated;
select pg_temp.aktor('admin');
select is(hrd_detail_karyawan('{"id":"BUG12-manager"}')->>'akun','Nonaktif','Manager yang pernah dicabut berlabel Nonaktif');
select lives_ok($$select hrd_akses_karyawan(jsonb_build_object('id',id,'aksi','resign','jenis_resign','baik-baik',
  'tanggal_keluar',(now() at time zone 'Asia/Jakarta')::date))
  from unnest(array['BUG12-manager','BUG12-finance','BUG12-hrd','BUG12-owner','BUG12-crew','BUG12-ganda','BUG12-ganda-tertaut']) id$$,
  'Owner menjadwalkan Resign melalui RPC untuk semua contoh Cabut akses lama');
select lives_ok($$select hrd_akses_karyawan(jsonb_build_object('id',id,'aksi','aktifkan_kembali','alasan','Kembali bekerja'))
  from unnest(array['BUG12-manager','BUG12-finance','BUG12-hrd','BUG12-owner','BUG12-crew']) id$$,
  'Aktifkan kembali memproses cabut lama tanpa kunci peran dan dengan peran riwayat berbeda');
select results_eq($$
  select r.aksi,r.peran_pelaku::text
    from public.hrd_riwayat_akses r join public.hrd_terakhir_masuk() m on m.undangan_id=r.undangan_id
    where m.karyawan_id='BUG12-manager' and r.aksi in ('resign','aktif_kembali','diaktifkan') order by r.id
$$,$$values ('resign','owner'),('aktif_kembali','owner')$$,
  'P59: pulihkan cabut lama dicatat sekali sebagai aktif kembali');
select results_eq($$select id,hrd_detail_karyawan(jsonb_build_object('id',id))->>'akun'
  from unnest(array['BUG12-manager','BUG12-finance','BUG12-hrd','BUG12-owner','BUG12-crew']) id$$,
  $$values ('BUG12-manager','Aktif'),('BUG12-finance','Aktif'),('BUG12-hrd','Aktif'),('BUG12-owner','Aktif'),('BUG12-crew','Aktif')$$,
  'Status akun Aktif setelah pemulihan untuk semua peran yang berhak');
select throws_ok($$select hrd_akses_karyawan('{"id":"BUG12-ganda","aksi":"aktifkan_kembali","alasan":"Kembali bekerja"}')$$,
  'P0001','Undangan dipakai atau cocok dengan data karyawan lain.','Gmail yang dipakai karyawan aktif lain menolak pemulihan tanpa tautan');
select throws_ok($$select hrd_akses_karyawan('{"id":"BUG12-ganda-tertaut","aksi":"aktifkan_kembali","alasan":"Kembali bekerja"}')$$,
  'P0001','Undangan dipakai atau cocok dengan data karyawan lain.','Tautan profil tidak melewati penjagaan Gmail aktif lain');
reset role;

select results_eq($$select k.id,k.tampil_di_web,u.aktif,u.peran::text
  from hrd.karyawan k join public.undangan u on u.alamat=k.email
  where k.id like 'BUG12-%' and k.id not like 'BUG12-lain%' order by k.id$$,
  $$values ('BUG12-crew',true,true,'crew'),('BUG12-finance',true,true,'finance'),('BUG12-ganda',false,false,'manager'),
  ('BUG12-ganda-tertaut',false,false,'manager'),('BUG12-hrd',true,true,'hrd'),('BUG12-manager',true,true,'manager'),
  ('BUG12-owner',true,true,'owner')$$,
  'Hanya undangan yang aman dipulihkan dan perannya tetap mengikuti undangan');
select is((select count(*) from hrd.karyawan_riwayat where karyawan_id like 'BUG12-%'
  and aksi='Aktifkan kembali' and pelaku=pg_temp.uid('admin') and waktu is not null
  and sesudah @> '{"pulihkan_cabut_lama":true,"peran_pelaku":"owner"}'),5::bigint,
  'Riwayat mencatat pelaku, waktu, dan perannya saat setiap pemulihan');

select results_eq($$select nama,public.periksa_token(jsonb_build_object('user_id',pg_temp.uid(nama),'claims','{}'::jsonb))->'claims'
  from unnest(array['manager','finance','hrd','owner','crew']) nama$$,
  $$values ('manager','{}'::jsonb),('finance','{}'::jsonb),('hrd','{}'::jsonb),('owner','{}'::jsonb),('crew','{}'::jsonb)$$,
  'Hook token menerima semua peran yang dipulihkan');
set local role authenticated;
select pg_temp.aktor('manager');
select is(peran_saya(),'manager'::public.peran,'Manager dengan riwayat lama tanpa peran memperoleh kembali perannya');
select pg_temp.aktor('finance');
select is(peran_saya(),'finance'::public.peran,'Finance tertaut memperoleh kembali perannya');
select pg_temp.aktor('hrd');
select is(peran_saya(),'hrd'::public.peran,'Peran undangan mengalahkan peran di riwayat lama');
select pg_temp.aktor('owner');
select is(peran_saya(),'owner'::public.peran,'Owner yang dipulihkan memakai peran undangannya');
select pg_temp.aktor('crew');
select is(peran_saya(),'crew'::public.peran,'Crew tetap bisa masuk melalui profil yang dipulihkan');
reset role;

-- Riwayat tanpa peran bukan izin untuk mengaktifkan undangan baru atau akun dengan Gmail berbeda.
insert into public.undangan(alamat,peran) values (pg_temp.alamat('baru'),'owner'),(pg_temp.alamat('berubah'),'manager');
insert into auth.users(id,email,raw_app_meta_data)
values (pg_temp.uid('berubah'),pg_temp.alamat('berubah'),'{"provider":"google"}');
update public.undangan set aktif=false where alamat in (pg_temp.alamat('baru'),pg_temp.alamat('berubah'));
update auth.users set email=pg_temp.alamat('beda') where id=pg_temp.uid('berubah');
insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web,email,tanggal_keluar)
values ('BUG12-baru',null,'03','Karyawan Contoh Baru','Staff',false,pg_temp.alamat('baru'),current_date-1),
  ('BUG12-berubah',pg_temp.uid('berubah'),'03','Karyawan Contoh Berubah','Staff',false,pg_temp.alamat('berubah'),current_date-1);
insert into hrd.karyawan_riwayat(karyawan_id,aksi,sesudah,waktu)
values ('BUG12-baru','cabut','{"tampil_di_web":false}',now()-interval '1 day'),
  ('BUG12-berubah','cabut','{"tampil_di_web":false}',now());
set local role authenticated;
select pg_temp.aktor('admin');
select lives_ok($$select hrd_akses_karyawan('{"id":"BUG12-baru","aksi":"aktifkan_kembali","alasan":"Kembali bekerja"}')$$,
  'Status kerja dapat pulih tanpa mengaktifkan undangan yang dibuat setelah pencabutan');
select throws_ok($$select hrd_akses_karyawan('{"id":"BUG12-berubah","aksi":"aktifkan_kembali","alasan":"Kembali bekerja"}')$$,
  'P0001','Gmail akun berbeda dari undangan karyawan.','Pemulihan ditolak jika Gmail pada profil Auth berbeda');
reset role;
select ok(not (select aktif from public.undangan where alamat=pg_temp.alamat('baru')),
  'Undangan Owner yang dibuat belakangan tetap nonaktif');
select ok(not (select aktif from public.undangan where alamat=pg_temp.alamat('berubah')),
  'Undangan dengan Gmail akun berbeda tetap nonaktif');

-- Peran pelaku berubah sesudah pemulihan. Owner yang baru pulih menjadi Owner terakhir.
update public.undangan set aktif=false where peran='owner' and aktif
  and alamat not in (pg_temp.alamat('admin'),pg_temp.alamat('owner'));
update public.undangan set peran='hrd' where alamat=pg_temp.alamat('admin');
set local role authenticated;
select pg_temp.aktor('admin');
select is(peran_saya(),'hrd'::public.peran,'Pelaku pemulihan sekarang berperan HRD');
select is((select r->'sesudah'->>'peran_pelaku'
  from jsonb_array_elements(hrd_detail_karyawan('{"id":"BUG12-manager"}')->'riwayat') r
  where r->>'aksi'='Aktifkan kembali' limit 1),'owner','Riwayat tetap memuat peran Owner saat aksi berlangsung');
select throws_ok($$select hrd_akses_karyawan(jsonb_build_object('id','BUG12-owner','aksi','resign','jenis_resign','baik-baik',
  'tanggal_keluar',(now() at time zone 'Asia/Jakarta')::date))$$,
  'P0001','Owner terakhir tidak dapat di-resign.','Owner terakhir yang dipulihkan tetap tidak dapat di-resign');
select pg_temp.aktor('owner');
select is(peran_saya(),'owner'::public.peran,'Owner terakhir tetap dapat masuk setelah percobaan resign ditolak');
reset role;
select ok(not has_function_privilege('authenticated','hrd.proyeksi(hrd.karyawan, boolean)','execute')
  and not has_schema_privilege('authenticated','hrd','usage'),
  'Authenticated hanya dapat mencapai proyeksi lewat fungsi yang memiliki izin');
select ok(exists(select from pg_constraint where conrelid='public.profil'::regclass and contype='u'
  and pg_get_constraintdef(oid)='UNIQUE (undangan_id)'), 'Setiap undangan non-null memiliki paling banyak satu profil');

select * from finish();
rollback;
