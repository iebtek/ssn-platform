begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(8);

insert into public.undangan(alamat, peran)
select 'p10b-tap-' || r || chr(64) || 'example.test', r
from unnest(array['owner', 'logistik']::public.peran[]) r;
insert into auth.users(id, email, raw_app_meta_data)
select md5('p10b-tap-' || r)::uuid, 'p10b-tap-' || r || chr(64) || 'example.test', '{"provider":"google"}'
from unnest(array['owner', 'logistik']::public.peran[]) r;

set local role authenticated;
select set_config('request.jwt.claim.sub', md5('p10b-tap-owner')::uuid::text, true);
select ck_impor_awal('{
  "bahan":[
    {"nama":"Tepung P10b TAP","kategori":"Kategori P10b TAP","satuan":[{"satuan":"g","konversi_ke_dasar":"1"}]},
    {"nama":"Gula P10b TAP","kategori":"Kategori P10b TAP","satuan":[{"satuan":"g","konversi_ke_dasar":"1"}]}
  ],
  "produk":[],
  "supplier":[{"nama":"Pemasok P10b TAP"}]
}');
create temp table p10b_payload as
select jsonb_build_object(
  'tanggal', '2040-01-04', 'draf', true, 'supplier_id', s.id,
  'baris', jsonb_agg(jsonb_build_object('bahan_id', b.id, 'satuan', 'g', 'qty', 2, 'harga_satuan', 100) order by b.nama desc)
) d
from ck_supplier s cross join ck_bahan b
where s.nama = 'Pemasok P10b TAP' and b.nama in ('Tepung P10b TAP', 'Gula P10b TAP')
group by s.id;
create temp table p10b_dokumen as
select (ck_simpan_po(d)->>'id')::uuid po,
  (ck_simpan_faktur(d || '{"nomor_supplier":"P10B-TAP"}')->>'id')::uuid faktur,
  (ck_simpan_po(d || '{"baris":[]}')->>'id')::uuid kosong
from p10b_payload;

select is((select barang from ck_purchase_order where id = (select po from p10b_dokumen)),
  array['Tepung P10b TAP', 'Gula P10b TAP']::text[], 'Barang PO mengikuti urutan baris');
select is((select barang from ck_faktur where id = (select faktur from p10b_dokumen)),
  array['Tepung P10b TAP', 'Gula P10b TAP']::text[], 'Barang Faktur mengikuti urutan baris');
select is((select barang from ck_purchase_order where id = (select kosong from p10b_dokumen)),
  array[]::text[], 'Draf tanpa baris mengembalikan array kosong');
select is((select nomor_supplier::text from ck_faktur where id = (select faktur from p10b_dokumen)),
  'P10B-TAP', 'Nomor supplier masih terbaca');

select set_config('request.jwt.claim.sub', md5('p10b-tap-logistik')::uuid::text, true);
select is_empty($$select barang from ck_purchase_order$$, 'Logistik tidak bisa membaca PO');
select is_empty($$select barang from ck_faktur$$, 'Logistik tidak bisa membaca Faktur');
reset role;
select ok(not has_table_privilege('anon', 'public.ck_purchase_order', 'SELECT'), 'Anon tidak diberi akses PO');
select ok(not has_table_privilege('anon', 'public.ck_faktur', 'SELECT'), 'Anon tidak diberi akses Faktur');

select * from finish();
rollback;
