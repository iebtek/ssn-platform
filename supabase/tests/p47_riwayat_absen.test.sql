begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();

insert into public.undangan(alamat,peran)
select 'qa-sql-p47-'||kode||chr(64)||'example.test',peran::public.peran
from (values ('crew','crew'),('lain','crew'),('hrd','hrd')) as akun(kode,peran);
insert into auth.users(id,email,raw_app_meta_data)
select md5(alamat)::uuid,alamat,'{"provider":"google"}' from public.undangan where alamat like 'qa-sql-p47-%'||chr(64)||'example.test';
create function pg_temp.uid(kode text) returns uuid language sql immutable as $$
  select md5('qa-sql-p47-'||kode||chr(64)||'example.test')::uuid
$$;
create function pg_temp.hari() returns date language sql stable as $$
  select (statement_timestamp() at time zone 'Asia/Jakarta')::date
$$;
insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
values ('P47-crew',pg_temp.uid('crew'),'00','Crew Uji P47','Staff',true),
  ('P47-lain',pg_temp.uid('lain'),'00','Crew Lain P47','Staff',true);
insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,foto,perlu_dicek)
select md5('p47-masuk-'||kode||'-'||selisih)::uuid,'masuk','P47-'||kode,'P47-'||kode,'00',pg_temp.hari()-selisih,
  (pg_temp.hari()-selisih+pukul) at time zone 'Asia/Jakarta',statement_timestamp(),false,'dalam_radius',
  'p47/'||kode||'/'||selisih,false
from (values ('crew',time '07:00',0),('crew',time '07:00',1),('lain',time '08:00',0)) asli(kode,pukul,selisih);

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
select is(hrd_riwayat_absen()->'baris'->0->>'bagian_kosong','pulang','Riwayat tetap menampilkan jam pulang kosong hari ini');
select is(hrd_riwayat_absen(to_char(pg_temp.hari()-extract(day from pg_temp.hari())::integer,'YYYY-MM'))
  ->'baris'->0->>'jadwal',null,'jadwal kosong tidak diperlakukan sebagai libur atau masuk');
select is((select b->>'bagian_kosong' from jsonb_array_elements(
  hrd_riwayat_absen(to_char(date_trunc('month',pg_temp.hari())-interval '1 month','YYYY-MM'))->'baris') b
  where b->>'tanggal'=to_char(date_trunc('month',pg_temp.hari())-interval '1 month','YYYY-MM-DD')),
  null,'dua jam kosong tanpa jadwal tidak otomatis alpa');
select throws_ok($$select hrd_riwayat_absen('0000-01')$$,'P0001','Pilih bulan berjalan atau bulan sebelumnya.','bulan di luar lingkup ditolak');
select throws_ok($$select * from hrd.absen_kejadian$$,'42501',null,'Crew tidak dapat membaca data mentah Crew lain');
select throws_ok($$select hrd.riwayat_absen_hari('P47-lain','00',pg_temp.hari(),now())$$,'42501',null,'RPC internal tidak dapat dipanggil Crew');
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select throws_ok($$select hrd_riwayat_absen()$$,'42501','AKSES_DITOLAK','kalender pribadi hanya untuk Crew');

reset role;
create function pg_temp.lama() returns date language sql stable as $$
  select (date_trunc('month',pg_temp.hari()::timestamp)-interval '2 months')::date+8
$$;
create function pg_temp.kirim(tanggal date,rincian text default 'lupa_absen',kosong text default 'pulang')
returns jsonb language sql as $$
  select jsonb_build_object('jenis','banding','tanggal',tanggal,'rincian',rincian,
    'absen_kosong',kosong,'alasan','Catatan Banding uji')
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select ok(not (hrd_m2_konteks('{}') ? 'tenggat_banding'),'konteks M2 berhenti mengirim pengaturan tenggat manual');
select throws_ok($$select hrd_m2_konteks('{"tanggal_banding":"besok"}')$$,
  'P0001','Tanggal Banding tidak valid.','tanggal konteks dengan format salah ditolak dalam bahasa Indonesia');
select throws_ok($$select hrd_m2_konteks('{"tanggal_banding":"2026-02-30"}')$$,
  'P0001','Tanggal Banding tidak valid.','tanggal konteks dengan hari kalender salah ditolak sebelum cast');
