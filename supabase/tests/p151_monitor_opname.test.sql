begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(6);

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

select * from finish();
rollback;
