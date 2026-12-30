begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

create function pg_temp.id(n text) returns uuid language sql immutable as $$ select md5('p176e-' || n)::uuid $$;
create function pg_temp.alamat(n text) returns text language sql immutable as $$ select 'p176e-' || n || chr(64) || 'example.invalid' $$;
create function pg_temp.login(n text) returns void language sql as $$ select set_config('request.jwt.claim.sub', pg_temp.id(n)::text, true) $$;
create function pg_temp.hari() returns date language sql stable as $$ select (now() at time zone 'Asia/Jakarta')::date $$;
create function pg_temp.baris(p_bahan uuid, p_qty numeric, p_alasan text default 'Bahan rusak') returns jsonb language sql as $$
  select jsonb_build_array(jsonb_build_object('bahan_id', p_bahan,
    'satuan_id', case when p_bahan = pg_temp.id('bahan-kurang') then pg_temp.id('gram-kurang') else pg_temp.id('gram') end,
    'satuan_dasar', 'gram', 'satuan', 'gram', 'konversi', 1, 'qty', p_qty, 'alasan', p_alasan, 'catatan', 'Uji sintetis'))
$$;
create function pg_temp.data(p_token text, p_bahan uuid, p_qty numeric, p_draf boolean) returns jsonb language sql as $$
  select jsonb_build_object('permintaan', pg_temp.id(p_token), 'outlet_id', '02', 'tanggal', pg_temp.hari(),
    'catatan', 'Dokumen uji', 'draf', p_draf, 'baris', pg_temp.baris(p_bahan, p_qty))
$$;

insert into public.undangan(alamat, peran)
select pg_temp.alamat(n), p::public.peran
from (values ('owner','owner'), ('purchasing','purchasing'), ('finance','finance'), ('crew','crew'), ('crew-lain','crew')) v(n,p);
insert into auth.users(id, email, raw_app_meta_data)
select pg_temp.id(n), pg_temp.alamat(n), '{"provider":"google"}'::jsonb
from unnest(array['owner','purchasing','finance','crew','crew-lain']) n;

insert into outlet.bahan(id, sku, nama, status, monitor)
values (pg_temp.id('bahan'), 'P176E-BHN', 'Bahan Terbuang Uji', 'aktif', false),
  (pg_temp.id('bahan-kurang'), 'P176E-KRG', 'Bahan Kurang Uji', 'aktif', false);
insert into outlet.bahan_satuan(id, bahan_id, urutan, satuan, konversi_ke_dasar)
values (pg_temp.id('gram'), pg_temp.id('bahan'), 1, 'gram', 1),
  (pg_temp.id('gram-kurang'), pg_temp.id('bahan-kurang'), 1, 'gram', 1);
insert into outlet.bahan_outlet(bahan_id, outlet_id, berlaku)
values (pg_temp.id('bahan'), '02', true), (pg_temp.id('bahan-kurang'), '02', true);
insert into outlet.stok_saldo(outlet_id, bahan_id, saldo, status_stok)
values ('02', pg_temp.id('bahan'), 100, 'Normal'), ('02', pg_temp.id('bahan-kurang'), 2, 'Normal');
insert into outlet.kartu_stok(outlet_id, bahan_id, tanggal, jenis_mutasi, kolom_daftar, perubahan, stok_setelah,
  jenis_dokumen, dokumen_id, dibuat_oleh)
values ('02', pg_temp.id('bahan'), pg_temp.hari() - 1, 'Awal', 'Awal', 100, 100, 'Awal', pg_temp.id('awal'), pg_temp.id('owner')),
  ('02', pg_temp.id('bahan-kurang'), pg_temp.hari() - 1, 'Awal', 'Awal', 2, 2, 'Awal', pg_temp.id('awal-kurang'), pg_temp.id('owner'));

