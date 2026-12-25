begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(10);

insert into public.undangan(alamat,peran) values ('qa-p151-owner' || chr(64) || 'example.test','owner');
insert into auth.users(id,email,raw_app_meta_data)
values (md5('qa-p151-owner')::uuid,'qa-p151-owner' || chr(64) || 'example.test','{"provider":"google"}');

create function pg_temp.jadwal() returns jsonb language sql as $$
  select '{"setiap":1,"periode":"hari","hari":[],"urutan":"pertama","tanggal":1,"bulanan":"hari","mulai":"2026-12-01"}'::jsonb
$$;
create function pg_temp.terjadwal(barang text) returns boolean language sql as $$
  select exists(select from jsonb_array_elements(ck_opname_hari_ini('2026-12-03')->'baris') r where r->>'nama'=barang)
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub',md5('qa-p151-owner')::uuid::text,true);
select ck_simpan_bahan(jsonb_build_object('nama','P151 ' || nama,'sku','P151-' || nama,'monitor',monitor,
  'frekuensi_opname',pg_temp.jadwal(),'satuan','[{"satuan":"g","konversi_ke_dasar":1}]'::jsonb))
from (values ('nyala',true),('mati',false)) b(nama,monitor);
create temp table resep_uji as select ck_acuan_baru('{"nama":"P151 produk","jenis":"Produk","satuan_hasil":"g"}') hasil;
select ck_ubah_jadwal_opname_produk((hasil->>'produk_id')::uuid,pg_temp.jadwal()) from resep_uji;

select ok(pg_temp.terjadwal('P151 nyala'),'Monitor menyala masuk jadwal');
select ok(not pg_temp.terjadwal('P151 mati'),'Monitor mati tidak masuk jadwal');
select ok(pg_temp.terjadwal('P151 produk'),'Produk tidak terpengaruh Monitor');
select is(ck_beranda('{}')->'opname'->'baris',ck_opname_hari_ini((ck_beranda('{}')->>'hari')::date)->'baris',
  'Beranda memakai daftar yang sama');
select ok(has_function_privilege('authenticated','public.ck_opname_hari_ini(date)','execute'),'authenticated tetap boleh');
select ok(not has_function_privilege('anon','public.ck_opname_hari_ini(date)','execute'),'anon tetap ditolak');

select ck_simpan_bahan(jsonb_build_object('nama','P151 data ' || nama,'sku','P151-D-' || nama,'min_stok',100,
  'frekuensi_opname',case when berjadwal then pg_temp.jadwal() end,'satuan','[{"satuan":"g","konversi_ke_dasar":1}]'::jsonb))
from (values ('berjadwal',true),('minus',true),('polos',false),('terhapus',true)) b(nama,berjadwal);
reset role;
update ck.bahan set dihapus_pada=now() where nama='P151 data terhapus';
update ck.stok_saldo s set saldo=case when b.nama='P151 data minus' then -1 else 50 end,status_stok='Normal'
from ck.bahan b where b.nama like 'P151 data %' and s.jenis_item='bahan' and s.item_id=b.id;

create function pg_temp.data_uji() returns table(nama text,monitor boolean,status text,lain jsonb) language sql as $$
  select b.nama::text,b.monitor,s.status_stok::text,
    jsonb_build_object('bahan',to_jsonb(b)-'monitor','saldo',s.saldo)
  from ck.bahan b join ck.stok_saldo s on s.jenis_item='bahan' and s.item_id=b.id
  where b.nama like 'P151 data %' order by b.nama
$$;
create temp table sebelum as select * from pg_temp.data_uji();
-- Jalankan ulang statement data dari migrasi asli, bukan salinannya.
do $$ begin
  execute (select s from supabase_migrations.schema_migrations m, unnest(m.statements) s
    where m.version='20261225010000' and s like '%update ck.bahan set monitor%');
end $$;

select results_eq('select nama,monitor,status from pg_temp.data_uji()',
  $$values ('P151 data berjadwal',true,'Di bawah Min'),('P151 data minus',true,'Minus'),
    ('P151 data polos',false,'Normal'),('P151 data terhapus',false,'Normal')$$,
  'Migrasi data hanya menyalakan bahan berjadwal yang belum dihapus');
select results_eq('select nama,lain from pg_temp.data_uji()','select nama,lain from sebelum order by nama',
  'Kolom bahan lain dan saldo tidak berubah');

update ck.stok_saldo s set saldo=-1,status_stok='Minus'
from ck.bahan b where b.nama in ('P151 data berjadwal','P151 data polos') and s.jenis_item='bahan' and s.item_id=b.id;
set local role authenticated;
select results_eq(
  $$select r->>'nama',(r->>'minimum')::numeric from jsonb_array_elements(ck_beranda('{}')->'stok') r
    where r->>'nama' in ('P151 data berjadwal','P151 data polos') order by 1$$,
  $$values ('P151 data berjadwal',100::numeric),('P151 data polos',null::numeric)$$,
  'Beranda hanya mengirim minimum bahan yang dimonitor');

select ck_impor_awal(jsonb_build_object('produk','[]'::jsonb,'supplier','[]'::jsonb,'bahan',jsonb_build_array(
  jsonb_build_object('nama','P151 impor','sku','P151-I','satuan','[{"satuan":"g","konversi_ke_dasar":1}]'::jsonb))));
select results_eq($$select monitor from ck_bahan where nama in ('P151 impor','P151 data polos')$$,
  $$values (false),(false)$$,'Impor dan bahan baru bawaan Monitor mati');

select * from finish();
rollback;
