begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(10);

create function pg_temp.hari_ambil() returns date language sql stable as $$
  select (statement_timestamp() at time zone 'Asia/Jakarta')::date
$$;

delete from hrd.rute_pengecualian;
delete from hrd.rute_param;
select throws_ok($$select hrd.periksa_tanggal_ambil(pg_temp.hari_ambil())$$,
  'P0001','Jadwal rute Logistik kosong. Atur rute terlebih dahulu.','Jadwal kosong punya pesan sendiri');
select ok(hrd.opsi_ambil(null,true,false) @> '{"tanggal_otomatis":null}', 'Opsi kirim tanggal otomatis kosong');

insert into hrd.rute_param(hari,outlet,tiba)
values (extract(isodow from pg_temp.hari_ambil()),array['01'],array['09:30']::time[]);
select lives_ok($$select hrd.periksa_tanggal_ambil(pg_temp.hari_ambil())$$,'Hari reguler yang efektif diterima');
select is(hrd.opsi_ambil(null,true,false)->>'tanggal_otomatis',pg_temp.hari_ambil()::text,
  'Rute hari ini bisa dipakai bila masih berlaku');
select throws_ok($$select hrd.periksa_tanggal_ambil(pg_temp.hari_ambil()+1)$$,
  'P0001','Tanggal ini bukan hari rute Logistik.','Hari tanpa rute punya pesan sendiri');

insert into hrd.rute_pengecualian(tanggal,jenis)
values (pg_temp.hari_ambil(),'Tidak jalan'),(pg_temp.hari_ambil()+7,'Diganti');
select throws_ok($$select hrd.periksa_tanggal_ambil(pg_temp.hari_ambil())$$,
  'P0001','Tanggal pengambilan dibatalkan oleh Jadwal Khusus (Tidak jalan).','Tidak jalan dijelaskan');
select throws_ok($$select hrd.periksa_tanggal_ambil(pg_temp.hari_ambil()+7)$$,
  'P0001','Tanggal pengambilan diganti oleh Jadwal Khusus (Diganti).','Diganti dijelaskan');
select is(hrd.opsi_ambil(null,true,false)->>'tanggal_otomatis',(pg_temp.hari_ambil()+14)::text,
  'Otomatis melewati dua rute reguler yang batal');

delete from hrd.rute_param;
insert into hrd.rute_pengecualian(tanggal,jenis,outlet,tiba)
values (pg_temp.hari_ambil()+70,'Tambah rute',array['02'],array['10:00']::time[]);
select is(hrd.opsi_ambil(null,true,false)->>'tanggal_otomatis',(pg_temp.hari_ambil()+70)::text,
  'Rute tambahan jauh ditemukan meski jadwal reguler kosong');
select lives_ok($$select hrd.periksa_tanggal_ambil(pg_temp.hari_ambil()+70)$$,'Rute tambahan diterima untuk Manual');

select * from finish();
rollback;
