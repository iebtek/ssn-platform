begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

create function pg_temp.login(nama text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', md5('p146-1b-' || nama)::uuid::text, true)::text
$$;
create function pg_temp.mail(nama text) returns text language sql immutable as $$
  select 'uji.p1461b.' || nama || chr(64) || 'gmail.com'
$$;

-- Rekam snapshot saldo & kartu stok CK untuk memastikan tidak berubah sama sekali.
create temp table ck_saldo_awal as
  select jenis_item, item_id, saldo, harga_modal, status_stok from ck.stok_saldo order by jenis_item, item_id;
create temp table ck_kartu_awal as
  select count(*)::bigint as jumlah from ck.kartu_stok;

insert into public.undangan(alamat, peran)
select pg_temp.mail(nama), peran::public.peran from (values
  ('owner', 'owner'),
  ('manager', 'manager'),
  ('purchasing', 'purchasing'),
  ('finance', 'finance'),
  ('hrd', 'hrd'),
  ('logistik', 'logistik'),
  ('inventory', 'inventory'),
  ('crew01', 'crew'),
  ('crew02', 'crew'),
  ('crewresign', 'crew')
) as u(nama, peran);

insert into auth.users(id, email, raw_app_meta_data)
select md5('p146-1b-' || nama)::uuid, pg_temp.mail(nama), '{"provider":"google"}'
from unnest(array['owner','manager','purchasing','finance','hrd','logistik','inventory','crew01','crew02','crewresign','freelance']) as nama;

insert into hrd.karyawan(id, akun_id, outlet_id, nama_lengkap, jabatan, tampil_di_web, wajib_absen, tanggal_tercatat, tanggal_keluar) values
  ('P1461B-CREW-01', md5('p146-1b-crew01')::uuid, '01', 'Crew Uji Satu', 'Staff', true, true, (now() at time zone 'Asia/Jakarta')::date - 10, null),
  ('P1461B-CREW-02', md5('p146-1b-crew02')::uuid, '02', 'Crew Uji Dua', 'Kasir', true, true, (now() at time zone 'Asia/Jakarta')::date - 10, null),
  ('P1461B-RESIGN', md5('p146-1b-crewresign')::uuid, '02', 'Crew Resign', 'Staff', true, true, (now() at time zone 'Asia/Jakarta')::date - 10, current_date - 2);

-- Fixture 2 barang jual CK buatan (hanya untuk tes dalam transaksi yang di-rollback).
insert into ck.bahan(id, sku, nama, status, bisa_dijual)
values
  ('11111111-1111-4111-8111-111111111101', 'CK-UJI-1B-1', 'Bumbu Uji Satu', 'aktif', true),
  ('11111111-1111-4111-8111-111111111102', 'CK-UJI-1B-2', 'Bumbu Uji Dua', 'aktif', true);
insert into ck.bahan_satuan(bahan_id, urutan, satuan, konversi_ke_dasar, status)
values
  ('11111111-1111-4111-8111-111111111101', 1, 'kg', 1, 'aktif'),
  ('11111111-1111-4111-8111-111111111102', 1, 'liter', 1, 'aktif');
insert into ck.harga_jual(jenis_item, item_id, harga, diubah_oleh, diubah_pada)
values
  ('bahan', '11111111-1111-4111-8111-111111111101', 42000, md5('p146-1b-owner')::uuid, now()),
  ('bahan', '11111111-1111-4111-8111-111111111102', 35000, md5('p146-1b-owner')::uuid, now());

-- Periksa skema, RLS, hak akses tabel & trigger hanya-tambah kartu_stok.
select has_table('outlet', 'bahan', 'Tabel outlet.bahan tersedia');
select has_table('outlet', 'bahan_satuan', 'Tabel outlet.bahan_satuan tersedia');
select has_table('outlet', 'bahan_outlet', 'Tabel outlet.bahan_outlet tersedia');
select has_table('outlet', 'stok_saldo', 'Tabel outlet.stok_saldo tersedia');
select has_table('outlet', 'kartu_stok', 'Tabel outlet.kartu_stok tersedia');

select ok(
  not has_table_privilege('authenticated', 'outlet.bahan', 'SELECT')
  and not has_table_privilege('authenticated', 'outlet.stok_saldo', 'SELECT')
  and not has_table_privilege('authenticated', 'outlet.kartu_stok', 'SELECT')
  and not has_table_privilege('anon', 'outlet.bahan', 'SELECT'),
  'Tabel skema outlet tidak terbuka langsung untuk anon maupun authenticated'
);

select ok(
  not exists(select 1 from pg_tables where schemaname = 'outlet' and not rowsecurity),
  'Semua tabel skema outlet mengaktifkan RLS'
);

select ok(
  not has_function_privilege('anon', 'public.outlet_daftar_bahan()', 'EXECUTE')
  and not has_function_privilege('anon', 'public.outlet_pilihan_ck()', 'EXECUTE')
  and not has_function_privilege('anon', 'public.outlet_simpan_bahan(jsonb)', 'EXECUTE')
  and not has_function_privilege('anon', 'public.outlet_hapus_bahan(jsonb)', 'EXECUTE')
  and not has_function_privilege('anon', 'public.outlet_rekap_stok(jsonb)', 'EXECUTE')
  and not has_function_privilege('anon', 'public.outlet_detail_stok(jsonb)', 'EXECUTE'),
  'Anon tidak bisa memanggil RPC bahan dan stok outlet'
);

-- Siapkan satu baris stok_saldo & kartu_stok untuk uji trigger hanya-tambah.
insert into outlet.bahan(id, sku, nama, status, monitor, min_stok)
values ('22222222-2222-4222-8222-222222222201', 'BHN-SEED-1B', 'Bahan Seed Kartu', 'aktif', true, 10);
insert into outlet.bahan_satuan(bahan_id, urutan, satuan, konversi_ke_dasar, status)
values ('22222222-2222-4222-8222-222222222201', 1, 'gram', 1, 'aktif');
insert into outlet.bahan_outlet(bahan_id, outlet_id, berlaku, min_stok, harga_modal_awal)
values ('22222222-2222-4222-8222-222222222201', '02', true, 12, 1500);
insert into outlet.stok_saldo(outlet_id, bahan_id, saldo, harga_modal, status_stok)
values ('02', '22222222-2222-4222-8222-222222222201', 5, 1500, 'Di bawah Min');
insert into outlet.kartu_stok(outlet_id, bahan_id, tanggal, jenis_mutasi, kolom_daftar, perubahan, stok_setelah, jenis_dokumen, dokumen_id, dibuat_oleh)
values ('02', '22222222-2222-4222-8222-222222222201', current_date, 'awal', 'Awal', 5, 5, 'SALDO', gen_random_uuid(), md5('p146-1b-owner')::uuid);

-- Cek negatif stok tetap Minus walau Monitor dimatikan & rumus rekap stok.
insert into outlet.bahan(id, sku, nama, status, monitor, min_stok)
values ('22222222-2222-4222-8222-222222222202', 'BHN-MINUS-1B', 'Bahan Minus', 'aktif', false, 10);
insert into outlet.bahan_satuan(bahan_id, urutan, satuan, konversi_ke_dasar, status)
values ('22222222-2222-4222-8222-222222222202', 1, 'pcs', 1, 'aktif');
insert into outlet.bahan_outlet(bahan_id, outlet_id, berlaku)
values ('22222222-2222-4222-8222-222222222202', '02', true),
       ('22222222-2222-4222-8222-222222222202', '03', true);
insert into outlet.stok_saldo(outlet_id, bahan_id, saldo, status_stok)
values ('02', '22222222-2222-4222-8222-222222222202', -3, 'Minus');
insert into outlet.kartu_stok(outlet_id, bahan_id, tanggal, jenis_mutasi, kolom_daftar, perubahan, stok_setelah, jenis_dokumen, dokumen_id, dibuat_oleh) values
  ('02', '22222222-2222-4222-8222-222222222202', current_date - 5, 'awal', 'Awal', 10, 10, 'SALDO', gen_random_uuid(), md5('p146-1b-owner')::uuid),
  ('02', '22222222-2222-4222-8222-222222222202', current_date - 2, 'faktur', 'Faktur', 5, 15, 'FP', gen_random_uuid(), md5('p146-1b-owner')::uuid),
  ('02', '22222222-2222-4222-8222-222222222202', current_date - 2, 'terima', 'Terima Mutasi', 2, 17, 'TM', gen_random_uuid(), md5('p146-1b-owner')::uuid),
  ('02', '22222222-2222-4222-8222-222222222202', current_date - 1, 'buang', 'Terbuang', -4, 13, 'TB', gen_random_uuid(), md5('p146-1b-owner')::uuid),
  ('02', '22222222-2222-4222-8222-222222222202', current_date - 1, 'kirim', 'Kirim Mutasi', -15, -2, 'KM', gen_random_uuid(), md5('p146-1b-owner')::uuid),
  ('02', '22222222-2222-4222-8222-222222222202', current_date, 'opname', 'Selisih Hitung', -2, -4, 'SO', gen_random_uuid(), md5('p146-1b-owner')::uuid),
  ('02', '22222222-2222-4222-8222-222222222202', current_date, 'telat', 'Telat Input', 1, -3, 'SO', gen_random_uuid(), md5('p146-1b-owner')::uuid);

select throws_ok(
  $$update outlet.kartu_stok set perubahan = 99$$,
  'P0001', 'KARTU_HANYA_TAMBAH',
  'Update langsung outlet.kartu_stok ditolak'
);
select throws_ok(
  $$delete from outlet.kartu_stok$$,
  'P0001', 'KARTU_HANYA_TAMBAH',
  'Delete langsung outlet.kartu_stok ditolak'
);
select throws_ok(
  $$truncate outlet.kartu_stok$$,
  'P0001', 'KARTU_HANYA_TAMBAH',
  'Truncate langsung outlet.kartu_stok ditolak'
);

-- Uji skenario lewat peran authenticated.
set local role authenticated;

-- 1. Purchasing menambah bahan 2 satuan, berlaku hanya di 02 dan 03.
select pg_temp.login('purchasing');
select is(
  public.outlet_simpan_bahan(jsonb_build_object(
    'sku', 'OB-001',
    'nama', 'Tepung Outlet Uji',
    'status', 'aktif',
    'monitor', true,
    'min_stok', 10,
    'frekuensi_opname', jsonb_build_object('setiap', 1, 'periode', 'minggu', 'hari', jsonb_build_array('Senin'), 'urutan', 'pertama', 'tanggal', 1, 'bulanan', 'hari'),
    'sumber', 'Supplier luar',
    'satuan', jsonb_build_array(
      jsonb_build_object('satuan', 'gram', 'konversi_ke_dasar', 1, 'status', 'aktif'),
      jsonb_build_object('satuan', 'kg', 'konversi_ke_dasar', 1000, 'sku', 'OB-001-KG', 'status', 'aktif')
    ),
    'outlet', jsonb_build_array(
      jsonb_build_object('outlet_id', '01', 'berlaku', false),
      jsonb_build_object('outlet_id', '02', 'berlaku', true, 'min_stok', 5, 'harga_modal_awal', 2500),
      jsonb_build_object('outlet_id', '03', 'berlaku', true, 'harga_modal_awal', 2600)
    )
  ))->>'nama',
  'Tepung Outlet Uji',
  'Purchasing berhasil menambah bahan 2 satuan berlaku di 02 dan 03'
);

select is(
  (select count(*)::int from jsonb_array_elements(public.outlet_rekap_stok('{"outlet_id":"02"}'::jsonb)) r where r->>'sku' = 'OB-001'),
  1, 'Bahan tampil di Inventori Stok 02'
);
select is(
  (select count(*)::int from jsonb_array_elements(public.outlet_rekap_stok('{"outlet_id":"03"}'::jsonb)) r where r->>'sku' = 'OB-001'),
  1, 'Bahan tampil di Inventori Stok 03'
);
select is(
  (select count(*)::int from jsonb_array_elements(public.outlet_rekap_stok('{"outlet_id":"01"}'::jsonb)) r where r->>'sku' = 'OB-001'),
  0, 'Bahan tidak tampil di Inventori Stok 01'
);

-- Label status stok saat monitor aktif & saldo 0 < min 5 adalah 'Di bawah Min'.
select is(
  (select r->>'status_stok' from jsonb_array_elements(public.outlet_rekap_stok('{"outlet_id":"02"}'::jsonb)) r where r->>'sku' = 'OB-001'),
  'Di bawah Min',
  'Status stok memakai label Di bawah Min saat monitor aktif'
);

-- Tidak mengirim data outlet 00 dan HO.
select ok(
  not exists(select 1 from jsonb_array_elements(public.outlet_rekap_stok('{}'::jsonb)) r where r->>'outlet_id' in ('00', 'HO')),
  'Rekap stok tidak mengirim outlet 00 atau HO'
);

-- 2. Menolak tautan CK bila satuan belum cocok, lalu berhasil bila cocok.
select throws_ok(
  $$select public.outlet_simpan_bahan(jsonb_build_object(
    'sku', 'OB-CK-1', 'nama', 'Bumbu CK Satu', 'status', 'aktif', 'monitor', false,
    'sumber', 'CK', 'tautan_ck_jenis', 'bahan', 'tautan_ck_item_id', '11111111-1111-4111-8111-111111111101',
    'satuan', jsonb_build_array(jsonb_build_object('satuan', 'pack', 'konversi_ke_dasar', 1))
  ))$$,
  'P0001', 'Satuan kg belum ada di bahan ini. Tambahkan di tabel Satuan bahan atau pilih barang CK lain.',
  'Tautan CK ditolak bila satuannya tidak ada di tabel satuan'
);

select is(
  public.outlet_simpan_bahan(jsonb_build_object(
    'sku', 'OB-CK-1', 'nama', 'Bumbu CK Satu', 'status', 'nonaktif', 'monitor', false,
    'sumber', 'CK', 'tautan_ck_jenis', 'bahan', 'tautan_ck_item_id', '11111111-1111-4111-8111-111111111101',
    'satuan', jsonb_build_array(
      jsonb_build_object('satuan', 'gram', 'konversi_ke_dasar', 1),
      jsonb_build_object('satuan', 'kg', 'konversi_ke_dasar', 1000)
    )
  ))->>'sumber',
  'CK',
  'Purchasing menautkan barang CK saat satuan cocok (status nonaktif)'
);

-- Bahan kedua tidak bisa memilih barang CK yang sama (meski bahan pertama nonaktif).
select throws_ok(
  $$select public.outlet_simpan_bahan(jsonb_build_object(
    'sku', 'OB-CK-2', 'nama', 'Bumbu CK Duplikat', 'status', 'aktif', 'monitor', false,
    'sumber', 'CK', 'tautan_ck_jenis', 'bahan', 'tautan_ck_item_id', '11111111-1111-4111-8111-111111111101',
    'satuan', jsonb_build_array(jsonb_build_object('satuan', 'kg', 'konversi_ke_dasar', 1))
  ))$$,
  'P0001', 'Barang CK sudah dipakai bahan Bumbu CK Satu. Pilih barang lain.',
  'Barang CK yang dipakai bahan nonaktif tetap terkunci'
);

-- Menghapus satuan yang tertaut ke barang CK ditolak server.
select throws_ok(
  $$select public.outlet_simpan_bahan(jsonb_build_object(
    'id', (select item->>'id' from jsonb_array_elements(public.outlet_daftar_bahan()) item where item->>'sku' = 'OB-CK-1'),
    'sku', 'OB-CK-1', 'nama', 'Bumbu CK Satu', 'status', 'nonaktif', 'monitor', false,
    'sumber', 'CK', 'tautan_ck_jenis', 'bahan', 'tautan_ck_item_id', '11111111-1111-4111-8111-111111111101',
    'satuan', jsonb_build_array(jsonb_build_object('satuan', 'gram', 'konversi_ke_dasar', 1))
  ))$$,
  'P0001', 'Satuan kg masih tertaut ke barang CK Bumbu Uji Satu. Nama satuan tidak bisa diubah atau dihapus.',
  'Menghapus satuan yang tertaut ke CK ditolak'
);

-- 3. Mematikan Monitor menyimpan nilai min_stok dan frekuensi_opname lama.
select is(
  public.outlet_simpan_bahan(jsonb_build_object(
    'id', (select item->>'id' from jsonb_array_elements(public.outlet_daftar_bahan()) item where item->>'sku' = 'OB-001'),
    'sku', 'OB-001', 'nama', 'Tepung Outlet Uji', 'status', 'aktif',
    'monitor', false, 'min_stok', 0, 'frekuensi_opname', null,
    'sumber', 'Supplier luar',
    'satuan', jsonb_build_array(
      jsonb_build_object('satuan', 'gram', 'konversi_ke_dasar', 1),
      jsonb_build_object('satuan', 'kg', 'konversi_ke_dasar', 1000)
    ),
    'outlet', jsonb_build_array(
      jsonb_build_object('outlet_id', '02', 'berlaku', true, 'min_stok', null, 'harga_modal_awal', 2500),
      jsonb_build_object('outlet_id', '03', 'berlaku', true, 'harga_modal_awal', 2600)
    )
  ))->>'min_stok',
  '10',
  'Mematikan Monitor tetap menyimpan angka min_stok lama'
);

select is(
  (select r->>'status_stok' from jsonb_array_elements(public.outlet_rekap_stok('{"outlet_id":"02"}'::jsonb)) r where r->>'sku' = 'OB-001'),
  'Normal',
  'Saat Monitor mati status saldo 0 menjadi Normal'
);

-- Nyalakan kembali Monitor mengembalikan status dan angka lama.
select is(
  public.outlet_simpan_bahan(jsonb_build_object(
    'id', (select item->>'id' from jsonb_array_elements(public.outlet_daftar_bahan()) item where item->>'sku' = 'OB-001'),
    'sku', 'OB-001', 'nama', 'Tepung Outlet Uji', 'status', 'aktif',
    'monitor', true,
    'sumber', 'Supplier luar',
    'satuan', jsonb_build_array(
      jsonb_build_object('satuan', 'gram', 'konversi_ke_dasar', 1),
      jsonb_build_object('satuan', 'kg', 'konversi_ke_dasar', 1000)
    )
  ))->>'min_stok',
  '10',
  'Menyalakan Monitor lagi mengembalikan min_stok lama'
);
select is(
  (select r->>'status_stok' from jsonb_array_elements(public.outlet_rekap_stok('{"outlet_id":"02"}'::jsonb)) r where r->>'sku' = 'OB-001'),
  'Di bawah Min',
  'Saat Monitor dinyalakan lagi status kembali Di bawah Min'
);

-- Purchasing ditolak menghapus bahan.
select throws_ok(
  $$select public.outlet_hapus_bahan(jsonb_build_object('id', (select item->>'id' from jsonb_array_elements(public.outlet_daftar_bahan()) item where item->>'sku' = 'OB-CK-1')))$$,
  '42501', 'AKSES_DITOLAK',
  'Purchasing tidak boleh menghapus bahan baku'
);

-- 4. Melepas outlet atau menghapus bahan saat saldo <> 0 ditolak.
select throws_ok(
  $$select public.outlet_simpan_bahan(jsonb_build_object(
    'id', '22222222-2222-4222-8222-222222222201',
    'sku', 'BHN-SEED-1B', 'nama', 'Bahan Seed Kartu', 'status', 'aktif', 'monitor', true,
    'sumber', 'Supplier luar',
    'satuan', jsonb_build_array(jsonb_build_object('satuan', 'gram', 'konversi_ke_dasar', 1)),
    'outlet', jsonb_build_array(jsonb_build_object('outlet_id', '02', 'berlaku', false))
  ))$$,
  'P0001', 'Outlet 02 hanya bisa dilepas saat stoknya 0 (stok sekarang 5).',
  'Melepas outlet saat stok bukan 0 ditolak'
);

select pg_temp.login('manager');
select throws_ok(
  $$select public.outlet_hapus_bahan('{"id":"22222222-2222-4222-8222-222222222201"}'::jsonb)$$,
  'P0001', 'MASIH_DIPAKAI',
  'Manager ditolak menghapus bahan yang masih punya stok'
);

-- Manager menghapus bahan stok 0 yang tertaut ke CK -> pasangan CK terlepas.
select lives_ok(
  $$select public.outlet_hapus_bahan(jsonb_build_object('id', (select item->>'id' from jsonb_array_elements(public.outlet_daftar_bahan()) item where item->>'sku' = 'OB-CK-1')))$$,
  'Manager berhasil menghapus bahan stok 0'
);
select is(
  (select p->>'dipakai_oleh_id' from jsonb_array_elements(public.outlet_pilihan_ck()) p where p->>'item_id' = '11111111-1111-4111-8111-111111111101'),
  null,
  'Pasangan CK terlepas setelah bahan dihapus'
);

-- 5. Finance lihat saja: boleh baca, ditolak tulis & hapus.
select pg_temp.login('finance');
select ok(jsonb_array_length(public.outlet_daftar_bahan()) >= 1, 'Finance boleh membaca daftar bahan');
select ok(jsonb_array_length(public.outlet_rekap_stok('{}'::jsonb)) >= 1, 'Finance boleh membaca rekap stok');
select throws_ok(
  $$select public.outlet_simpan_bahan('{"sku":"X","nama":"X","satuan":[{"satuan":"kg","konversi_ke_dasar":1}]}'::jsonb)$$,
  '42501', 'AKSES_DITOLAK', 'Finance ditolak menyimpan bahan'
);
select throws_ok(
  $$select public.outlet_hapus_bahan('{"id":"22222222-2222-4222-8222-222222222201"}'::jsonb)$$,
  '42501', 'AKSES_DITOLAK', 'Finance ditolak menghapus bahan'
);

-- 6. Crew outlet 02: hanya lihat stok outlet 02, rumus & minus benar, ditolak lintas outlet dan Bahan Baku.
select pg_temp.login('crew02');
select ok(
  jsonb_array_length(public.outlet_rekap_stok('{}'::jsonb)) > 0
  and not exists(select 1 from jsonb_array_elements(public.outlet_rekap_stok('{}'::jsonb)) r where r->>'outlet_id' <> '02'),
  'Crew 02 hanya menerima stok outlet 02'
);
select is(
  (select r->>'status_stok' from jsonb_array_elements(public.outlet_rekap_stok(jsonb_build_object('mulai', current_date - 4, 'akhir', current_date))) r where r->>'sku' = 'BHN-MINUS-1B'),
  'Minus',
  'Stok minus tetap berstatus Minus walau Monitor dimatikan'
);
select is(
  (select jsonb_build_object(
    'awal', (r->>'awal')::numeric,
    'masuk', (r->>'masuk')::numeric,
    'keluar', (r->>'keluar')::numeric,
    'selisih_opname', (r->>'selisih_opname')::numeric,
    'akhir', (r->>'saldo_akhir')::numeric
  ) from jsonb_array_elements(public.outlet_rekap_stok(jsonb_build_object('mulai', current_date - 4, 'akhir', current_date))) r where r->>'sku' = 'BHN-MINUS-1B'),
  '{"awal":10,"masuk":7,"keluar":19,"selisih_opname":-1,"akhir":-3}'::jsonb,
  'Rumus Akhir = Awal + Masuk - Keluar + Selisih Opname cocok'
);
select is(
  (select count(*)::int from jsonb_array_elements(public.outlet_rekap_stok('{}'::jsonb)) r where r->>'outlet_id' = '03'),
  0,
  'Crew 02 tidak menerima baris outlet 03'
);
select lives_ok(
  $$select public.outlet_detail_stok('{"outlet_id":"02","bahan_id":"22222222-2222-4222-8222-222222222201"}'::jsonb)$$,
  'Crew 02 boleh membaca detail stok outlet 02'
);
select throws_ok(
  $$select public.outlet_rekap_stok('{"outlet_id":"01"}'::jsonb)$$,
  '42501', 'AKSES_DITOLAK', 'Crew 02 ditolak meminta rekap stok outlet 01'
);
select throws_ok(
  $$select public.outlet_detail_stok('{"outlet_id":"01","bahan_id":"22222222-2222-4222-8222-222222222201"}'::jsonb)$$,
  '42501', 'AKSES_DITOLAK', 'Crew 02 ditolak meminta detail stok outlet 01'
);
select throws_ok($$select public.outlet_daftar_bahan()$$, '42501', 'AKSES_DITOLAK', 'Crew ditolak membaca Bahan Baku');
select throws_ok($$select public.outlet_pilihan_ck()$$, '42501', 'AKSES_DITOLAK', 'Crew ditolak membaca pilihan CK');

-- 7. Peran lain & outlet 00/HO ditolak.
select pg_temp.login('owner');
select throws_ok(
  $$select public.outlet_simpan_bahan(jsonb_build_object(
    'sku', 'OB-HO', 'nama', 'Uji HO', 'satuan', jsonb_build_array(jsonb_build_object('satuan', 'pcs', 'konversi_ke_dasar', 1)),
    'outlet', jsonb_build_array(jsonb_build_object('outlet_id', 'HO', 'berlaku', true))
  ))$$,
  'P0001', 'Outlet HO tidak bisa dipakai untuk bahan outlet.',
  'Outlet HO ditolak saat menyimpan bahan'
);
select throws_ok(
  $$select public.outlet_rekap_stok('{"outlet_id":"00"}'::jsonb)$$,
  '42501', 'AKSES_DITOLAK',
  'Outlet 00 ditolak pada rekap stok'
);

select pg_temp.login('hrd');
select throws_ok($$select public.outlet_daftar_bahan()$$, '42501', 'AKSES_DITOLAK', 'HRD ditolak Bahan Baku');
select throws_ok($$select public.outlet_rekap_stok('{}'::jsonb)$$, '42501', 'AKSES_DITOLAK', 'HRD ditolak Inventori Stok');

select pg_temp.login('logistik');
select throws_ok($$select public.outlet_daftar_bahan()$$, '42501', 'AKSES_DITOLAK', 'Logistik ditolak Bahan Baku');
select throws_ok($$select public.outlet_rekap_stok('{}'::jsonb)$$, '42501', 'AKSES_DITOLAK', 'Logistik ditolak Inventori Stok');

select pg_temp.login('inventory');
select throws_ok($$select public.outlet_daftar_bahan()$$, '42501', 'AKSES_DITOLAK', 'Inventory CK ditolak Bahan Baku Outlet');
select throws_ok($$select public.outlet_rekap_stok('{}'::jsonb)$$, '42501', 'AKSES_DITOLAK', 'Inventory CK ditolak Inventori Stok Outlet');

select pg_temp.login('crewresign');
select throws_ok($$select public.outlet_rekap_stok('{}'::jsonb)$$, '42501', 'AKSES_DITOLAK', 'Crew resign ditolak Inventori Stok');

select pg_temp.login('freelance');
select throws_ok($$select public.outlet_daftar_bahan()$$, '42501', 'AKSES_DITOLAK', 'Freelance ditolak Bahan Baku');
select throws_ok($$select public.outlet_rekap_stok('{}'::jsonb)$$, '42501', 'AKSES_DITOLAK', 'Freelance ditolak Inventori Stok');

-- Pastikan saldo dan kartu stok CK sama sekali tidak berubah.
reset role;

-- 8. Koreksi 1: id satuan tetap saat simpan ulang (termasuk tukar urutan/nama satuan 2 & 3).
select pg_temp.login('owner');
with awal as (
  select public.outlet_simpan_bahan(jsonb_build_object(
    'sku', 'OB-SAT-ID', 'nama', 'Bahan Id Satuan', 'status', 'aktif', 'monitor', false,
    'satuan', jsonb_build_array(
      jsonb_build_object('satuan', 'gram', 'konversi_ke_dasar', 1),
      jsonb_build_object('satuan', 'pak', 'konversi_ke_dasar', 100),
      jsonb_build_object('satuan', 'dus', 'konversi_ke_dasar', 1000)
    ),
    'outlet', jsonb_build_array(jsonb_build_object('outlet_id', '02', 'berlaku', true))
  )) as j
)
select (j->>'id')::uuid as bahan_id,
       (j->'satuan'->0->>'id')::uuid as id1,
       (j->'satuan'->1->>'id')::uuid as id2,
       (j->'satuan'->2->>'id')::uuid as id3
into temp satuan_id_awal from awal;

with ulang as (
  select public.outlet_simpan_bahan(jsonb_build_object(
    'id', (select bahan_id from satuan_id_awal),
    'sku', 'OB-SAT-ID', 'nama', 'Bahan Id Satuan', 'status', 'aktif', 'monitor', false,
    'satuan', jsonb_build_array(
      jsonb_build_object('id', (select id1 from satuan_id_awal), 'satuan', 'gram', 'konversi_ke_dasar', 1),
      jsonb_build_object('id', (select id3 from satuan_id_awal), 'satuan', 'pak', 'konversi_ke_dasar', 500),
      jsonb_build_object('id', (select id2 from satuan_id_awal), 'satuan', 'dus', 'konversi_ke_dasar', 100)
    ),
    'outlet', jsonb_build_array(jsonb_build_object('outlet_id', '02', 'berlaku', true))
  )) as j
)
select is(
  (select jsonb_build_array((j->'satuan'->0->>'id')::uuid, (j->'satuan'->1->>'id')::uuid, (j->'satuan'->2->>'id')::uuid) from ulang),
  (select jsonb_build_array(id1, id3, id2) from satuan_id_awal),
  'Simpan ulang dan tukar satuan mempertahankan id satuan'
);

-- 9. Koreksi 1: outlet baru belum dipakai dengan saldo 0 tanpa kartu stok bisa ganti kode & dihapus; yang terpakai ditolak jelas.
insert into hrd.outlet(id, nama, aktif) values ('99', 'Outlet Uji Baru', false);
select lives_ok(
  $$select public.outlet_simpan_bahan(jsonb_build_object(
    'sku', 'OB-OUT-99', 'nama', 'Bahan Semua Outlet', 'status', 'aktif',
    'satuan', jsonb_build_array(jsonb_build_object('satuan', 'pcs', 'konversi_ke_dasar', 1)),
    'outlet', jsonb_build_array(jsonb_build_object('outlet_id', '99', 'berlaku', true, 'harga_modal_awal', 1000))
  ))$$,
  'Menyimpan bahan pada outlet baru 99 berhasil'
);
select lives_ok(
  $$select public.outlet_simpan('{"id_lama":"99","kode":"98","nama":"Outlet Uji Ganti"}'::jsonb)$$,
  'Outlet baru 99 dengan saldo 0 tanpa kartu stok bisa diganti kode ke 98'
);
select is(
  (select count(*)::int from outlet.stok_saldo where outlet_id = '98' and saldo = 0),
  1,
  'Ganti kode outlet ikut memindahkan stok_saldo lewat ON UPDATE CASCADE'
);
select lives_ok(
  $$select public.outlet_hapus('{"kode":"98"}'::jsonb)$$,
  'Outlet 98 dengan saldo 0 tanpa kartu stok bisa dihapus'
);

reset role;
insert into hrd.outlet(id, nama, aktif) values ('97', 'Outlet Uji Terpakai', false);
insert into outlet.bahan_outlet(bahan_id, outlet_id, berlaku) values ('22222222-2222-4222-8222-222222222201', '97', true);
insert into outlet.stok_saldo(outlet_id, bahan_id, saldo, status_stok) values ('97', '22222222-2222-4222-8222-222222222201', 0, 'Normal');
insert into outlet.kartu_stok(outlet_id, bahan_id, tanggal, jenis_mutasi, kolom_daftar, perubahan, stok_setelah, jenis_dokumen, dokumen_id, dibuat_oleh)
values ('97', '22222222-2222-4222-8222-222222222201', current_date, 'awal', 'Awal', 0, 0, 'SALDO', gen_random_uuid(), md5('p146-1b-owner')::uuid);
select pg_temp.login('owner');
select throws_ok(
  $$select public.outlet_hapus('{"kode":"97"}'::jsonb)$$,
  'P0001', 'Outlet sudah dipakai sehingga tidak bisa dihapus. Ubah status menjadi Tutup.',
  'Outlet yang punya kartu stok ditolak hapus dengan pesan jelas'
);
select throws_ok(
  $$select public.outlet_simpan('{"id_lama":"97","kode":"96","nama":"Outlet Uji Terpakai"}'::jsonb)$$,
  'P0001', 'Kode terkunci karena outlet sudah dipakai.',
  'Outlet yang punya kartu stok ditolak ganti kode dengan pesan jelas'
);

-- 10. Koreksi 1: barang CK tidak lagi dijual tetap bisa disimpan bila tautan tidak berubah, tautan baru ditolak.
reset role;
insert into ck.bahan(id, sku, nama, status, bisa_dijual) values ('11111111-1111-4111-8111-111111111199', 'CK-UJI-OFF', 'Bumbu CK Nonaktif', 'aktif', true);
insert into ck.bahan_satuan(bahan_id, urutan, satuan, konversi_ke_dasar, status) values ('11111111-1111-4111-8111-111111111199', 1, 'kg', 1, 'aktif');
insert into ck.harga_jual(jenis_item, item_id, harga, diubah_oleh, diubah_pada) values ('bahan', '11111111-1111-4111-8111-111111111199', 20000, md5('p146-1b-owner')::uuid, now());
select pg_temp.login('owner');
select (public.outlet_simpan_bahan(jsonb_build_object(
  'sku', 'OB-CK-OFF', 'nama', 'Bahan CK Off', 'status', 'aktif', 'sumber', 'CK',
  'tautan_ck_jenis', 'bahan', 'tautan_ck_item_id', '11111111-1111-4111-8111-111111111199',
  'satuan', jsonb_build_array(jsonb_build_object('satuan', 'kg', 'konversi_ke_dasar', 1)),
  'outlet', jsonb_build_array(jsonb_build_object('outlet_id', '02', 'berlaku', true))
))->>'id')::uuid as id into temp bahan_ck_off;
reset role;
update ck.bahan set bisa_dijual = false where id = '11111111-1111-4111-8111-111111111199';
select pg_temp.login('owner');
select lives_ok(
  $$select public.outlet_simpan_bahan(jsonb_build_object(
    'id', (select id from bahan_ck_off),
    'sku', 'OB-CK-OFF', 'nama', 'Bahan CK Off Ubah', 'status', 'aktif', 'sumber', 'CK',
    'tautan_ck_jenis', 'bahan', 'tautan_ck_item_id', '11111111-1111-4111-8111-111111111199',
    'satuan', jsonb_build_array(jsonb_build_object('satuan', 'kg', 'konversi_ke_dasar', 1)),
    'outlet', jsonb_build_array(jsonb_build_object('outlet_id', '02', 'berlaku', true))
  ))$$,
  'Bahan dengan barang CK tidak lagi dijual tetap bisa disimpan jika tautannya tetap'
);
select throws_ok(
  $$select public.outlet_simpan_bahan(jsonb_build_object(
    'sku', 'OB-CK-OFF-2', 'nama', 'Bahan CK Off Baru', 'status', 'aktif', 'sumber', 'CK',
    'tautan_ck_jenis', 'bahan', 'tautan_ck_item_id', '11111111-1111-4111-8111-111111111199',
    'satuan', jsonb_build_array(jsonb_build_object('satuan', 'kg', 'konversi_ke_dasar', 1)),
    'outlet', jsonb_build_array(jsonb_build_object('outlet_id', '02', 'berlaku', true))
  ))$$,
  'P0001', 'Barang CK tidak ditemukan atau sudah tidak dijual.',
  'Tautan baru ke barang CK yang tidak lagi dijual tetap ditolak'
);

-- 11. Koreksi 1: harga_modal tidak ditimpa harga_modal_awal jika pasangan bahan-outlet sudah punya kartu stok (non-Faktur).
select public.outlet_simpan_bahan(jsonb_build_object(
  'id', '22222222-2222-4222-8222-222222222201',
  'sku', 'BHN-SEED-1B', 'nama', 'Bahan Seed Kartu', 'status', 'aktif', 'monitor', true, 'min_stok', 10,
  'satuan', jsonb_build_array(jsonb_build_object('satuan', 'gram', 'konversi_ke_dasar', 1)),
  'outlet', jsonb_build_array(jsonb_build_object('outlet_id', '02', 'berlaku', true, 'harga_modal_awal', 9999))
));
select is(
  (select harga_modal from outlet.stok_saldo where outlet_id = '02' and bahan_id = '22222222-2222-4222-8222-222222222201'),
  1500::numeric,
  'harga_modal tidak tertimpa harga_modal_awal saat kartu_stok non-Faktur sudah ada'
);

reset role;
select ok(
  not exists (
    (select jenis_item, item_id, saldo, harga_modal, status_stok from ck.stok_saldo except select * from ck_saldo_awal)
    union all
    (select * from ck_saldo_awal except select jenis_item, item_id, saldo, harga_modal, status_stok from ck.stok_saldo)
  ),
  'Saldo stok CK tidak berubah'
);
select is(
  (select count(*)::bigint from ck.kartu_stok),
  (select jumlah from ck_kartu_awal),
  'Jumlah baris kartu stok CK tidak berubah'
);

select * from finish();
rollback;
