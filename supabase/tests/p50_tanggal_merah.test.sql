begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(16);

select is((select schedule from cron.job where jobname='hrd-minta-tanggal-merah' and active and database=current_database()),
  '0 22 * * *','Jadwal pengambilan kalender aktif di database postgres');
select is((select schedule from cron.job where jobname='hrd-terima-tanggal-merah' and active and database=current_database()),
  '5 22 * * *','Jadwal penerimaan respons aktif di database postgres');

create or replace function public.peran_saya() returns public.peran
language sql stable security definer set search_path='' as $$
  select 'hrd'::public.peran
$$;

create function pg_temp.p50_kalender(p_awal integer,p_akhir integer)
returns text language sql as $$
  select E'BEGIN:VCALENDAR\r\nVERSION:2.0\r\n' || string_agg(
    E'BEGIN:VEVENT\r\nDTSTART;VALUE=DATE:203002' || lpad(i::text,2,'0') ||
    E'\r\nSUMMARY:Hari uji\r\n kalender ' || i || E'\r\nEND:VEVENT\r\n','' order by i) || E'END:VCALENDAR\r\n'
  from generate_series(p_awal,p_akhir) i
$$;

select is((select keterangan from hrd.baca_kalender_merah(pg_temp.p50_kalender(1,12)) where tanggal='2030-02-09'),
  'Hari ujikalender 9','Lanjutan baris iCalendar dibaca');
select is((select count(*) from hrd.baca_kalender_merah(
  E'BEGIN:VCALENDAR\nBEGIN:VEVENT\nDTSTART;VALUE=DATE:20300131\nDTEND;VALUE=DATE:20300203\nSUMMARY:Libur uji\nEND:VEVENT\nEND:VCALENDAR')),
  3::bigint,'Libur beberapa hari dibaca hingga sehari sebelum DTEND');
select lives_ok($$select hrd.simpan_sinkron_merah('2030-02-01',pg_temp.p50_kalender(1,12))$$,'Kalender awal disimpan');
select is((select count(*) from hrd.tanggal_merah_jadwal('2030-02-01')),10::bigint,'Tanggal dari Google dibatasi sepuluh');

set local role authenticated;
select lives_ok($$select hrd_ubah_tanggal_merah_jadwal('2030-02-20','Libur Uji Manual')$$,'HRD bisa menambah saat kuota diisi Google');
select lives_ok($$select hrd_ubah_tanggal_merah_jadwal('2030-02-21','Libur Uji Manual Kedua')$$,'Tanggal khusus kedua disimpan');
select lives_ok($$select hrd_ubah_tanggal_merah_jadwal('2030-02-01')$$,'HRD bisa menghapus tanggal Google');
reset role;

select lives_ok($$select hrd.simpan_sinkron_merah('2030-02-01',pg_temp.p50_kalender(1,13))$$,'Sinkron ulang berhasil');
select is((select count(*) from hrd.tanggal_merah_jadwal('2030-02-01') where sumber='hrd'),2::bigint,'Sumber HRD dipertahankan');
select is((select count(*) from hrd.tanggal_merah_jadwal('2030-02-01') where sumber='google'),8::bigint,'Sisa kuota diisi Google');
select is((select count(*) from hrd.tanggal_merah_jadwal('2030-02-01') where tanggal='2030-02-01'),0::bigint,'Tanggal terhapus tidak muncul lagi');
select throws_ok($$select hrd.simpan_sinkron_merah('2030-02-01','galat')$$,
  'P0001','Format kalender tidak cocok.','Sumber rusak ditolak');
select is((select count(*) from hrd.tanggal_merah_jadwal('2030-02-01')),10::bigint,'Kalender terakhir bertahan setelah galat');

insert into hrd.jadwal_merah_manual(tanggal,keterangan) select date '2030-02-01'+i,'Tambahan uji' from generate_series(8,15) i;
set local role authenticated;
select throws_ok($$select hrd_ubah_tanggal_merah_jadwal('2030-02-25','Libur tambahan')$$,
  'P0001','Tanggal merah maksimal 10 per bulan.','Tambahan HRD ke-11 ditolak');
select * from finish();
rollback;