select ok(not has_table_privilege('authenticated', 'outlet.stok_terbuang', 'SELECT'), 'Tabel Outlet tetap privat');
select pg_temp.login('owner');
select (public.outlet_simpan_terbuang(pg_temp.data('draf', pg_temp.id('bahan'), 10, true))->>'id') as draf \gset
select is((select status from outlet.stok_terbuang where id = :'draf'), 'Draf', 'Simpan Draf menghasilkan Draf');
select is((select saldo from outlet.stok_saldo where outlet_id = '02' and bahan_id = pg_temp.id('bahan')), 100::numeric, 'Draf tidak mengubah saldo');
select is((select count(*) from outlet.kartu_stok where dokumen_id = :'draf'::uuid), 0::bigint, 'Draf tidak menambah kartu stok');
select is((public.outlet_simpan_terbuang(pg_temp.data('draf', pg_temp.id('bahan'), 10, true))->>'id'), :'draf', 'Permintaan simpan ulang idempoten');
select (public.outlet_simpan_terbuang(pg_temp.data('ajukan-draf', pg_temp.id('bahan'), 10, true))->>'id') as ajukan_draf \gset
insert into storage.objects(bucket_id,name,metadata)
select 'outlet-terbuang-foto', :'ajukan_draf' || '/' || id || '.jpg', '{"mimetype":"image/jpeg","size":100}'::jsonb
from outlet.stok_terbuang_baris where terbuang_id = :'ajukan_draf';
select (public.outlet_simpan_terbuang(jsonb_build_object(
  'id', :'ajukan_draf', 'revisi', (select revisi from outlet.stok_terbuang where id = :'ajukan_draf'),
  'permintaan', pg_temp.id('ajukan'), 'outlet_id', '02', 'tanggal', pg_temp.hari(),
  'catatan', 'Dokumen uji', 'draf', false, 'baris', pg_temp.baris(pg_temp.id('bahan'), 10)))->>'id') as diajukan \gset
select is((select status from outlet.stok_terbuang where id = :'diajukan'), 'Menunggu persetujuan', 'Ajukan masuk Menunggu persetujuan');
select is((select saldo from outlet.stok_saldo where outlet_id = '02' and bahan_id = pg_temp.id('bahan')), 100::numeric, 'Ajukan tetap tidak mengubah saldo');

select pg_temp.login('purchasing');
select (select revisi from outlet.stok_terbuang where id = :'diajukan') as revisi_setujui \gset
select jsonb_build_object('id', :'diajukan', 'permintaan', pg_temp.id('setujui'),
  'aksi', 'setujui', 'revisi', :'revisi_setujui') as muatan_setujui \gset
select (public.outlet_aksi_terbuang(:'muatan_setujui'::jsonb)->>'status') as putus \gset
select is(:'putus'::text, 'Disetujui'::text, 'Purchasing dapat menyetujui');
select is((select saldo from outlet.stok_saldo where outlet_id = '02' and bahan_id = pg_temp.id('bahan')), 90::numeric, 'Setujui mengurangi stok tepat sekali');
select is((select tanggal from outlet.kartu_stok where dokumen_id = :'diajukan'::uuid order by urutan_simpan limit 1), pg_temp.hari(), 'Gerakan memakai tanggal dokumen');
select is((public.outlet_aksi_terbuang(:'muatan_setujui'::jsonb)->>'status'), 'Disetujui', 'Setujui ulang memakai hasil idempoten');
select is((select count(*) from outlet.kartu_stok where dokumen_id = :'diajukan'::uuid), 1::bigint, 'Setujui ulang tidak menggandakan kartu');

select pg_temp.login('owner');
select (public.outlet_simpan_terbuang(pg_temp.data('tolak-draf', pg_temp.id('bahan'), 5, true))->>'id') as tolak \gset
insert into storage.objects(bucket_id,name,metadata)
select 'outlet-terbuang-foto', :'tolak' || '/' || id || '.jpg', '{"mimetype":"image/jpeg","size":100}'::jsonb
from outlet.stok_terbuang_baris where terbuang_id = :'tolak';
select (public.outlet_simpan_terbuang(jsonb_build_object(
  'id', :'tolak', 'revisi', (select revisi from outlet.stok_terbuang where id = :'tolak'),
  'permintaan', pg_temp.id('tolak-ajukan'), 'outlet_id', '02', 'tanggal', pg_temp.hari(),
  'catatan', 'Dokumen uji', 'draf', false, 'baris', pg_temp.baris(pg_temp.id('bahan'), 5)))->>'status') as tolak_status \gset