select is(hrd_m2_konteks(jsonb_build_object('tanggal_banding',pg_temp.hari()-1))->'banding'->>'bagian_kosong',
  'pulang','konteks formulir M2 memakai subjek sesi dan tanggal yang sama dengan Riwayat');
select throws_ok($$select hrd_m2_ajukan(pg_temp.kirim(pg_temp.hari())||'{"subjek_id":"P47-lain"}')$$,
  '42501','AKSES_DITOLAK','pengajuan bertanggal tidak bisa menunjuk Crew lain');
select throws_ok($$select hrd_m2_ajukan(pg_temp.kirim(pg_temp.hari(),kosong=>'masuk'))$$,
  'P0001','Jam absen kosong tidak sesuai dengan catatan tanggal ini.','formulir manual wajib mengikuti jam kosong sebenarnya');
select throws_ok($$select hrd_m2_ajukan(pg_temp.kirim(pg_temp.lama()))$$,
  'P0001',format('Batas banding %s sudah lewat (%s WIB).',to_char(pg_temp.lama(),'MM/YYYY'),
    to_char(date_trunc('month',pg_temp.lama()::timestamp)+interval '1 month 1 day 23 hours 59 minutes','DD/MM/YYYY HH24:MI')),
  'formulir manual tidak bisa melewati BUG-18');
select throws_ok($$select hrd_m2_ajukan(pg_temp.kirim(pg_temp.hari()))$$,
  'P0001','Banding Pulang kosong baru bisa diajukan setelah tanggal absen.','Banding Pulang kosong hari ini WIB ditolak');
select lives_ok($$select hrd_m2_ajukan(pg_temp.kirim(pg_temp.hari()-1))$$,'Banding Pulang kosong kemarin WIB sah');
select throws_ok($$select hrd_m2_ajukan(pg_temp.kirim(pg_temp.hari()-1)||'{"subjek_id":"P47-crew"}')$$,
  'P0001','Banding untuk catatan ini sudah diajukan.','pengajuan manual dan dari Riwayat tidak bisa mengganda');
select is((select b->'banding'->0->>'status' from jsonb_array_elements(
  hrd_riwayat_absen(to_char(pg_temp.hari()-1,'YYYY-MM'))->'baris') b where b->>'tanggal'=(pg_temp.hari()-1)::text),
  'Menunggu HRD','putusan menunggu berasal dari M2');
select set_config('request.jwt.claim.sub',pg_temp.uid('lain')::text,true);
select is(jsonb_array_length(hrd_m2_daftar('{}')),0,'Crew lain tidak melihat pengajuan Banding ini');

reset role;
-- Pengganti sumber untuk uji integrasi. Definisi ini dipulihkan oleh rollback.
create or replace function hrd.riwayat_periksa(p_karyawan text,p_tanggal date)
returns table(status text,ditolak_pada timestamptz,atribut text[])
language sql stable set search_path='' as $$
  select 'foto_ditolak',hrd.batas_banding(p_tanggal)+interval '1 minute',array['Apron']
  where p_karyawan='P47-crew' and p_tanggal=pg_temp.lama()
$$;
create or replace function hrd.riwayat_periode_tertutup(p_bulan date) returns boolean
language sql stable set search_path='' as $$ select nullif(current_setting('p47.uji_periode',true),'')::boolean $$;
create or replace function hrd.riwayat_jadwal(p_karyawan text,p_tanggal date) returns text
language sql stable set search_path='' as $$ select 'masuk'::text where p_karyawan='P47-crew' and p_tanggal=pg_temp.hari()-2 $$;
select set_config('p47.uji_periode','true',true);
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('crew')::text,true);
select throws_ok($$select hrd_m2_ajukan(pg_temp.kirim(pg_temp.lama(),'penolakan_absen'))$$,
  'P0001','Periode gaji sudah ditutup.','penolakan nyata tidak membuka periode tertutup');
select set_config('p47.uji_periode','false',true);
select throws_ok($$select hrd_m2_ajukan(pg_temp.kirim(pg_temp.lama()))$$,
  'P0001','Setelah batas banding, hanya penolakan absensi ini yang bisa dibanding.','pengecualian hanya untuk penolakan yang nyata');
