begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();
insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
values('P36-RETENSI','03','Crew uji retensi','Staff',true);
insert into hrd.kerusakan(id,nomor,outlet_id,pelapor,lokasi,aset,deskripsi,dibuat)
values ('00000000-0000-4000-8000-000000000361','KR-9999-01','03','P36-RETENSI','Outlet','Uji','Lama',now()-interval '60 days'),
 ('00000000-0000-4000-8000-000000000362','KR-9999-02','03','P36-RETENSI','Outlet','Uji','Baru',now()-interval '59 days');
insert into storage.objects(bucket_id,name,created_at)
values ('hrd-maintenance','contoh-lama.jpg',now()),('hrd-maintenance','contoh-baru.jpg',now()-interval '2 days'),
 ('hrd-maintenance','contoh-yatim.jpg',now()-interval '2 days'),('hrd-maintenance','contoh-unggahan.jpg',now());
insert into hrd.kerusakan_foto values
 ('contoh-lama.jpg','00000000-0000-4000-8000-000000000361','laporan'),
 ('contoh-baru.jpg','00000000-0000-4000-8000-000000000362','laporan');
set local role service_role;
select is(public.hrd_foto_maintenance_kedaluwarsa(),array['contoh-lama.jpg','contoh-yatim.jpg'],'60 hari sejak laporan, ditambah unggahan yatim');
reset role;
set local role authenticated;
select throws_ok('select public.hrd_foto_maintenance_kedaluwarsa()','42501',null,'klien tidak dapat mengambil daftar global');
reset role;
select is((select schedule from cron.job where jobname='hrd-retensi-foto-maintenance'),'15 * * * *','jadwal per jam');
select * from finish();
rollback;