select is(:'tolak_status'::text, 'Menunggu persetujuan'::text, 'Draf Tolak dapat diajukan setelah foto tersedia');
select pg_temp.login('purchasing');
select lives_ok(format('select public.outlet_aksi_terbuang(jsonb_build_object(''id'',%L,''permintaan'',%L,''aksi'',''tolak'',''alasan'',''Periksa foto dan jumlah'',''revisi'',%s))', :'tolak', pg_temp.id('tolak-aksi'), (select revisi from outlet.stok_terbuang where id = :'tolak')), 'Tolak menyimpan alasan');
select is((select status from outlet.stok_terbuang where id = :'tolak'), 'Ditolak', 'Status menjadi Ditolak');
select is((select saldo from outlet.stok_saldo where outlet_id = '02' and bahan_id = pg_temp.id('bahan')), 90::numeric, 'Tolak tidak mengubah saldo');
select pg_temp.login('owner');
select lives_ok(format('select public.outlet_simpan_terbuang(jsonb_build_object(''id'',%L,''revisi'',%s,''permintaan'',%L,''outlet_id'',''02'',''tanggal'',pg_temp.hari(),''catatan'',''Perbaikan'',''draf'',true,''perbaiki'',true,''baris'',pg_temp.baris(%L,4)))', :'tolak', (select revisi from outlet.stok_terbuang where id = :'tolak'), pg_temp.id('perbaiki'), pg_temp.id('bahan')), 'Dokumen Ditolak dapat diperbaiki menjadi Draf');
select throws_ok(format('select public.outlet_aksi_terbuang(jsonb_build_object(''id'',%L,''revisi'',%s,''permintaan'',%L,''aksi'',''hapus''))', :'tolak', (select revisi from outlet.stok_terbuang where id = :'tolak'), pg_temp.id('tolak-hapus')), 'P0001', 'Draf pernah ditolak. Riwayat penolakan harus disimpan.', 'Draf hasil penolakan tidak dapat dihapus');

select (public.outlet_simpan_terbuang(pg_temp.data('kurang-draf', pg_temp.id('bahan-kurang'), 5, true))->>'id') as kurang \gset
insert into storage.objects(bucket_id,name,metadata)
select 'outlet-terbuang-foto', :'kurang' || '/' || id || '.jpg', '{"mimetype":"image/jpeg","size":100}'::jsonb
from outlet.stok_terbuang_baris where terbuang_id = :'kurang';
select throws_ok(format('select public.outlet_simpan_terbuang(jsonb_build_object(''id'',%L,''revisi'',%s,''permintaan'',%L,''outlet_id'',''02'',''tanggal'',pg_temp.hari(),''draf'',false,''baris'',pg_temp.baris(%L,5)))', :'kurang', (select revisi from outlet.stok_terbuang where id = :'kurang'), pg_temp.id('kurang-ajukan'), pg_temp.id('bahan-kurang')), 'P0001', 'Periksa barang yang ditandai.', 'Pengajuan minus ditolak');
select is((select status from outlet.stok_terbuang where id = :'kurang'), 'Draf', 'Pengajuan minus gagal atomik dan tetap Draf');
select is((select count(*) from outlet.stok_terbuang_baris where terbuang_id = :'kurang'), 1::bigint, 'Gagal Ajukan mempertahankan isi Draf');
select (public.outlet_simpan_terbuang(pg_temp.data('telat-draf', pg_temp.id('bahan'), 20, true))->>'id') as telat \gset
insert into storage.objects(bucket_id,name,metadata)
select 'outlet-terbuang-foto', :'telat' || '/' || id || '.jpg', '{"mimetype":"image/jpeg","size":100}'::jsonb
from outlet.stok_terbuang_baris where terbuang_id = :'telat';
select (public.outlet_simpan_terbuang(jsonb_build_object('id', :'telat', 'revisi', (select revisi from outlet.stok_terbuang where id = :'telat'), 'permintaan', pg_temp.id('telat-ajukan'), 'outlet_id', '02', 'tanggal', pg_temp.hari(), 'draf', false, 'baris', pg_temp.baris(pg_temp.id('bahan'), 20)))->>'status') as telat_status \gset
select is(:'telat_status'::text, 'Menunggu persetujuan'::text, 'Draf stok terbuang dapat diajukan');
select pg_temp.login('owner');
select lives_ok($$select outlet.terapkan_gerakan_stok('02', pg_temp.id('bahan'), pg_temp.hari(), 'Terbuang', 'TB-GANGGUAN', pg_temp.id('gangguan'), -80, 'Terbuang', pg_temp.id('gangguan'), false, null)$$, 'Gerakan sintetis menghabiskan saldo sesudah Ajukan');
select pg_temp.login('purchasing');
select throws_ok(format('select public.outlet_aksi_terbuang(jsonb_build_object(''id'',%L,''permintaan'',%L,''aksi'',''setujui'',''revisi'',%s))', :'telat', pg_temp.id('telat-setujui'), (select revisi from outlet.stok_terbuang where id = :'telat')), 'P0001', 'Periksa barang yang ditandai.', 'Setujui mengecek saldo terbaru');
select is((select status from outlet.stok_terbuang where id = :'telat'), 'Menunggu persetujuan', 'Gagal Setujui mempertahankan Menunggu persetujuan');

