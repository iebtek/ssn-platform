begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(17);

insert into public.undangan(alamat,peran)
select alias || chr(64) || 'example.test',peran::public.peran
from (values ('qa-p144-owner','owner'),('qa-p144-finance','finance'),('qa-p144-hrd','hrd')) u(alias,peran);
insert into auth.users(id,email,raw_app_meta_data)
select md5(alias)::uuid,alias || chr(64) || 'example.test','{"provider":"google"}'
from (values ('qa-p144-owner'),('qa-p144-finance'),('qa-p144-hrd')) u(alias);

create function pg_temp.jadwal() returns jsonb language sql as $$
  select '{"setiap":1,"periode":"minggu","hari":["Senin","Kamis"],"urutan":"pertama","tanggal":1,"bulanan":"hari","mulai":"2026-12-01"}'::jsonb
$$;
create function pg_temp.terjadwal() returns text[] language sql as $$
  select array(select r->>'nama' from jsonb_array_elements(ck_opname_hari_ini('2026-12-03')->'baris') r
    where r->>'nama' like 'P144 %' order by 1)
$$;

insert into ck.bahan(id,sku,nama,monitor,min_stok,frekuensi_opname,status,dihapus_pada)
select md5(sku)::uuid,sku,'P144 ' || nama,monitor,10,jadwal,status::ck.status_induk,dihapus
from (values
  ('P144-KURANG','kurang',false,pg_temp.jadwal(),'aktif',null::timestamptz),
  ('P144-MINUS','minus',false,pg_temp.jadwal(),'aktif',null),
  ('P144-CUKUP','cukup',false,pg_temp.jadwal(),'aktif',null),
  ('P144-NONAKTIF','nonaktif',false,pg_temp.jadwal(),'nonaktif',null),
  ('P144-HAPUS','terhapus',false,pg_temp.jadwal(),'aktif',now()),
  ('P144-KOSONG','tanpa jadwal',false,null,'aktif',null),
  ('P144-NULL','jadwal null',false,'null'::jsonb,'aktif',null),
  ('P144-NYALA','sudah menyala',true,pg_temp.jadwal(),'aktif',null)
) d(sku,nama,monitor,jadwal,status,dihapus);
insert into ck.stok_saldo(jenis_item,item_id,saldo,status_stok)
select 'bahan',md5(sku)::uuid,saldo,status
from (values ('P144-KURANG',5,'Normal'),('P144-MINUS',-1,'Minus'),('P144-CUKUP',20,'Normal'),
  ('P144-HAPUS',5,'Normal'),('P144-KOSONG',5,'Normal'),('P144-NYALA',5,'Normal')) d(sku,saldo,status)
on conflict (jenis_item,item_id) do update set saldo=excluded.saldo,status_stok=excluded.status_stok;
insert into ck.produk(kode,nama,jenis_produk,satuan_hasil,frekuensi_opname)
values ('P144-PRODUK','P144 produk','Produk','pak',pg_temp.jadwal());
create temp table bahan_awal as select * from ck.bahan;
create temp table saldo_awal as select jenis_item,item_id,saldo from ck.stok_saldo;

set local role authenticated;
select set_config('request.jwt.claim.sub',md5('qa-p144-owner')::uuid::text,true);
select is(pg_temp.terjadwal(),array['P144 produk','P144 sudah menyala'],
  'sebelum: Monitor mati tidak masuk jadwal, Produk tetap masuk');

reset role;
\ir fixtures/p144_nyalakan_monitor.inc

select is(array(select b.nama::text from ck.bahan b join bahan_awal a using(id)
    where b.monitor and not a.monitor and b.nama like 'P144 %' order by 1),
  array['P144 cukup','P144 kurang','P144 minus','P144 nonaktif'],
  'hanya bahan belum dihapus, berjadwal objek, dan Monitor mati yang dinyalakan');
select is((select count(*)::int from ck.bahan b join bahan_awal a using(id)
    where to_jsonb(b)-'monitor' is distinct from to_jsonb(a)-'monitor'),0,'kolom bahan lain tidak berubah');
select is((select count(*)::int from ck.stok_saldo s join saldo_awal a using(jenis_item,item_id)
    where s.saldo is distinct from a.saldo),0,'saldo tidak berubah');
select is(array(select b.sku || ':' || s.status_stok from ck.stok_saldo s join ck.bahan b on b.id=s.item_id
    where b.nama like 'P144 %' order by 1),
  array['P144-CUKUP:Normal','P144-HAPUS:Normal','P144-KOSONG:Normal','P144-KURANG:Di bawah Min',
    'P144-MINUS:Minus','P144-NYALA:Normal'],
  'status stok dihitung ulang hanya untuk bahan yang berubah');

set local role authenticated;
select is(pg_temp.terjadwal(),
  array['P144 cukup','P144 kurang','P144 minus','P144 produk','P144 sudah menyala'],
  'sesudah: Monitor menyala masuk jadwal, nonaktif dan terhapus tetap tidak');
create temp table baru as select ck_simpan_bahan(jsonb_build_object('nama','P144 baru','sku','P144-BARU',
  'min_stok',7,'frekuensi_opname',pg_temp.jadwal(),
  'satuan','[{"satuan":"g","konversi_ke_dasar":1}]'::jsonb)) id;
select is((select monitor from ck_bahan where id=(select id from baru)),false,'bahan baru: Monitor bawaan mati');
select is((select jsonb_build_array(min_stok,frekuensi_opname) from ck_bahan where id=(select id from baru)),
  jsonb_build_array(7,pg_temp.jadwal()),'minimum dan jadwal tetap tersimpan saat Monitor mati');
select ok(not 'P144 baru'=any(pg_temp.terjadwal()),'jadwal tersimpan tetapi tidak aktif');

reset role;
update ck.bahan set monitor=false where sku in ('P144-MINUS','P144-KURANG');
set local role authenticated;
select is(pg_temp.terjadwal(),array['P144 cukup','P144 produk','P144 sudah menyala'],
  'mematikan Monitor mengeluarkan bahan dari jadwal');
select is(array(select r->>'nama' from jsonb_array_elements(ck_beranda()->'jadwal') r
    where r->>'nama' like 'P144 %' order by 1),array['P144 cukup','P144 sudah menyala'],
  'daftar jadwal lama Beranda ikut Monitor');
select is((select r->'minimum' from jsonb_array_elements(ck_beranda()->'stok') r where r->>'nama'='P144 minus'),
  'null'::jsonb,'Beranda: stok minus tetap tampil tanpa minimum');

select set_config('request.jwt.claim.sub',md5('qa-p144-finance')::uuid::text,true);
select lives_ok($$select ck_opname_hari_ini()$$,'Finance tetap boleh membaca jadwal');
select lives_ok($$select ck_beranda()$$,'Finance tetap boleh membaca Beranda');
select set_config('request.jwt.claim.sub',md5('qa-p144-hrd')::uuid::text,true);
select throws_ok($$select ck_opname_hari_ini()$$,'42501','AKSES_DITOLAK','akun luar CK tetap ditolak');
reset role;
select ok(not has_function_privilege('anon','public.ck_opname_hari_ini(date)','execute'),'anon tanpa hak eksekusi');
select ok(not has_function_privilege('authenticated','ck.ck_beranda(jsonb)','execute'),
  'fungsi Beranda dalam tetap tertutup');

select * from finish();
rollback;
