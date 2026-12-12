begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(26);

create or replace function public.peran_saya() returns public.peran
language sql stable security definer set search_path='' as $$
  select current_setting('p50.peran',true)::public.peran
$$;

insert into hrd.outlet(id,nama,aktif) values ('UJI-P50','Outlet Fiktif P50',true);

create function pg_temp.p50_jam(p_perubahan jsonb default '{}') returns jsonb
language sql as $$
  select jsonb_build_object(
    'outlet_id','00','berlaku_mulai',((statement_timestamp() at time zone 'Asia/Jakarta')::date+2),
    'jam_masuk','07:30','jam_pulang','15:30','toleransi_telat_menit',5,
    'batas_pulang_cepat_menit',0,'mode_lembur','per_jam','nominal_lembur',7000,
    'alasan','Jadwal uji CK','revisi',null) || p_perubahan
$$;

select ok(not has_table_privilege('authenticated','hrd.jam_kerja_outlet_audit','select')
  and (select relrowsecurity from pg_class where oid='hrd.jam_kerja_outlet_audit'::regclass),
  'Audit jam privat dengan RLS');
select ok(not has_table_privilege('authenticated','hrd.jam_kerja_outlet','insert,update')
  and (select relrowsecurity from pg_class where oid='hrd.jam_kerja_outlet'::regclass),
  'Tabel jam tetap privat dengan RLS dan tanpa izin tulis langsung');
select ok(not has_function_privilege('anon','public.hrd_baca_jam_kerja_jadwal()','execute')
  and not has_function_privilege('anon','public.hrd_simpan_jam_kerja_jadwal(jsonb)','execute'),
  'Anon tidak dapat membaca atau mengubah');

