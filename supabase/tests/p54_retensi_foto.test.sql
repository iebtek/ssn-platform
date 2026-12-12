begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(3);

insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen)
values ('P54-retensi','01','Crew Uji Retensi','Staff',true,true);
insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,foto,perlu_dicek)
select gen_random_uuid(),'masuk','P54-retensi','P54-retensi','01',tgl,
  tgl+time '10:00',now(),false,'dalam_radius',foto,false
from (values (date '2001-01-01','p54-retensi-uji/kedaluwarsa.jpg'),(date '2001-02-01','p54-retensi-uji/masih-disimpan.jpg'),
  (date '2001-03-01','p54-retensi-uji/belum-ditutup.jpg')) d(tgl,foto);
insert into storage.objects(bucket_id,name) select 'hrd-absensi',foto from hrd.absen_kejadian where subjek_id='P54-retensi';

insert into hrd.p54_periode_tutup(bulan,ditutup_pada,ditutup_oleh,tanda_sumber,snapshot,sumber)
select bulan,waktu,gen_random_uuid(),'uji','{}','{}'
from (values (date '2001-01-01',now()-interval '3 months 1 day'),
  (date '2001-02-01',now()-interval '2 months 29 days')) p(bulan,waktu);

select results_eq($$select jalur from public.hrd_p54_foto_kedaluwarsa() where jalur like 'p54-retensi-uji/%'$$,
  $$values ('p54-retensi-uji/kedaluwarsa.jpg'::text)$$,
  'Retensi memakai tiga bulan sejak tutup, bulan terbuka tidak diproses');
select is((select count(*) from hrd.absen_kejadian where subjek_id='P54-retensi'),3::bigint,
  'Penyaringan retensi membiarkan metadata absensi tercatat');
select ok(not has_function_privilege('authenticated','public.hrd_p54_foto_kedaluwarsa()','EXECUTE'),
  'Pencarian berkas untuk retensi hanya dapat dijalankan backend');

select * from finish();
rollback;
