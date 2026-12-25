begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

insert into public.undangan(id, alamat, peran)
values (md5('p156-inv-und')::uuid, 'p156-aktor' || chr(64) || 'example.test', 'inventory');
insert into auth.users(id, email, raw_app_meta_data)
values (md5('p156-aktor')::uuid, 'p156-aktor' || chr(64) || 'example.test', '{"provider":"google"}');

insert into ck.bahan(id, sku, nama, harga_modal_awal)
values (md5('p156-bahan')::uuid, 'P156-1', 'Bahan P156', 10);
insert into ck.bahan_satuan(bahan_id, urutan, satuan, konversi_ke_dasar)
values (md5('p156-bahan')::uuid, 1, 'g', 1);

-- Baris lama sebelum migrasi memiliki peran null dan tetap null.
insert into ck.riwayat_status(jenis_dokumen, dokumen_id, status, oleh, peran)
values ('ST', md5('p156-lama')::uuid, 'Draf', md5('p156-aktor')::uuid, null);

select is((select peran from ck.riwayat_status where dokumen_id = md5('p156-lama')::uuid),
  null::public.peran, 'baris lama tanpa peran tetap null');

set local role authenticated;
select set_config('request.jwt.claim.sub', md5('p156-aktor')::uuid::text, true);

create temp table kasus(id uuid primary key);
select ck_simpan_opname(jsonb_build_object(
  'tanggal', (now() at time zone 'Asia/Jakarta')::date,
  'baris', jsonb_build_array(jsonb_build_object('item_id', md5('p156-bahan')::uuid, 'rincian_satuan', jsonb_build_object('g', 50)))
));

insert into kasus values ((ck_simpan_terbuang(jsonb_build_object(
  'tanggal', (now() at time zone 'Asia/Jakarta')::date,
  'draf', true,
  'baris', jsonb_build_array(jsonb_build_object('item_id', md5('p156-bahan')::uuid, 'satuan', 'g', 'qty', 5, 'alasan', 'Rusak'))
))->>'id')::uuid);

select is((select peran from public.ck_riwayat_status where dokumen_id = (select id from kasus) order by id desc limit 1),
  'inventory'::public.peran, 'aksi Draf menyimpan peran inventory saat dicatat');

reset role;
insert into storage.objects(bucket_id, name)
select 'ck-terbuang-foto', b.terbuang_id || '/' || b.id || '.jpg'
from ck.stok_terbuang_baris b join kasus k on k.id = b.terbuang_id;

set local role authenticated;
select set_config('request.jwt.claim.sub', md5('p156-aktor')::uuid::text, true);
select ck_simpan_terbuang(jsonb_build_object(
  'id', (select id from kasus),
  'tanggal', (now() at time zone 'Asia/Jakarta')::date,
  'baris', jsonb_build_array(jsonb_build_object('item_id', md5('p156-bahan')::uuid, 'satuan', 'g', 'qty', 5, 'alasan', 'Rusak'))
));

select is((select peran from public.ck_riwayat_status where dokumen_id = (select id from kasus) and status = 'Menunggu persetujuan'),
  'inventory'::public.peran, 'aksi Ajukan menyimpan peran inventory saat dicatat');

-- Peran akun berubah dari inventory menjadi manager setelah aksi sebelumnya.
reset role;
update public.undangan set peran = 'manager' where id = md5('p156-inv-und')::uuid;

set local role authenticated;
select set_config('request.jwt.claim.sub', md5('p156-aktor')::uuid::text, true);
select ck_putuskan_terbuang(jsonb_build_object(
  'id', k.id, 'keputusan', 'tolak', 'alasan', 'Cek ulang', 'diubah_pada', d.diubah_pada
)) from kasus k join public.ck_stok_terbuang d on d.id = k.id;

select is((select peran from public.ck_riwayat_status where dokumen_id = (select id from kasus) and status = 'Draf'),
  'inventory'::public.peran, 'baris Draf lama tetap inventory setelah peran akun berubah');
select is((select peran from public.ck_riwayat_status where dokumen_id = (select id from kasus) and status = 'Menunggu persetujuan'),
  'inventory'::public.peran, 'baris Ajukan lama tetap inventory setelah peran akun berubah');
select is((select peran from public.ck_riwayat_status where dokumen_id = (select id from kasus) and status = 'Ditolak'),
  'manager'::public.peran, 'aksi Tolak sesudah perubahan peran mencatat manager');
select is((select peran from public.ck_riwayat_status where dokumen_id = md5('p156-lama')::uuid),
  null::public.peran, 'baris lama tanpa peran tetap null di view publik');

reset role;
select ok(not has_table_privilege('anon', 'public.ck_riwayat_status', 'select'), 'anon tidak bisa membaca ck_riwayat_status');

insert into public.undangan(alamat, peran)
select 'p156-' || r || chr(64) || 'example.test', r::public.peran from unnest(array['hrd','logistik','finance']) r;
insert into auth.users(id, email, raw_app_meta_data)
select md5('p156-' || r)::uuid, 'p156-' || r || chr(64) || 'example.test', '{"provider":"google"}'
from unnest(array['hrd','logistik','finance']) r;
set local role authenticated;
select set_config('request.jwt.claim.sub', md5('p156-finance')::uuid::text, true);
select isnt_empty('select id from public.ck_riwayat_status', 'Finance tetap bisa membaca riwayat');
select set_config('request.jwt.claim.sub', md5('p156-hrd')::uuid::text, true);
select is_empty('select id from public.ck_riwayat_status', 'HRD tanpa akses CK mendapat 0 baris');
select set_config('request.jwt.claim.sub', md5('p156-logistik')::uuid::text, true);
select is_empty('select id from public.ck_riwayat_status', 'Logistik tanpa akses CK mendapat 0 baris');
select set_config('request.jwt.claim.sub', md5('p156-tanpa-akun')::uuid::text, true);
select is_empty('select id from public.ck_riwayat_status', 'akun tanpa peran mendapat 0 baris');
reset role;
select ok(not has_table_privilege('authenticated', 'public.ck_riwayat_status', 'insert'), 'authenticated tidak bisa insert langsung ke ck_riwayat_status');
select ok(not has_table_privilege('authenticated', 'public.ck_riwayat_status', 'update'), 'authenticated tidak bisa update langsung ck_riwayat_status');
select ok(not has_table_privilege('authenticated', 'public.ck_riwayat_status', 'delete'), 'authenticated tidak bisa delete langsung ck_riwayat_status');

select * from finish();
rollback;
