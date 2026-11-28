begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(11);

insert into public.undangan(alamat, peran)
values ('qa-p7t-tap' || chr(64) || 'example.test', 'inventory'),
       ('qa-p7t-hrd' || chr(64) || 'example.test', 'hrd');
insert into auth.users(id, email, raw_app_meta_data)
select md5(alias)::uuid, alias || chr(64) || 'example.test', '{"provider":"google"}'
from (values ('qa-p7t-tap'), ('qa-p7t-hrd')) as akun(alias);
create function pg_temp.pratinjau(tanggal date, barang uuid[])
returns table(tanggal_opname date, jumlah_barang integer)
language sql as $$
  select * from public.ck_pratinjau_telat_input(jsonb_build_object('tanggal_dokumen',tanggal,'barang',barang))
$$;
set local role authenticated;
select set_config('request.jwt.claim.sub', md5('qa-p7t-tap')::uuid::text, true);

create temp table barang_uji as
select ck_simpan_bahan(jsonb_build_object(
  'nama', 'Bahan P7t ' || kode, 'sku', 'P7T-' || kode,
  'satuan', '[{"satuan":"g","konversi_ke_dasar":1}]'::jsonb
)) as id, kode
from (values ('A'), ('B')) as contoh(kode);

create temp table awal_uji as
select ck_simpan_opname(jsonb_build_object('tanggal','2026-11-19',
  'baris',jsonb_agg(jsonb_build_object('item_id',id,'rincian_satuan','{"g":100}'::jsonb)))) as hasil
from barang_uji;

select is(
  (select jumlah_barang from pg_temp.pratinjau('2026-11-19', array(select id from barang_uji))),
  0, 'stok Awal pada tanggal sama tidak menjadi patokan'
);
create temp table opname_uji as
select ck_simpan_opname(jsonb_build_object('tanggal', case when kode='A' then '2026-11-21' else '2026-11-22' end,
  'baris',jsonb_build_array(jsonb_build_object('item_id',id,'rincian_satuan','{"g":90}'::jsonb)))) as hasil, kode
from barang_uji;
create temp table draf_uji as
select ck_simpan_opname(jsonb_build_object('tanggal','2026-11-25','draf',true,
  'baris',jsonb_build_array(jsonb_build_object('item_id',id,'rincian_satuan','{"g":88}'::jsonb)))) as hasil
from barang_uji where kode='A';

select is((select jumlah_barang from pg_temp.pratinjau('2026-11-21', array(select id from barang_uji))),
  2, 'tanggal yang sama ikut terhitung');
select is((select tanggal_opname from pg_temp.pratinjau('2026-11-20', array(select id from barang_uji))),
  '2026-11-22'::date, 'ambil tanggal terakhir dari semua barang terdampak');
select is((select jumlah_barang from pg_temp.pratinjau('2026-11-22', array(select id from barang_uji))),
  1, 'barang yang opname terakhirnya lebih awal tidak masuk hitungan');
select is((select jumlah_barang from pg_temp.pratinjau('2026-11-23', array(select id from barang_uji))),
  0, 'draf tidak menjadi patokan');
select is((select jumlah_barang from pg_temp.pratinjau('2026-11-20', array(select id from barang_uji where kode='A') ||
  array(select id from barang_uji where kode='A'))), 1, 'barang kembar dihitung sekali');

create temp table void_uji as
select ck_void_opname(jsonb_build_object('id', hasil->>'id', 'alasan_void', 'Uji patokan dibatalkan'))
from opname_uji where kode='B';
select is((select tanggal_opname from pg_temp.pratinjau('2026-11-20', array(select id from barang_uji))),
  '2026-11-21'::date, 'patokan Void dikecualikan');

-- Bahan A sudah bersaldo 90 g. Hitung fisik lagi dengan jumlah yang sama.
create temp table opname_nol_uji as
select ck_simpan_opname(jsonb_build_object('tanggal','2026-11-23',
  'baris',jsonb_build_array(jsonb_build_object('item_id',id,'rincian_satuan','{"g":90}'::jsonb)))) as hasil
from barang_uji where kode='A';
select is((select perubahan::numeric from ck_kartu_stok
  where posisi_id=(select (hasil->>'id')::uuid from opname_nol_uji)
    and jenis_mutasi='count' and kolom_daftar='Selisih Hitung'),
  0::numeric, 'opname final selisih nol tetap menulis Selisih Hitung ke kartu stok');
select results_eq(
  $$select tanggal_opname, jumlah_barang from pg_temp.pratinjau('2026-11-23', array(select id from barang_uji))$$,
  $$values ('2026-11-23'::date, 1)$$,
  'dokumen pada tanggal opname selisih nol tetap memicu peringatan untuk satu barang'
);
select is((select jumlah_barang from pg_temp.pratinjau('2026-11-24', array(select id from barang_uji))),
  0, 'dokumen setelah opname selisih nol tidak memicu peringatan');

select set_config('request.jwt.claim.sub', md5('qa-p7t-hrd')::uuid::text, true);
select throws_ok($$select * from pg_temp.pratinjau('2026-11-20', array(select id from barang_uji))$$,
  '42501', 'AKSES_DITOLAK', 'HRD tidak mendapat data patokan CK');

select * from finish();
rollback;