set local role authenticated;
set local p50.peran='hrd';
select ok((select (o#>>'{aktif,nominal_lembur}',o#>>'{aktif,mode_lembur}',o#>>'{aktif,batas_pulang_cepat_menit}')
  =('6500','per_jam','0') from jsonb_array_elements(hrd_baca_jam_kerja_jadwal()->'outlet') o
  where o->>'id'='00'),'CK membaca nilai awal dari P46');
select ok(exists(select from jsonb_array_elements(hrd_baca_jam_kerja_jadwal()->'outlet') o
  where o->>'id'='UJI-P50' and o->'aktif'='null'::jsonb),'Outlet baru ditampilkan tanpa aturan palsu');
select lives_ok($$select hrd_simpan_jam_kerja_jadwal(pg_temp.p50_jam())$$,'HRD menyimpan versi mendatang');
select is(hrd_jam_kerja_efektif('00')->>'jam_masuk','07:00:00','Versi mendatang belum berlaku hari ini');
select is(hrd_jam_kerja_efektif('00',(pg_temp.p50_jam()->>'berlaku_mulai')::date-1)->>'nominal_lembur',
  '6500','Hari sebelum perubahan tetap memakai versi awal dari P46');
select is(hrd_jam_kerja_efektif('00',(pg_temp.p50_jam()->>'berlaku_mulai')::date)->>'nominal_lembur',
  '7000','Pembaca Absensi memakai versi saat tanggal berlaku');
select ok(exists(select from jsonb_array_elements(hrd_baca_jam_kerja_jadwal()->'outlet') o
  where o->>'id'='00' and o#>>'{mendatang,0,jam_masuk}'='07:30:00'),'Versi mendatang terlihat di layar');
select lives_ok($$select hrd_simpan_jam_kerja_jadwal(pg_temp.p50_jam())$$,'Ulangi penyimpanan yang sama');
select throws_ok($$select hrd_simpan_jam_kerja_jadwal(pg_temp.p50_jam('{"nominal_lembur":8000}'))$$,
  'P0001','Jam kerja pada tanggal ini sudah diubah. Muat ulang sebelum menyimpan.','Versi usang ditolak');
select lives_ok($$
  select hrd_simpan_jam_kerja_jadwal(pg_temp.p50_jam(
    jsonb_build_object('nominal_lembur',8000,'revisi',o#>'{mendatang,0,diubah_pada}','alasan','Koreksi uji CK')))
  from jsonb_array_elements(hrd_baca_jam_kerja_jadwal()->'outlet') o where o->>'id'='00'
  $$,'Revisi terakhir dapat diubah pada tanggal yang sama');
select is(hrd_jam_kerja_efektif('00',(pg_temp.p50_jam()->>'berlaku_mulai')::date)->>'nominal_lembur','8000',
  'Versi terbaru pada tanggal yang sama terbaca');
select throws_ok($$select hrd_simpan_jam_kerja_jadwal(pg_temp.p50_jam('{"berlaku_mulai":"2000-01-01"}'))$$,
  'P0001','Tanggal berlaku paling awal adalah hari ini.','Tanggal lampau ditolak');
select throws_ok($$select hrd_simpan_jam_kerja_jadwal(pg_temp.p50_jam('{"jam_pulang":"07:00"}'))$$,
  'P0001','Jam pulang harus setelah jam masuk pada hari yang sama.','Jam pulang sebelum masuk ditolak');
select throws_ok($$select hrd_simpan_jam_kerja_jadwal(pg_temp.p50_jam('{"toleransi_telat_menit":1440}'))$$,
  'P0001','Angka pengaturan di luar rentang yang bisa disimpan.','Toleransi melebihi batas ditolak');
select throws_ok($$select hrd_simpan_jam_kerja_jadwal(pg_temp.p50_jam('{"alasan":" "}'))$$,
  'P0001','Isi alasan perubahan hingga 480 karakter.','Alasan kosong ditolak');

set local p50.peran='owner';
select lives_ok($$
  select hrd_simpan_jam_kerja_jadwal(pg_temp.p50_jam(
    jsonb_build_object('outlet_id','UJI-P50','mode_lembur','per_hari','nominal_lembur',0,
      'berlaku_mulai',hrd_baca_jam_kerja_jadwal()->>'hari_ini')))
  $$,'Owner mengatur Outlet baru mulai hari ini dengan nominal nol');
set local p50.peran='manager';
select is(hrd_baca_jam_kerja_jadwal()->>'boleh_ubah','true','Manager mendapat akses ubah Jam Kerja');
select lives_ok($$
  select hrd_simpan_jam_kerja_jadwal(pg_temp.p50_jam('{"outlet_id":"01","nominal_lembur":7100}')-'revisi')
  $$,'Manager bisa menyimpan versi baru tanpa kunci revisi');
select is(hrd_jam_kerja_efektif('01',(pg_temp.p50_jam()->>'berlaku_mulai')::date)->>'nominal_lembur',
  '7100','Jam kerja yang disimpan Manager terbaca');
select throws_ok($$
  select hrd_simpan_jam_kerja_jadwal(pg_temp.p50_jam('{"outlet_id":"01","nominal_lembur":7200}')-'revisi')
  $$,'P0001','Jam kerja pada tanggal ini sudah diubah. Muat ulang sebelum menyimpan.','Versi yang sudah ada tidak bisa ditimpa tanpa revisi');
select lives_ok($$
  select hrd_simpan_jam_kerja_jadwal(pg_temp.p50_jam(
    jsonb_build_object('outlet_id','01','nominal_lembur',7200,'revisi',o#>'{mendatang,0,diubah_pada}')))
  from jsonb_array_elements(hrd_baca_jam_kerja_jadwal()->'outlet') o where o->>'id'='01'
  $$,'Manager bisa mengubah versi dengan kunci revisi terbaru');
set local p50.peran='crew';
select throws_ok($$select hrd_baca_jam_kerja_jadwal()$$,'42501','AKSES_DITOLAK','Crew tidak dapat membuka semua Outlet');

reset role;
select results_eq(
  $$select concat_ws('/',alasan,sebelum->>'nominal_lembur',sesudah->>'nominal_lembur')
    from hrd.jam_kerja_outlet_audit where outlet_id='00' order by id$$,
  $$values ('Jadwal uji CK/6500/7000'),('Koreksi uji CK/7000/8000')$$,
  'Audit mencatat alasan dan nilai sebelum-sesudah tanpa duplikat');
select * from finish();
rollback;
