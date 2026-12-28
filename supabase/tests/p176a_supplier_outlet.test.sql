begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

create function pg_temp.identitas(nama text) returns uuid language sql immutable as $$
  select md5('p176a-' || nama)::uuid
$$;
create function pg_temp.pakai(nama text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', coalesce(pg_temp.identitas(nama)::text, ''), true)
$$;
create function pg_temp.alamat(nama text) returns text language sql immutable as $$
  select 'uji.p176a.' || nama || chr(64) || 'example.test'
$$;

insert into public.undangan(alamat, peran)
select pg_temp.alamat(nama), peran::public.peran
from (values ('owner', 'owner'), ('manager', 'manager'), ('purchasing', 'purchasing'),
  ('finance', 'finance'), ('inventory', 'inventory'), ('logistik', 'logistik'), ('hrd', 'hrd'),
  ('crew', 'crew'), ('nonaktif', 'manager')) peserta(nama, peran);
insert into auth.users(id, email, raw_app_meta_data)
select pg_temp.identitas(nama), pg_temp.alamat(nama), '{"provider":"google"}'
from unnest(array['owner','manager','purchasing','finance','inventory','logistik','hrd','crew','nonaktif']) nama;
insert into auth.users(id, email, raw_app_meta_data)
values (pg_temp.identitas('freelance'), 'uji.p176a.freelance' || chr(64) || 'gmail.com', '{"provider":"google"}');
update public.undangan set aktif = false where alamat = pg_temp.alamat('nonaktif');
insert into hrd.karyawan(id, akun_id, outlet_id, nama_lengkap, jabatan, tampil_di_web, wajib_absen, tanggal_tercatat)
values ('P176A-CREW', pg_temp.identitas('crew'), '02', 'Crew Uji P176A', 'Kasir', true, true, current_date - 10);

create temp table uji (id uuid);
grant select, insert on uji to authenticated;
create function pg_temp.muatan(id uuid default null) returns jsonb language sql immutable as $$
  select jsonb_build_object('id', id, 'sumber', 'supplier_luar', 'nama', 'Supplier Uji P176A', 'telepon', 'uji')
$$;
create function pg_temp.baris(id text) returns jsonb language sql stable as $$
  select nilai from jsonb_array_elements(outlet_daftar_supplier()) nilai where nilai->>'id' = id
$$;
create function pg_temp.jejak(tabel regclass) returns text language plpgsql as $$
declare ringkas text;
begin
  execute format('select md5(coalesce(string_agg(to_jsonb(t)::text, E''\n'' order by to_jsonb(t)::text), '''')) from %s t', tabel)
    into ringkas;
  return ringkas;
end $$;
create temporary table sebelum as
select t, pg_temp.jejak(t) as data from unnest(array[
  'outlet.stok_saldo', 'outlet.kartu_stok', 'ck.stok_saldo', 'ck.kartu_stok',
  'fin.pembayaran', 'fin.pembayaran_faktur', 'fin.wallet_bayar', 'fin.wallet_catatan'
]::regclass[]) t;

select ok(not has_table_privilege('authenticated','outlet.riwayat_supplier','SELECT, INSERT'), 'Riwayat pelaku privat');
select ok(not has_function_privilege('anon', f, 'EXECUTE')
  and not has_function_privilege('service_role', f, 'EXECUTE')
  and has_function_privilege('authenticated', f, 'EXECUTE'), 'Izin eksekusi ' || f)
from unnest(array['outlet_daftar_supplier()', 'outlet_simpan_supplier(jsonb)', 'outlet_hapus_supplier(jsonb)',
  'outlet_rincian_metode_supplier(jsonb)']) f;
set local role authenticated;
select pg_temp.pakai('purchasing');
select is(pg_temp.baris('CK')->>'nama', 'Central Kitchen', 'Nama identitas sistem');
select is(pg_temp.baris('CK')->>'status', 'aktif', 'Status identitas sistem');
select is(pg_temp.baris('CK')->>'sumber', 'CK', 'Penanda identitas sistem');
insert into uji
select outlet_simpan_supplier(pg_temp.muatan() || '{"termin_hari":2,"metode_bayar":[{"jenis":"tunai"}],"pelaku":"abaikan","peran":"owner"}');
select is((select nama from ck_supplier where id = uji.id), 'Supplier Uji P176A', 'ID dan nama sama melalui CK') from uji;
select is((select termin_hari from ck_supplier where id = uji.id), 2::smallint, 'Termin Outlet tersimpan di CK') from uji;
select is(pg_temp.baris(id::text)->>'ada_metode_bayar', 'true', 'Daftar memuat indikator metode') from uji;
select is(outlet_rincian_metode_supplier(jsonb_build_object('supplier', id))#>>'{metode,0,jenis}', 'tunai',
  'Purchasing membaca metode yang sama') from uji;
select lives_ok($$select ck_simpan_supplier(pg_temp.muatan(id) || '{"nama":"Supplier CK Uji P176A","status":"nonaktif"}') from uji$$,
  'CK masih bisa menulis master bersama');
select is(pg_temp.baris(id::text)->>'nama', 'Supplier CK Uji P176A', 'Outlet membaca perubahan CK') from uji;
select is(pg_temp.baris(id::text)->>'status', 'nonaktif', 'Status bersama ikut berubah') from uji;
select throws_ok($$select outlet_simpan_supplier(pg_temp.muatan() || '{"nama":"Supplier CK Uji P176A"}')$$,
  'P0001','SUPPLIER_KEMBAR','Nama ganda ditolak');
select throws_ok($$select outlet_simpan_supplier(pg_temp.muatan() || '{"nama":"Central Kitchen"}')$$,
  'P0001','SUPPLIER_KEMBAR','Nama Central Kitchen ditolak di Outlet');
select throws_ok($$select outlet_simpan_supplier(pg_temp.muatan() || '{"nama":"  central kitchen  "}')$$,
  'P0001','SUPPLIER_KEMBAR','Nama central kitchen berspasi dan huruf kecil ditolak di Outlet');
select throws_ok($$select outlet_simpan_supplier(pg_temp.muatan(id) || '{"nama":"CENTRAL KITCHEN"}') from uji$$,
  'P0001','SUPPLIER_KEMBAR','Ubah nama ke CENTRAL KITCHEN ditolak di Outlet');
select throws_ok($$select ck_simpan_supplier(pg_temp.muatan() || '{"nama":"central kitchen"}')$$,
  'P0001','SUPPLIER_KEMBAR','Nama central kitchen ditolak di CK');
select throws_ok($$select outlet_simpan_supplier(pg_temp.muatan() || '{"nama":"  "}')$$,
  'P0001','Nama supplier wajib diisi.','Nama kosong ditolak');
select throws_ok($$select outlet_simpan_supplier(pg_temp.muatan() || '{"telepon":""}')$$,
  'P0001','TELEPON_WAJIB','Telepon wajib');
select throws_ok($$select outlet_simpan_supplier(pg_temp.muatan(id) || '{"kategori_wallet_id":"p176a-tidak-ada"}') from uji$$,
  'P0001','Pilih kategori yang masih tersedia di Wallet.','ID kategori tak sah ditolak');
select throws_ok($$select outlet_simpan_supplier(pg_temp.muatan(id) || '{"kategori_wallet":"p176a-tidak-ada"}') from uji$$,
  'P0001','Pilih kategori yang masih tersedia di Wallet.','Nama kategori bebas ditolak');
select throws_ok($$select outlet_simpan_supplier(pg_temp.muatan(id) || '{"revisi_metode_bayar":0,"metode_bayar":[]}' ) from uji$$,
  'P0001','Metode pembayaran sudah berubah. Muat ulang sebelum menyimpan.','Revisi usang ditolak');
select throws_ok($$select outlet_simpan_supplier(pg_temp.muatan(id) || jsonb_build_object(
  'revisi_metode_bayar',outlet_rincian_metode_supplier(jsonb_build_object('supplier',id))->'revisi',
  'metode_bayar','[{"jenis":"tunai"},{"jenis":"tunai"}]'::jsonb)) from uji$$,
  'P0001','Pilih jenis metode pembayaran yang belum ada.','Metode baru ganda ditolak');
select is(pg_temp.baris(id::text)->>'nama', 'Supplier CK Uji P176A', 'Penolakan metode membatalkan perubahan master') from uji;
select throws_ok($$select outlet_hapus_supplier(pg_temp.muatan(id)) from uji$$,'42501','AKSES_DITOLAK','Purchasing tidak bisa hapus');
select throws_ok($$select outlet_simpan_supplier(pg_temp.muatan() || '{"id":"CK"}')$$,
  'P0001','Central Kitchen hanya bisa dilihat.','ID sistem tidak dapat diubah');
select throws_ok($$select outlet_simpan_supplier(pg_temp.muatan(id) || '{"sumber":"CK"}') from uji$$,
  'P0001','Central Kitchen hanya bisa dilihat.','UUID eksternal tidak cocok dengan sumber sistem');
select throws_ok($$select outlet_simpan_supplier(pg_temp.muatan() || '{"sumber":"salah"}')$$,
  'P0001','Sumber supplier tidak valid.','Sumber lain ditolak');

select pg_temp.pakai('finance');
select is(pg_temp.baris(id::text)->>'ada_metode_bayar', 'true', 'Finance melihat indikator') from uji;
select ok(not (pg_temp.baris(id::text) ?| array['metode','riwayat','revisi']), 'Daftar Finance berisi data umum saja') from uji;
select throws_ok($$select outlet_rincian_metode_supplier(jsonb_build_object('supplier',id)) from uji$$,
  '42501','AKSES_DITOLAK','Finance tidak membuka rincian melalui Outlet');
select throws_ok($$select outlet_simpan_supplier(pg_temp.muatan() || '{"peran":"owner"}')$$,
  '42501','AKSES_DITOLAK','Peran kiriman Finance tidak memberi izin simpan');
select throws_ok($$select outlet_hapus_supplier(pg_temp.muatan(id)) from uji$$,
  '42501','AKSES_DITOLAK','Finance tidak menghapus');

create function pg_temp.uji_tolak(nama text) returns setof text language plpgsql as $$
begin
  perform pg_temp.pakai(nama);
  return next throws_ok('select outlet_daftar_supplier()', '42501', 'AKSES_DITOLAK', coalesce(nama,'tanpa sesi') || ' tidak membaca Outlet');
  return next throws_ok('select outlet_rincian_metode_supplier(''{}'')', '42501', 'AKSES_DITOLAK', coalesce(nama,'tanpa sesi') || ' tidak membuka metode');
  return next throws_ok('select outlet_simpan_supplier(pg_temp.muatan())', '42501', 'AKSES_DITOLAK', coalesce(nama,'tanpa sesi') || ' tidak menyimpan Outlet');
  return next throws_ok('select outlet_hapus_supplier(pg_temp.muatan())', '42501', 'AKSES_DITOLAK', coalesce(nama,'tanpa sesi') || ' tidak menghapus Outlet');
end $$;
select pg_temp.uji_tolak(nama)
from unnest(array['crew','inventory','logistik','hrd','freelance','nonaktif',null]) nama;
select pg_temp.pakai('inventory');
select is((select nama from ck_supplier where id = uji.id), 'Supplier CK Uji P176A', 'Inventory tetap bisa baca CK') from uji;
select lives_ok($$select ck_simpan_supplier(pg_temp.muatan(id) || '{"nama":"Inventory Uji P176A"}') from uji$$,
  'Inventory tetap bisa simpan data umum lewat CK');

reset role;
insert into ck.purchase_order(nomor,tanggal,status,supplier_id,dibuat_oleh)
select 'P176A-PO-DRAF', current_date, 'Draf', id, pg_temp.identitas('purchasing') from uji
union all select 'P176A-PO-LAMA', current_date, 'Menunggu', id, pg_temp.identitas('purchasing') from uji;
insert into ck.faktur(nomor,tanggal,status,supplier_id,sumber,dibuat_oleh)
select 'P176A-FP-DRAF', current_date, 'Draf', id, 'Tanpa PO', pg_temp.identitas('purchasing') from uji;
set local role authenticated;
select pg_temp.pakai('manager');
select lives_ok($$select outlet_simpan_supplier(pg_temp.muatan(id) ||
  jsonb_build_object('kategori_wallet_id',(select fin_pilihan_kategori_wallet()->0->>'id'))) from uji$$,
  'Manager menyimpan kategori aktif');
select throws_ok($$select outlet_hapus_supplier('{"sumber":"supplier_luar","id":"CK"}')$$,
  'P0001','Central Kitchen hanya bisa dilihat.','Manager tidak menghapus identitas sistem');
create function pg_temp.rujukan_hapus() returns jsonb language plpgsql as $$
declare rujukan text;
begin
  perform outlet_hapus_supplier(pg_temp.muatan(id)) from uji;
  return '[]';
exception when raise_exception then
  if sqlerrm <> 'MASIH_DIPAKAI' then raise; end if;
  get stacked diagnostics rujukan = pg_exception_detail;
  return rujukan::jsonb;
end $$;
select is((select array_agg(r->>'nomor' order by r->>'nomor') from jsonb_array_elements(pg_temp.rujukan_hapus()) r),
  array['P176A-FP-DRAF','P176A-PO-DRAF'], 'Penolakan Manager membawa nomor PO dan Faktur Draf');

reset role;
delete from ck.faktur where nomor = 'P176A-FP-DRAF';
delete from ck.purchase_order where nomor = 'P176A-PO-DRAF';
set local role authenticated;
select pg_temp.pakai('owner');
select lives_ok($$select outlet_hapus_supplier(pg_temp.muatan(id)) from uji$$, 'Owner menghapus lunak tanpa Draf');
select is(pg_temp.baris(id::text), null::jsonb, 'Supplier terhapus hilang dari daftar Outlet') from uji;
select ok(not exists (select from ck_supplier where id = uji.id), 'Supplier terhapus hilang dari daftar CK') from uji;
select throws_ok($$select outlet_rincian_metode_supplier(jsonb_build_object('supplier',id)) from uji$$,
  'P0001','TIDAK_DITEMUKAN','Rincian Outlet untuk supplier terhapus ditolak');
reset role;
select ok(exists (select from ck.supplier where id = uji.id and dihapus_pada is not null), 'Induk historis tetap ada') from uji;
select is((select supplier_id from ck.purchase_order where nomor = 'P176A-PO-LAMA'), id, 'PO lama merujuk identitas yang sama') from uji;
select is((select jsonb_agg(jsonb_build_array(aksi, pelaku, peran) order by r.id)
  from outlet.riwayat_supplier r where r.supplier_id = uji.id),
  jsonb_build_array(jsonb_build_array('tambah', pg_temp.identitas('purchasing'), 'purchasing'),
    jsonb_build_array('ubah', pg_temp.identitas('manager'), 'manager'),
    jsonb_build_array('hapus', pg_temp.identitas('owner'), 'owner')), 'Audit memakai identitas dan peran sesi') from uji;
select is(pg_temp.jejak(t), data, 'Isi sebelum dan sesudah sama untuk ' || t::text) from sebelum;
select * from finish();
rollback;