select pg_temp.login('finance');
select throws_ok($$select public.outlet_simpan_terbuang(pg_temp.data('finance', pg_temp.id('bahan'), 1, true))$$, '42501', 'AKSES_DITOLAK', 'Finance tidak dapat menulis');
select throws_ok(format('select public.outlet_aksi_terbuang(jsonb_build_object(''id'',%L,''permintaan'',%L,''aksi'',''tolak'',''alasan'',''Tidak'',''revisi'',%s))', :'telat', pg_temp.id('finance-putus'), (select revisi from outlet.stok_terbuang where id = :'telat')), '42501', 'AKSES_DITOLAK', 'Finance tidak dapat memutuskan');
select throws_ok(format('select public.outlet_detail_terbuang(jsonb_build_object(''id'',%L,''cetak'',true))', :'telat'), '42501', 'CETAK_TIDAK_TERSEDIA', 'Draf Menunggu tidak dapat dicetak');

insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat)
values ('p176e-crew',pg_temp.id('crew'),'02','Crew Uji','Staff',true,true,pg_temp.hari() - 10),
  ('p176e-crew-lain',pg_temp.id('crew-lain'),'01','Crew Lain Uji','Staff',true,true,pg_temp.hari() - 10);
select pg_temp.login('crew');
select throws_ok(format('select public.outlet_aksi_terbuang(jsonb_build_object(''id'',%L,''permintaan'',%L,''aksi'',''void'',''revisi'',%s,''alasan'',''Koreksi uji''))', :'diajukan', pg_temp.id('crew-void'), (select revisi from outlet.stok_terbuang where id = :'diajukan')), '42501', 'AKSES_DITOLAK', 'Crew tidak dapat Void');
select is((select status from outlet.stok_terbuang where id = :'diajukan'), 'Disetujui', 'Void Crew tidak mengubah status');

