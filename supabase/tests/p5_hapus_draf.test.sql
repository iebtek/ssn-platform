begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

insert into public.undangan(alamat, peran)
  select 'p5-draf-' || r || chr(64) || 'example.test', r
  from unnest(enum_range(null::public.peran)) r;
insert into auth.users(id, email, raw_app_meta_data)
  select md5('p5-draf-' || r)::uuid, 'p5-draf-' || r || chr(64) || 'example.test', '{"provider":"google"}'
  from unnest(enum_range(null::public.peran)) r;

set local role authenticated;
select set_config('request.jwt.claim.sub', md5('p5-draf-inventory')::uuid::text, true);
create temp table kasus as
with bahan as (
  select ck_simpan_bahan('{"nama":"Bahan Draf Uji","sku":"P5-DRAF-UJI","satuan":[{"satuan":"g","sku":"P5-DRAF-UJI-G","konversi_ke_dasar":1}]}') as id
), payload as (
  select jsonb_build_object('tanggal', '2026-01-17', 'draf', true,
    'baris', jsonb_build_array(jsonb_build_object('item_id', id, 'rincian_satuan', '{"g":20}'::jsonb,
      'satuan','g','qty',2,'alasan','Rusak'))) as data from bahan
)
select data, ck_simpan_opname(data) as so, ck_simpan_terbuang(data) as st from payload;

select throws_ok($$select ck_void_opname(jsonb_build_object('id', so->>'id', 'alasan_void', 'Uji')) from kasus$$,
  'P0001', 'VOID_HANYA_FINAL', 'Void opname menolak draf');
select throws_ok($$select ck_void_terbuang(jsonb_build_object('id', st->>'id', 'alasan_void', 'Uji')) from kasus$$,
  'P0001', 'VOID_HANYA_FINAL', 'Void terbuang menolak draf');
select ok(not has_function_privilege('anon', 'ck_hapus_opname_draf(jsonb)', 'execute'), 'anon tidak boleh hapus opname');
select ok(not has_function_privilege('anon', 'ck_hapus_terbuang_draf(jsonb)', 'execute'), 'anon tidak boleh hapus terbuang');
select set_config('request.jwt.claim.sub', md5('p5-draf-hrd')::uuid::text, true);
select throws_ok($$select ck_hapus_opname_draf(jsonb_build_object('id', so->>'id')) from kasus$$,
  '42501', 'AKSES_DITOLAK', 'HRD ditolak saat hapus opname');
select throws_ok($$select ck_hapus_terbuang_draf(jsonb_build_object('id', st->>'id')) from kasus$$,
  '42501', 'AKSES_DITOLAK', 'HRD ditolak saat hapus terbuang');
select set_config('request.jwt.claim.sub', md5('p5-draf-inventory')::uuid::text, true);
select lives_ok($$select ck_hapus_opname_draf(jsonb_build_object('id', so->>'id')) from kasus$$,
  'Inventory hapus draf opname');
select lives_ok($$select ck_hapus_terbuang_draf(jsonb_build_object('id', st->>'id')) from kasus$$,
  'Inventory hapus draf terbuang');
select is_empty($$select id from ck_stok_opname, kasus where id = (so->>'id')::uuid$$, 'kepala opname terhapus');
select is_empty($$select id from ck_stok_terbuang, kasus where id = (st->>'id')::uuid$$, 'kepala terbuang terhapus');
select is_empty($$select id from ck_stok_opname_baris, kasus where opname_id = (so->>'id')::uuid$$, 'baris opname terhapus');
select is_empty($$select id from ck_stok_terbuang_baris, kasus where terbuang_id = (st->>'id')::uuid$$, 'baris terbuang terhapus');
select is_empty($$select id from ck_riwayat_status, kasus where dokumen_id in ((so->>'id')::uuid, (st->>'id')::uuid)$$,
  'riwayat kedua draf terhapus');
select is_empty($$select dokumen_id from ck_kartu_stok, kasus where dokumen_id in ((so->>'id')::uuid, (st->>'id')::uuid)$$,
  'kedua draf tidak mengikat buku stok');

alter table kasus add column so_baru jsonb, add column st_baru jsonb;
update kasus set so_baru = ck_simpan_opname(data || '{"draf":false}');
update kasus set st_baru = ck_simpan_terbuang(data || '{"draf":true,"tanggal":"2026-01-18"}');
insert into storage.objects(bucket_id, name, metadata)
 select 'ck-terbuang-foto', b.terbuang_id || '/' || b.id || '.jpg', '{"mimetype":"image/jpeg","size":100}'
 from ck_stok_terbuang_baris b, kasus where b.terbuang_id=(st_baru->>'id')::uuid;
update kasus set st_baru = ck_simpan_terbuang(data || '{"draf":false,"tanggal":"2026-01-18"}'
  || jsonb_build_object('id',st_baru->>'id'));
select isnt(so_baru->>'nomor', so->>'nomor', 'nomor opname tidak dipakai ulang') from kasus;
select isnt(ck_simpan_terbuang(data)->>'nomor', st->>'nomor', 'nomor terbuang tidak dipakai ulang') from kasus;
select throws_ok($$select ck_hapus_opname_draf(jsonb_build_object('id', so_baru->>'id')) from kasus$$,
  'P0001', 'DOKUMEN_TERKUNCI', 'Hapus menolak opname final');
select throws_ok($$select ck_hapus_terbuang_draf(jsonb_build_object('id', st_baru->>'id')) from kasus$$,
  'P0001', 'DOKUMEN_TERKUNCI', 'Hapus menolak terbuang final');
select set_config('request.jwt.claim.sub', md5('p5-draf-purchasing')::uuid::text, true);
select ck_putuskan_terbuang(jsonb_build_object('id',st_baru->>'id','keputusan','setujui',
  'diubah_pada',(select d.diubah_pada from ck_stok_terbuang d where d.id=(st_baru->>'id')::uuid))) from kasus;
select set_config('request.jwt.claim.sub', md5('p5-draf-inventory')::uuid::text, true);
select is(ck_void_terbuang(jsonb_build_object('id', st_baru->>'id', 'alasan_void', 'Uji'))->>'status',
  'Void', 'Void terbuang final tetap berjalan') from kasus;
select is(ck_void_opname(jsonb_build_object('id', so_baru->>'id', 'alasan_void', 'Uji'))->>'status',
  'Void', 'Void opname final tetap berjalan') from kasus;
select throws_ok($$select ck_hapus_opname_draf(jsonb_build_object('id', so_baru->>'id')) from kasus$$,
  'P0001', 'DOKUMEN_TERKUNCI', 'Hapus menolak opname Void');
select throws_ok($$select ck_hapus_terbuang_draf(jsonb_build_object('id', st_baru->>'id')) from kasus$$,
  'P0001', 'DOKUMEN_TERKUNCI', 'Hapus menolak terbuang Void');
select * from finish();
rollback;
