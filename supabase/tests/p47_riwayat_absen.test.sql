begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

insert into public.undangan(alamat,peran)
select 'qa-p47-'||kode||chr(64)||'example.test',peran::public.peran
from (values ('crew','crew'),('lain','crew'),('hrd','hrd')) as akun(kode,peran);
insert into auth.users(id,email,raw_app_meta_data)
select md5(alamat)::uuid,alamat,'{"provider":"google"}' from public.undangan where alamat like 'qa-p47-%'||chr(64)||'example.test';
create function pg_temp.uid(kode text) returns uuid language sql immutable as $$
  select md5('qa-p47-'||kode||chr(64)||'example.test')::uuid
$$;
create function pg_temp.hari() returns date language sql stable as $$
  select (statement_timestamp() at time zone 'Asia/Jakarta')::date
$$;
insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
values ('P47-crew',pg_temp.uid('crew'),'00','Crew Uji P47','Staff',true),
  ('P47-lain',pg_temp.uid('lain'),'00','Crew Lain P47','Staff',true);
insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,foto,perlu_dicek)
select md5('p47-masuk-'||kode)::uuid,'masuk','P47-'||kode,'P47-'||kode,'00',pg_temp.hari(),
  (pg_temp.hari()+pukul) at time zone 'Asia/Jakarta',statement_timestamp(),false,'dalam_radius','p47/'||kode,false
from (values ('crew',time '07:00'),('lain',time '08:00')) asli(kode,pukul);

select is((hrd.jam_kerja_efektif('00',date '2026-11-16')).jam_masuk,time '07:30','versi jam CK sebelum perubahan');
select is((hrd.jam_kerja_efektif('00',date '2026-11-17')).jam_masuk,time '07:00','versi jam CK mulai hari perubahan');
select is(hrd.fase_banding(date '2026-11-05','2026-12-02 23:59:59.999+07',null,null),'normal','detik terakhir tanggal 2 WIB masih normal');
select is(hrd.fase_banding(date '2026-11-05','2026-12-03 00:00:00+07',null,null),'lewat','tanggal 3 WIB lewat');
select is(hrd.fase_banding(date '2026-12-01','2027-01-02 23:59:00+07',null,null),'normal','batas melewati tahun');
select is(hrd.fase_banding(date '2026-11-05','2026-12-04 09:00+07','2026-12-03 00:00+07',false),'tf2','penolakan lewat tenggat dengan periode terbuka');
select is(hrd.fase_banding(date '2026-11-05','2026-12-04 09:00+07','2026-12-02 23:59:59+07',false),'lewat','penolakan sebelum tenggat tidak memperpanjang waktu');
select is(hrd.fase_banding(date '2026-11-05','2026-12-04 09:00+07','2026-12-03 00:00+07',null),'lewat','periode belum diketahui tidak membuka pengecualian');
select is(hrd.fase_banding(date '2026-11-05','2026-12-04 09:00+07','2026-12-03 00:00+07',true),'periode_tutup','periode tertutup menolak pengecualian');

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select is(hrd_riwayat_absen()->'baris'->0->>'masuk','07:00:00.000000','kalender memakai P46 milik sesi saja');
select is(hrd_riwayat_absen()->'baris'->0->>'bagian_kosong','pulang','jam masuk tunggal memiliki banding pulang');
select is(hrd_riwayat_absen(to_char(pg_temp.hari()-extract(day from pg_temp.hari())::integer,'YYYY-MM'))
  ->'baris'->0->>'jadwal',null,'jadwal kosong tidak diperlakukan sebagai libur atau masuk');
select is(hrd_riwayat_absen(to_char(pg_temp.hari()-extract(day from pg_temp.hari())::integer,'YYYY-MM'))
  ->'baris'->0->>'bagian_kosong',null,'dua jam kosong tanpa jadwal tidak otomatis alpa');
select throws_ok($$select hrd_riwayat_absen('0000-01')$$,'P0001','Pilih bulan berjalan atau bulan sebelumnya.','bulan di luar lingkup ditolak');
select throws_ok($$select * from hrd.absen_kejadian$$,'42501',null,'Crew tidak dapat membaca data mentah Crew lain');
select throws_ok($$select hrd.riwayat_absen_hari('P47-lain','00',pg_temp.hari(),now())$$,'42501',null,'RPC internal tidak dapat dipanggil Crew');
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select throws_ok($$select hrd_riwayat_absen()$$,'42501','AKSES_DITOLAK','kalender pribadi hanya untuk Crew');
select * from finish();
rollback;