select pg_temp.login('owner');
select (public.outlet_simpan_terbuang(pg_temp.data('foto-wajib', pg_temp.id('bahan'), 1, true))->>'id') as foto_dok \gset
select throws_ok(format('select public.outlet_simpan_terbuang(jsonb_build_object(''id'',%L,''revisi'',%s,''permintaan'',%L,''outlet_id'',''02'',''tanggal'',pg_temp.hari(),''draf'',false,''baris'',pg_temp.baris(%L,1)))', :'foto_dok', (select revisi from outlet.stok_terbuang where id = :'foto_dok'), pg_temp.id('foto-tanpa'), pg_temp.id('bahan')), 'P0001', 'FOTO_TERBUANG_WAJIB', 'Ajukan tanpa foto ditolak');
insert into storage.objects(bucket_id,name,metadata)
select 'outlet-terbuang-foto', :'foto_dok' || '/' || id || '.jpg', '{"mimetype":"image/jpeg"}'::jsonb
from outlet.stok_terbuang_baris where terbuang_id = :'foto_dok';
select (public.outlet_simpan_terbuang(jsonb_build_object('id', :'foto_dok', 'revisi', (select revisi from outlet.stok_terbuang where id = :'foto_dok'), 'permintaan', pg_temp.id('foto-ada'), 'outlet_id', '02', 'tanggal', pg_temp.hari(), 'draf', false, 'baris', pg_temp.baris(pg_temp.id('bahan'), 1)))->>'status') as foto_status \gset
select is(:'foto_status'::text, 'Menunggu persetujuan'::text, 'Ajukan dengan foto diterima');
select ok((select foto_path is not null from outlet.stok_terbuang_baris where terbuang_id = :'foto_dok'), 'Foto disimpan pada baris bahan');

select pg_temp.login('owner');
select lives_ok(format('select public.outlet_detail_terbuang(jsonb_build_object(''id'',%L,''cetak'',true))', :'diajukan'), 'Dokumen Disetujui dapat dicetak');
select (public.outlet_aksi_terbuang(jsonb_build_object('id', :'diajukan', 'permintaan', pg_temp.id('void'), 'aksi', 'void', 'revisi', (select revisi from outlet.stok_terbuang where id = :'diajukan'), 'alasan', 'Koreksi uji'))->>'status') as voided \gset
select is(:'voided'::text, 'Void'::text, 'Void memakai alasan');
select is((select saldo from outlet.stok_saldo where outlet_id = '02' and bahan_id = pg_temp.id('bahan')), 20::numeric, 'Void membalik gerakan pada tanggal asal');
select is((select count(*) from outlet.kartu_stok where dokumen_id = :'diajukan'::uuid and jenis_mutasi = 'Void Terbuang'), 1::bigint, 'Void menambah jejak kartu');
select throws_ok(format('select public.outlet_detail_terbuang(jsonb_build_object(''id'',%L,''cetak'',true))', :'diajukan'), '42501', 'CETAK_TIDAK_TERSEDIA', 'Dokumen Void tidak dapat dicetak');

-- Lifecycle RLS Storage foto sebagai peran authenticated.
set local role authenticated;
set local storage.allow_delete_query = true;

select pg_temp.login('crew');
select is(public.outlet_izin_foto_terbuang('tidak-valid.jpg', false), false, 'Path tidak valid baca mengembalikan false tanpa cast error');
select is(public.outlet_izin_foto_terbuang('bukan-uuid/bukan-uuid.jpg', true), false, 'Path tidak valid unggah mengembalikan false tanpa cast error');
select is(public.outlet_izin_hapus_foto_terbuang('bukan-uuid/bukan-uuid.jpg'), false, 'Path tidak valid hapus mengembalikan false tanpa cast error');
select is(public.outlet_izin_foto_terbuang(null, false), false, 'Path null mengembalikan false');
select throws_ok($$insert into storage.objects(bucket_id,name,metadata) values ('outlet-terbuang-foto','bukan-uuid/bukan-uuid.jpg','{"mimetype":"image/jpeg","size":10}')$$,
  '42501', null, 'Unggah path tidak valid ditolak RLS tanpa cast error');

-- Buat Draf oleh Crew outlet 02 dan uji unggah/ganti/baca/hapus lintas peran dan lintas outlet.
select public.outlet_simpan_terbuang(pg_temp.data('st-draf-1', pg_temp.id('bahan'), 2, true)) as st_h1 \gset
select (:'st_h1'::jsonb->>'id') as st_id,
  (:'st_h1'::jsonb->>'revisi')::integer as st_rev1,
  (:'st_h1'::jsonb->>'id') || '/' || (:'st_h1'::jsonb->'baris'->0->>'id') || '.jpg' as st_foto1 \gset

