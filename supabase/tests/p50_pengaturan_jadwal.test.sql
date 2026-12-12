begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(25);

-- Suntik peran sesudah batas autentikasi. E2E memakai sesi aplikasi biasa.
-- Penggantian fungsi dan seluruh data uji dibatalkan di akhir transaksi ini.
create or replace function public.peran_saya() returns public.peran
language sql stable security definer set search_path='' as $$
  select current_setting('p50.peran', true)::public.peran
$$;

create function pg_temp.p50_impor(p_omzet numeric default 1500000) returns jsonb language sql as $$
  select jsonb_build_array(jsonb_build_object('outlet_id','01','omzet',p_omzet,'transaksi',2,
    'hari',jsonb_build_array(jsonb_build_object('tanggal','2026-01-05','omzet',1500000,'transaksi',2))))
$$;
create function pg_temp.p50_simpan(p_tab text, perubahan jsonb) returns jsonb language sql as $$
  select jsonb_build_object('tab',p_tab,'hari_ini',cfg->'hari_ini','revisi',cfg->p_tab->'revisi',
    'aturan',(cfg->p_tab->'aturan')||perubahan) from hrd_baca_pengaturan_jadwal() cfg
$$;

select ok((select bool_and(relrowsecurity) from pg_class
  where oid in ('hrd.jadwal_denda'::regclass,'hrd.jadwal_kebutuhan'::regclass,'hrd.jadwal_omzet'::regclass,
    'hrd.jadwal_omzet_abaikan'::regclass,'hrd.jadwal_merah_google'::regclass,'hrd.jadwal_merah_manual'::regclass)),
  'Enam tabel memakai RLS');
select ok(not has_table_privilege('authenticated','hrd.jadwal_omzet','insert')
  and not has_function_privilege('anon','public.hrd_baca_pengaturan_jadwal(date)','execute'),
  'Tabel tertutup dan RPC hanya untuk akun masuk');

set local role authenticated;
set local p50.peran='hrd';
select is(hrd_baca_pengaturan_jadwal()#>>'{denda,aturan,jenjang,1,nominal}','25000','Denda awal aktif');
select lives_ok($$select hrd_simpan_pengaturan_jadwal(pg_temp.p50_simpan('denda','{"lebih_dari":6}'))$$,'HRD dapat mengubah denda');
select is(hrd_baca_pengaturan_jadwal('2026-01-01')#>>'{denda,aturan,lebih_dari}','5','Denda tanggal lampau tetap versi awal');
select throws_ok($$select hrd_simpan_pengaturan_jadwal(pg_temp.p50_simpan('denda','{"lebih_dari":32}'))$$,
  'P0001','Angka pengaturan di luar rentang yang bisa disimpan.','Denda di luar batas ditolak');
select throws_ok($$select hrd_simpan_pengaturan_jadwal(pg_temp.p50_simpan('kebutuhan',
  '{"tangga":[{"omzet":0,"orang":3},{"omzet":0,"orang":4}],"cek_kasir":true}'))$$,
  'P0001','Urutkan ambang dari yang terkecil tanpa duplikat dan nilai yang tidak turun.','Ambang ganda ditolak');
select is(hrd_baca_pengaturan_jadwal()#>>'{kebutuhan,aturan,cek_kasir}','false','Saklar tetap mati setelah kelompok gagal');
select lives_ok($$select hrd_simpan_pengaturan_jadwal(pg_temp.p50_simpan('kebutuhan','{"pengali_merah":1.4,"cek_kasir":true}'))$$,
  'Pengali dan saklar disimpan satu kelompok');
select ok(hrd_baca_pengaturan_jadwal()#>>'{kebutuhan,aturan,cek_kasir}'='true'
  and hrd_baca_pengaturan_jadwal()#>>'{kebutuhan,aturan,pengali_merah}'='1.4','Kedua pengaturan terbaca dari satu versi');
select throws_ok($$select hrd_simpan_pengaturan_jadwal(pg_temp.p50_simpan('kebutuhan','{"pengali_merah":1.5}')||'{"revisi":1}')$$,
  'P0001','Pengaturan sudah diubah. Muat ulang sebelum menyimpan.','Revisi usang tidak menimpa aturan');
select is(hrd_impor_omzet_jadwal(pg_temp.p50_impor()),1,'Impor diterima');
select lives_ok($$select hrd_abaikan_omzet_jadwal('2026-01-05',true)$$,'Abaikan ditandai pada tanggal');
select is(hrd_impor_omzet_jadwal(pg_temp.p50_impor()),1,'Impor ulang diterima');
select ok(jsonb_array_length(hrd_baca_bulan_jadwal('2026-02-01')->'omzet')=1
  and hrd_baca_bulan_jadwal('2026-02-01')->'abaikan'='["2026-01-05"]','Impor tidak ganda dan Abaikan tetap');
select throws_ok($$
  select hrd_impor_omzet_jadwal(
    jsonb_set(pg_temp.p50_impor(),'{0,hari,0,tanggal}','"2026-01-06"') ||
    jsonb_set(pg_temp.p50_impor(1501000),'{0,outlet_id}','"02"'))
  $$,'P0001','Total impor tidak cocok dengan rincian harian.','Berkas kedua yang tidak cocok membatalkan kelompok');
select is(jsonb_array_length(hrd_baca_bulan_jadwal('2026-02-01')->'omzet'),1,'Tidak ada data parsial');

set local p50.peran='manager';
select is(hrd_baca_pengaturan_jadwal()->>'boleh_ubah','false','Manager hanya membaca pengaturan selain Jam Kerja');
select throws_ok($$select hrd_simpan_pengaturan_jadwal(pg_temp.p50_simpan('denda','{"lebih_dari":7}'))$$,
  '42501','AKSES_DITOLAK','Manager tidak dapat mengubah denda');
select throws_ok($$select hrd_simpan_pengaturan_jadwal(pg_temp.p50_simpan('kebutuhan','{"pengali_merah":1.5,"cek_kasir":false}'))$$,
  '42501','AKSES_DITOLAK','Manager tidak dapat mengubah kebutuhan orang dan saklar');
select throws_ok($$select hrd_abaikan_omzet_jadwal('2026-01-05',false)$$,
  '42501','AKSES_DITOLAK','Manager tidak dapat mengubah Abaikan');
select throws_ok($$select hrd_ubah_tanggal_merah_jadwal('2026-01-04','Uji')$$,
  '42501','AKSES_DITOLAK','Manager tidak dapat mengubah tanggal merah');
select throws_ok($$select hrd_impor_omzet_jadwal(pg_temp.p50_impor())$$,'42501','AKSES_DITOLAK','Manager tidak dapat mengimpor');
set local p50.peran='crew';
select throws_ok($$select hrd_baca_bulan_jadwal('2026-02-01')$$,'42501','AKSES_DITOLAK','Crew tidak dapat membaca omzet');
set local p50.peran='finance';
select throws_ok($$select hrd_ubah_tanggal_merah_jadwal('2026-01-04','Uji')$$,'42501','AKSES_DITOLAK','Finance tidak dapat mengubah tanggal merah');

select * from finish();
rollback;
