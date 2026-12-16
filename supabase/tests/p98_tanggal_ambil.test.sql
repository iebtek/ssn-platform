begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
set local timezone='America/Los_Angeles';
select plan(14);

-- Pertahankan tanggal laporan pada cek kalender. Validasi simpan memakai Selasa yang masih akan datang.
create function pg_temp.selasa_untuk_simpan() returns date language sql stable as $$
  select greatest(date '2026-12-22', mulai+((2-extract(isodow from mulai)::int+7)%7))
  from (select (transaction_timestamp() at time zone 'Asia/Jakarta')::date + 1 as mulai) wib
$$;

delete from hrd.rute_pengecualian
where tanggal in (date '2026-12-22',pg_temp.selasa_untuk_simpan());
delete from hrd.rute_param;
insert into hrd.rute_param(hari,outlet,tiba)
values (2,array['01'],array['09:30']::time[]);

select is(extract(isodow from date '2026-12-22')::int,2,'22 Des 2026 adalah Selasa');
select is((timestamptz '2026-12-21 17:00:00+00' at time zone 'Asia/Jakarta')::date,date '2026-12-22',
  'Hari Selasa sudah mulai pukul 17.00 UTC pada Senin');
select is(hrd.opsi_ambil(null,true,false)->'hari','[2]'::jsonb,'Opsi untuk layar memuat hari Selasa');
select is((select outlet from hrd.rute_logistik(date '2026-12-22')),array['01'],'Reguler saja menghasilkan rute 22 Des');
select lives_ok($$select hrd.periksa_tanggal_ambil(pg_temp.selasa_untuk_simpan())$$,'Reguler saja diterima oleh validasi PO');

insert into hrd.rute_pengecualian(tanggal,jenis)
select distinct tanggal,'Tidak jalan' from (values (date '2026-12-22'),(pg_temp.selasa_untuk_simpan())) uji(tanggal);
select is(hrd.opsi_ambil(null,true,false)#>>'{pengecualian,2026-12-22}','Tidak jalan','Opsi untuk layar mengirim pengecualian');
select is((select outlet from hrd.rute_logistik(date '2026-12-22')),array[]::text[],'Tidak jalan mengosongkan rute Selasa');
select throws_ok($$select hrd.periksa_tanggal_ambil(pg_temp.selasa_untuk_simpan())$$,
  'P0001','Tanggal pengambilan dibatalkan oleh Jadwal Khusus (Tidak jalan).','Tidak jalan memicu galat tanggal');

update hrd.rute_pengecualian set jenis='Diganti' where tanggal in (date '2026-12-22',pg_temp.selasa_untuk_simpan());
select throws_ok($$select hrd.periksa_tanggal_ambil(pg_temp.selasa_untuk_simpan())$$,
  'P0001','Tanggal pengambilan diganti oleh Jadwal Khusus (Diganti).','Diganti juga memicu galat tanggal');

update hrd.rute_pengecualian set jenis='Tambah rute',outlet=array['02'],tiba=array['11:00']::time[]
where tanggal in (date '2026-12-22',pg_temp.selasa_untuk_simpan());
select is((select outlet from hrd.rute_logistik(date '2026-12-22')),array['01','02'],'Tambah rute melengkapi rute Selasa');
select lives_ok($$select hrd.periksa_tanggal_ambil(pg_temp.selasa_untuk_simpan())$$,'Tambah rute diterima walau tidak ada jam berangkat');

delete from hrd.rute_param;
select is(hrd.opsi_ambil(null,true,false)->'hari','[]'::jsonb,'Tanpa baris reguler, opsi hari kosong');
select lives_ok($$select hrd.periksa_tanggal_ambil(pg_temp.selasa_untuk_simpan())$$,'Jadwal tambahan saja diterima');

delete from hrd.rute_pengecualian where tanggal in (date '2026-12-22',pg_temp.selasa_untuk_simpan());
select throws_ok($$select hrd.periksa_tanggal_ambil(pg_temp.selasa_untuk_simpan())$$,
  'P0001','Jadwal rute Logistik kosong. Atur rute terlebih dahulu.','Tanpa rute reguler maupun tambahan, tanggal ditolak');

select * from finish();
rollback;