select lives_ok($$select hrd_m2_ajukan(pg_temp.kirim(pg_temp.lama(),'penolakan_absen'))$$,
  'penolakan sesudah tenggat dapat diajukan ketika sumber periode menegaskan terbuka');
select lives_ok($$select hrd_m2_ajukan(pg_temp.kirim(pg_temp.hari()-2,kosong=>'keduanya'))$$,
  'jadwal Masuk yang sah mendukung Banding ketika tanggal tanpa kejadian');
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select set_config('p47.uji_periode','true',true);
select throws_ok($$select hrd_m2_putuskan(jsonb_build_object('id',
  (select r->>'id' from jsonb_array_elements(hrd_m2_daftar('{}')) r where r->>'rincian'='penolakan_absen'),
  'putusan','Disetujui'))$$,'P0001','Periode gaji sudah ditutup.','HRD tidak dapat memutuskan setelah periode ditutup');
select set_config('p47.uji_periode','',true);
select throws_ok($$select hrd_m2_putuskan(jsonb_build_object('id',
  (select r->>'id' from jsonb_array_elements(hrd_m2_daftar('{}')) r where r->>'rincian'='penolakan_absen'),
  'putusan','Disetujui'))$$,'P0001','Status periode gaji belum tersedia.','HRD menunggu kepastian periode untuk koreksi TF 2');
select set_config('p47.uji_periode','false',true);
select lives_ok($$select hrd_m2_putuskan(jsonb_build_object('id',
  (select r->>'id' from jsonb_array_elements(hrd_m2_daftar('{}')) r where r->>'rincian'='penolakan_absen'),
  'putusan','Disetujui'))$$,'HRD dapat menyetujui koreksi penolakan');
select is((select r->>'info' from jsonb_array_elements(hrd_m2_daftar('{}')) r where r->>'rincian'='penolakan_absen'),
  'Koreksi masuk TF 2','persetujuan lewat tenggat tercatat untuk TF 2');
select lives_ok($$select hrd_m2_putuskan(jsonb_build_object('id',
  (select r->>'id' from jsonb_array_elements(hrd_m2_daftar('{}')) r where r->>'absen_kosong'='pulang'),
  'putusan','Disetujui'))$$,'HRD dapat menyetujui pengajuan jam kosong');
reset role;
select is((select count(*) from hrd.absen_kejadian where subjek_id='P47-crew'),2::bigint,'keputusan mempertahankan bukti mentah dan tidak membuat kejadian baru');
select is((select count(*) from hrd.pemberitahuan p join hrd.pengajuan a
   on p.alamat='/head-office/verifikasi-pengajuan/?banding='||a.id
   where p.penerima=pg_temp.uid('hrd') and a.pengaju='P47-crew' and a.absen_kosong='pulang'),
  1::bigint,'tepat satu pemberitahuan baru kepada HRD dengan tautan Banding terkait');
select is((select count(*) from hrd.pemberitahuan p join hrd.pengajuan a
   on p.alamat='/outlet/pengajuan-saya/?banding='||a.id
   where p.penerima=pg_temp.uid('crew') and a.pengaju='P47-crew' and a.absen_kosong='pulang'),
  1::bigint,'tepat satu pemberitahuan hasil kepada Crew dengan tautan Banding terkait');
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid('hrd')::text,true);
select throws_ok($$select hrd_m2_putuskan(jsonb_build_object('id',
  (select r->>'id' from jsonb_array_elements(hrd_m2_daftar('{}')) r where r->>'absen_kosong'='pulang'),
  'putusan','Disetujui'))$$,'P0001','Pengajuan sudah diputuskan atau tidak tersedia.','putusan ulang ditolak');
reset role;
select is((select count(*) from hrd.pemberitahuan p join hrd.pengajuan a
   on p.alamat='/outlet/pengajuan-saya/?banding='||a.id
   where p.penerima=pg_temp.uid('crew') and a.pengaju='P47-crew' and a.absen_kosong='pulang'),
  1::bigint,'putusan ulang tidak menggandakan lonceng');
select * from finish();
rollback;