select pg_temp.login('crew-lain');
select throws_ok(format('insert into storage.objects(bucket_id,name,metadata) values (''outlet-terbuang-foto'',%L,''{"mimetype":"image/jpeg","size":10}''::jsonb)', :'st_foto1'),
  '42501', null, 'Crew outlet lain tidak dapat mengunggah foto');
select pg_temp.login('finance');
select throws_ok(format('insert into storage.objects(bucket_id,name,metadata) values (''outlet-terbuang-foto'',%L,''{"mimetype":"image/jpeg","size":10}''::jsonb)', :'st_foto1'),
  '42501', null, 'Finance tidak dapat mengunggah foto');

select pg_temp.login('crew');
select lives_ok(format('insert into storage.objects(bucket_id,name,metadata) values (''outlet-terbuang-foto'',%L,''{"mimetype":"image/jpeg","size":100}''::jsonb)', :'st_foto1'),
  'Crew outlet sendiri dapat mengunggah foto baris Draf');
select lives_ok(format('update storage.objects set metadata=''{"mimetype":"image/jpeg","size":105}''::jsonb where bucket_id=''outlet-terbuang-foto'' and name=%L', :'st_foto1'),
  'Crew dapat memperbarui foto baris Draf');
select is((select count(*) from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto1'), 1::bigint, 'Crew dapat membaca foto Draf');
delete from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto1';
select is((select count(*) from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto1'), 1::bigint, 'Foto baris Draf aktif tidak dapat dihapus');

select pg_temp.login('crew-lain');
select is((select count(*) from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto1'), 0::bigint, 'Crew outlet lain tidak dapat membaca foto Draf');
delete from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto1';

-- Simpan ulang Draf mengubah id baris, foto lama tetap terbaca dan tetap terlindungi dari hapus.
select pg_temp.login('crew');
select public.outlet_simpan_terbuang(jsonb_build_object(
  'id', :'st_id', 'revisi', :'st_rev1'::integer, 'permintaan', pg_temp.id('st-draf-2'),
  'outlet_id', '02', 'tanggal', pg_temp.hari(), 'catatan', 'Simpan ulang', 'draf', true,
  'baris', pg_temp.baris(pg_temp.id('bahan'), 2))) as st_h2 \gset
select (:'st_h2'::jsonb->>'revisi')::integer as st_rev2,
  (:'st_h2'::jsonb->'baris'->0->>'foto_path') as st_fp2,
  (:'st_id') || '/' || (:'st_h2'::jsonb->'baris'->0->>'id') || '.jpg' as st_foto2 \gset
select is(:'st_fp2'::text, :'st_foto1'::text, 'Simpan ulang Draf mempertahankan foto_path');
select ok(:'st_foto2'::text <> :'st_foto1'::text, 'Simpan ulang Draf membuat id baris baru');
select is((select count(*) from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto1'), 1::bigint, 'Foto tetap terbaca sesudah Draf disimpan ulang walau id baris berubah');
select pg_temp.login('finance');
select is((select count(*) from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto1'), 1::bigint, 'Finance dapat membaca foto setelah Draf disimpan ulang');
select pg_temp.login('crew');
delete from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto1';
select is((select count(*) from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto1'), 1::bigint, 'Foto yang masih dipakai foto_path tidak dapat dihapus walau id baris berubah');

-- Ganti foto pada Draf, foto baru menggantikan foto_path dan foto lama dapat dibersihkan.
select lives_ok(format('insert into storage.objects(bucket_id,name,metadata) values (''outlet-terbuang-foto'',%L,''{"mimetype":"image/jpeg","size":120}''::jsonb)', :'st_foto2'),
  'Crew dapat mengunggah foto pengganti pada Draf');
select public.outlet_simpan_terbuang(jsonb_build_object(
  'id', :'st_id', 'revisi', :'st_rev2'::integer, 'permintaan', pg_temp.id('st-draf-3'),
  'outlet_id', '02', 'tanggal', pg_temp.hari(), 'catatan', 'Ganti foto', 'draf', true,
  'baris', pg_temp.baris(pg_temp.id('bahan'), 2))) as st_h3 \gset
select (:'st_h3'::jsonb->>'revisi')::integer as st_rev3,
  (:'st_h3'::jsonb->'baris'->0->>'foto_path') as st_fp3 \gset
select is(:'st_fp3'::text, :'st_foto2'::text, 'Simpan ulang sesudah unggah mengganti foto_path ke foto baru');
select is((select count(*) from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto1'), 1::bigint, 'Penulis Draf dapat melihat foto lama untuk dibersihkan');
delete from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto1';
select is((select count(*) from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto1'), 0::bigint, 'Foto lama yang tidak dipakai dapat dihapus saat status Draf');

-- Ajukan -> Ditolak -> Perbaiki -> ganti foto -> Ajukan -> Disetujui.
select public.outlet_simpan_terbuang(jsonb_build_object(
  'id', :'st_id', 'revisi', :'st_rev3'::integer, 'permintaan', pg_temp.id('st-ajukan-1'),
  'outlet_id', '02', 'tanggal', pg_temp.hari(), 'catatan', 'Ajukan 1', 'draf', false,
  'baris', pg_temp.baris(pg_temp.id('bahan'), 2))) as st_h4 \gset
select (:'st_h4'::jsonb->>'revisi')::integer as st_rev4,
  (:'st_id') || '/' || (:'st_h4'::jsonb->'baris'->0->>'id') || '.jpg' as st_foto_ajukan \gset
select is((select count(*) from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto2'), 1::bigint, 'Foto tetap terbaca setelah diajukan');
select throws_ok(format('insert into storage.objects(bucket_id,name,metadata) values (''outlet-terbuang-foto'',%L,''{"mimetype":"image/jpeg","size":10}''::jsonb)', :'st_foto_ajukan'),
  '42501', null, 'Unggah foto pada status Menunggu persetujuan ditolak');
delete from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto2';
select is((select count(*) from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto2'), 1::bigint, 'Foto Menunggu persetujuan tidak dapat dihapus');

select pg_temp.login('purchasing');
select public.outlet_aksi_terbuang(jsonb_build_object(
  'id', :'st_id', 'revisi', :'st_rev4'::integer, 'permintaan', pg_temp.id('st-tolak'),
  'aksi', 'tolak', 'alasan', 'Perjelas foto')) as st_h5 \gset
select (:'st_h5'::jsonb->>'revisi')::integer as st_rev5 \gset
select is((select count(*) from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto2'), 1::bigint, 'Foto tetap terbaca saat status Ditolak');

select pg_temp.login('crew');
delete from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto2';
select is((select count(*) from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto2'), 1::bigint, 'Foto Ditolak tidak dapat dihapus');
select public.outlet_simpan_terbuang(jsonb_build_object(
  'id', :'st_id', 'revisi', :'st_rev5'::integer, 'permintaan', pg_temp.id('st-perbaiki'),
  'outlet_id', '02', 'tanggal', pg_temp.hari(), 'catatan', 'Perbaikan foto', 'draf', true, 'perbaiki', true,
  'baris', pg_temp.baris(pg_temp.id('bahan'), 2))) as st_h6 \gset
select (:'st_h6'::jsonb->>'revisi')::integer as st_rev6,
  (:'st_id') || '/' || (:'st_h6'::jsonb->'baris'->0->>'id') || '.jpg' as st_foto3 \gset
select is((select count(*) from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto2'), 1::bigint, 'Foto lama tetap terbaca setelah Ditolak diperbaiki');
select lives_ok(format('insert into storage.objects(bucket_id,name,metadata) values (''outlet-terbuang-foto'',%L,''{"mimetype":"image/jpeg","size":130}''::jsonb)', :'st_foto3'),
  'Crew dapat mengunggah foto baru pada Draf hasil Perbaiki');
select public.outlet_simpan_terbuang(jsonb_build_object(
  'id', :'st_id', 'revisi', :'st_rev6'::integer, 'permintaan', pg_temp.id('st-draf-4'),
  'outlet_id', '02', 'tanggal', pg_temp.hari(), 'catatan', 'Simpan perbaikan', 'draf', true,
  'baris', pg_temp.baris(pg_temp.id('bahan'), 2))) as st_h7 \gset
select (:'st_h7'::jsonb->>'revisi')::integer as st_rev7,
  (:'st_h7'::jsonb->'baris'->0->>'foto_path') as st_fp7 \gset
select is(:'st_fp7'::text, :'st_foto3'::text, 'Perbaikan menyimpan foto baru');
delete from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto2';
select is((select count(*) from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto2'), 0::bigint, 'Foto lama setelah diganti pada Draf Perbaiki dapat dihapus');

select public.outlet_simpan_terbuang(jsonb_build_object(
  'id', :'st_id', 'revisi', :'st_rev7'::integer, 'permintaan', pg_temp.id('st-ajukan-2'),
  'outlet_id', '02', 'tanggal', pg_temp.hari(), 'catatan', 'Ajukan 2', 'draf', false,
  'baris', pg_temp.baris(pg_temp.id('bahan'), 2))) as st_h8 \gset
select (:'st_h8'::jsonb->>'revisi')::integer as st_rev8 \gset
select pg_temp.login('purchasing');
select is((public.outlet_aksi_terbuang(jsonb_build_object(
  'id', :'st_id', 'revisi', :'st_rev8'::integer, 'permintaan', pg_temp.id('st-setujui'),
  'aksi', 'setujui'))->>'status'), 'Disetujui', 'Dokumen hasil perbaikan dapat disetujui');
select is((select count(*) from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto3'), 1::bigint, 'Purchasing dapat membaca foto Disetujui');
select pg_temp.login('finance');
select is((select count(*) from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto3'), 1::bigint, 'Finance dapat membaca foto Disetujui');
select pg_temp.login('crew');
select is((select count(*) from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto3'), 1::bigint, 'Crew dapat membaca foto Disetujui');
delete from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto3';
select is((select count(*) from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto3'), 1::bigint, 'Foto Disetujui tidak dapat dihapus');
select is(public.outlet_izin_hapus_foto_terbuang(:'st_id' || '/' || pg_temp.id('yatim-non-draf')::text || '.jpg'), false, 'Penghapusan berkas pada dokumen non-Draf ditolak');
select pg_temp.login('crew-lain');
select is((select count(*) from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_foto3'), 0::bigint, 'Crew outlet lain tidak dapat membaca foto Disetujui');

-- Hapus Draf membersihkan sisa foto secara terkontrol hanya untuk penulis outlet terkait.
select pg_temp.login('owner');
select public.outlet_simpan_terbuang(pg_temp.data('st-hapus-draf', pg_temp.id('bahan'), 1, true)) as st_hd1 \gset
select (:'st_hd1'::jsonb->>'id') as st_hd_id,
  (:'st_hd1'::jsonb->>'revisi')::integer as st_hd_rev,
  (:'st_hd1'::jsonb->>'id') || '/' || (:'st_hd1'::jsonb->'baris'->0->>'id') || '.jpg' as st_hd_foto \gset
select lives_ok(format('insert into storage.objects(bucket_id,name,metadata) values (''outlet-terbuang-foto'',%L,''{"mimetype":"image/jpeg","size":90}''::jsonb)', :'st_hd_foto'),
  'Owner dapat mengunggah foto pada Draf yang akan dihapus');
select is((public.outlet_aksi_terbuang(jsonb_build_object(
  'id', :'st_hd_id', 'revisi', :'st_hd_rev'::integer, 'permintaan', pg_temp.id('st-hapus-aksi'),
  'aksi', 'hapus'))->>'status'), 'Draf', 'Draf murni dapat dihapus');
select pg_temp.login('crew-lain');
delete from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_hd_foto';
select pg_temp.login('owner');
select is((select count(*) from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_hd_foto'), 1::bigint, 'Crew outlet lain tidak dapat menghapus foto Draf terhapus');
delete from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_hd_foto';
select is((select count(*) from storage.objects where bucket_id='outlet-terbuang-foto' and name=:'st_hd_foto'), 0::bigint, 'Owner dapat membersihkan foto sesudah Draf dihapus');

reset role;
select * from finish();
rollback;
