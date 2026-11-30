begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(8);

insert into public.undangan(alamat, peran)
values ('qa-p10a-inventory' || chr(64) || 'example.test', 'inventory'),
       ('qa-p10a-hrd' || chr(64) || 'example.test', 'hrd');
insert into auth.users(id, email, raw_app_meta_data)
select md5(alias)::uuid, alias || chr(64) || 'example.test', '{"provider":"google"}'
from (values ('qa-p10a-inventory'), ('qa-p10a-hrd')) as akun(alias);

insert into ck.bahan(id, sku, nama, status, dihapus_pada) values
  (md5('P10a bahan')::uuid, 'P10A-A', 'Bahan P10a', 'aktif', null),
  (md5('P10a nonaktif')::uuid, 'P10A-N', 'Bahan nonaktif P10a', 'nonaktif', null),
  (md5('P10a dihapus')::uuid, 'P10A-D', 'Bahan dihapus P10a', 'aktif', now());
insert into ck.produk(id, kode, nama, satuan_hasil, status)
values (md5('P10a produk')::uuid, 'P10A-P', 'Produk nonaktif P10a', 'pcs', 'nonaktif');

insert into ck.stok_opname(id, nomor, tanggal, status, dibuat_oleh)
select md5(nomor)::uuid, nomor, '2026-11-30', 'Draf', md5('qa-p10a-inventory')::uuid
from (values ('P10A-OP-ISI'), ('P10A-OP-KOSONG')) as d(nomor);
insert into ck.stok_terbuang(id, nomor, tanggal, status, dibuat_oleh)
select md5(nomor)::uuid, nomor, '2026-11-30', 'Draf', md5('qa-p10a-inventory')::uuid
from (values ('P10A-TB-ISI'), ('P10A-TB-KOSONG')) as d(nomor);

create temp table item_p10a(urutan integer, jenis ck.jenis_item, kunci text);
insert into item_p10a values
  (5, 'produk', 'P10a master hilang'), (4, 'bahan', 'P10a dihapus'), (2, 'bahan', 'P10a nonaktif'),
  (3, 'bahan', 'P10a bahan'), (1, 'produk', 'P10a produk');
insert into ck.stok_opname_baris(opname_id, urutan, jenis_item, item_id, rincian_satuan)
select md5('P10A-OP-ISI')::uuid, urutan, jenis, md5(kunci)::uuid, '{}' from item_p10a;
insert into ck.stok_terbuang_baris(terbuang_id, urutan, jenis_item, item_id, satuan, konversi)
select md5('P10A-TB-ISI')::uuid, urutan, jenis, md5(kunci)::uuid, 'pcs', 1 from item_p10a;

select ok((select reloptions @> array['security_barrier=true'] from pg_class where oid = 'ck_stok_opname'::regclass),
  'view Opname tetap security barrier');
select ok((select reloptions @> array['security_barrier=true'] from pg_class where oid = 'ck_stok_terbuang'::regclass),
  'view Terbuang tetap security barrier');

set local role authenticated;
select set_config('request.jwt.claim.sub', md5('qa-p10a-inventory')::uuid::text, true);
select is((select barang from ck_stok_opname where nomor = 'P10A-OP-ISI'),
  array['Produk nonaktif P10a', 'Bahan nonaktif P10a', 'Bahan P10a', 'Bahan dihapus P10a', null], 'Opname mempertahankan nama historis dan hanya mengosongkan master yang hilang');
select is((select barang from ck_stok_terbuang where nomor = 'P10A-TB-ISI'),
  array['Produk nonaktif P10a', 'Bahan nonaktif P10a', 'Bahan P10a', 'Bahan dihapus P10a', null], 'Terbuang mempertahankan nama historis dan hanya mengosongkan master yang hilang');
select is((select barang from ck_stok_opname where nomor = 'P10A-OP-KOSONG'),
  array[]::text[], 'Opname tanpa baris memiliki daftar kosong');
select is((select barang from ck_stok_terbuang where nomor = 'P10A-TB-KOSONG'),
  array[]::text[], 'Terbuang tanpa baris memiliki daftar kosong');

select set_config('request.jwt.claim.sub', md5('qa-p10a-hrd')::uuid::text, true);
select is((select count(*) from ck_stok_opname where nomor like 'P10A-%'), 0::bigint, 'HRD tidak dapat membaca Opname');
select is((select count(*) from ck_stok_terbuang where nomor like 'P10A-%'), 0::bigint, 'HRD tidak dapat membaca Terbuang');

select * from finish();
rollback;
