begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

create function pg_temp.login(nama text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', md5('p146-' || nama)::uuid::text, true)::text
$$;
create function pg_temp.mail(nama text) returns text language sql immutable as $$
  select 'uji.p146.' || nama || chr(64) || 'gmail.com'
$$;

insert into public.undangan(alamat, peran)
select pg_temp.mail(nama), peran::public.peran from (values
  ('owner', 'owner'),
  ('manager', 'manager'),
  ('purchasing', 'purchasing'),
  ('finance', 'finance'),
  ('hrd', 'hrd'),
  ('logistik', 'logistik'),
  ('inventory', 'inventory'),
  ('crew02', 'crew'),
  ('crewresign', 'crew')
) as u(nama, peran);

insert into auth.users(id, email, raw_app_meta_data)
select md5('p146-' || nama)::uuid, pg_temp.mail(nama), '{"provider":"google"}'
from unnest(array['owner','manager','purchasing','finance','hrd','logistik','inventory','crew02','crewresign','freelance']) as nama;

insert into public.profil(id, undangan_id)
select md5('p146-' || nama)::uuid, u.id
from unnest(array['owner','manager','purchasing','finance','hrd','logistik','inventory','crew02','crewresign']) as nama
join public.undangan u on u.alamat = pg_temp.mail(nama);

insert into hrd.karyawan(id, akun_id, outlet_id, nama_lengkap, jabatan, tampil_di_web, tanggal_keluar) values
  ('P146-CREW-02', md5('p146-crew02')::uuid, '02', 'Crew Uji Outlet Dua', 'Kasir', true, null),
  ('P146-RESIGN', md5('p146-crewresign')::uuid, '02', 'Crew Resign Uji', 'Staff', true, current_date - 2),
  ('P146-EMP-01', null, '01', 'Karyawan Uji Outlet Satu', 'Staff', true, null);

select has_table('hrd', 'outlet_riwayat', 'Tabel audit outlet tersedia');
select ok(
  not has_table_privilege('authenticated', 'hrd.outlet_riwayat', 'SELECT'),
  'Tabel audit outlet tidak bisa dibaca langsung'
);
select ok(
  not has_function_privilege('anon', 'public.outlet_simpan(jsonb)', 'EXECUTE')
  and not has_function_privilege('anon', 'public.outlet_daftar()', 'EXECUTE')
  and not has_function_privilege('anon', 'public.outlet_hapus(jsonb)', 'EXECUTE')
  and not has_function_privilege('anon', 'public.outlet_pilihan()', 'EXECUTE'),
  'Anon tidak bisa memanggil RPC outlet'
);
select ok(
  (select count(*) = 0 from pg_constraint
    where conrelid = 'hrd.wallet_outlet'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) like '%06%'),
  'Batasan kode outlet di hrd.wallet_outlet tidak diubah untuk 06'
);

-- Cek bentuk publik hrd_outlet tetap hanya id dan nama untuk 7 baris awal.
set local role authenticated;
select pg_temp.login('owner');
select is(jsonb_array_length(public.hrd_outlet()), 7, 'hrd_outlet tetap memuat 7 lokasi awal');
select is(
  (select array_agg(k order by k) from jsonb_object_keys(public.hrd_outlet()->0) k),
  array['id', 'nama'],
  'hrd_outlet hanya mengembalikan id dan nama'
);

-- Manager menambah outlet 06 -> status Belum lengkap dan tercatat di audit.
select pg_temp.login('manager');
select is(
  public.outlet_simpan('{"kode":"06","nama":"Outlet Uji Enam","kota":"Kota Contoh"}'::jsonb)->>'status',
  'Belum lengkap',
  'Manager menambah outlet 06 dan statusnya Belum lengkap'
);
select is(
  (select aktif from hrd.outlet where id = '06'),
  false,
  'Outlet baru mulai nonaktif sampai lengkap'
);

-- Gagal membuka outlet yang belum lengkap.
select throws_ok(
  $$select public.outlet_simpan('{"id_lama":"06","kode":"06","nama":"Outlet Uji Enam","status":"Buka"}'::jsonb)$$,
  'P0001',
  'Lengkapi lokasi, jam kerja, dan akun Wallet sebelum memilih Buka.',
  'Buka outlet belum lengkap ditolak'
);

-- Tambah titik & radius pada outlet 06 masih Belum lengkap (jam kerja dan wallet belum terisi).
select is(
  public.outlet_simpan('{"id_lama":"06","kode":"06","nama":"Outlet Uji Enam","titik":{"lintang":-7.6,"bujur":112.1},"radius_meter":120}'::jsonb)->>'status',
  'Belum lengkap',
  'Lokasi saja belum cukup untuk status Buka'
);
-- Ubah kode outlet 06 yang belum dipakai diperbolehkan.
select is(
  public.outlet_simpan('{"id_lama":"06","kode":"06B","nama":"Outlet Uji Enam"}'::jsonb)->>'kode',
  '06B',
  'Kode outlet belum dipakai masih bisa diubah'
);
-- Hapus outlet belum dipakai berhasil.
select lives_ok(
  $$select public.outlet_hapus('{"kode":"06B"}'::jsonb)$$,
  'Outlet belum dipakai bisa dihapus'
);

-- Ubah nama outlet 01 terlihat di HRD.
select lives_ok(
  $$select public.outlet_simpan('{"id_lama":"01","kode":"01","nama":"Loceret Uji P146"}'::jsonb)$$,
  'Manager bisa mengubah nama outlet 01'
);
select is(
  (select k->>'outlet' from jsonb_array_elements(public.hrd_daftar_karyawan()->'karyawan') k where k->>'id' = 'P146-EMP-01'),
  'Loceret Uji P146',
  'Perubahan nama outlet langsung tampil di HRD'
);
-- Hapus dan ubah kode outlet terpakai ditolak.
select throws_ok(
  $$select public.outlet_hapus('{"kode":"01"}'::jsonb)$$,
  'P0001',
  'Outlet sudah dipakai sehingga tidak bisa dihapus. Ubah status menjadi Tutup.',
  'Hapus outlet yang punya karyawan ditolak'
);
select throws_ok(
  $$select public.outlet_simpan('{"id_lama":"01","kode":"99","nama":"Loceret Uji P146"}'::jsonb)$$,
  'P0001',
  'Kode terkunci karena outlet sudah dipakai.',
  'Ubah kode outlet terpakai ditolak'
);

-- 00 dan HO tidak masuk Daftar Outlet maupun pilihan outlet.
select ok(
  not exists(select 1 from jsonb_array_elements(public.outlet_daftar()) o where o->>'kode' in ('00', 'HO')),
  'Outlet 00 dan HO tidak masuk Daftar Outlet'
);
select ok(
  not exists(select 1 from jsonb_array_elements(public.outlet_pilihan()->'pilihan') o where o->>'id' in ('00', 'HO')),
  'Outlet 00 dan HO tidak masuk pilihan outlet'
);
select throws_ok(
  $$select public.outlet_simpan('{"id_lama":"00","kode":"00","nama":"CK Ubah"}'::jsonb)$$,
  'P0001',
  'Outlet 00 dan HO tidak dikelola lewat Daftar Outlet.',
  'Outlet 00 tidak bisa diubah lewat Daftar Outlet'
);

-- Hak akses pilihan outlet.
select is(public.outlet_pilihan()->>'mode', 'semua', 'Manager mendapat mode semua');
select pg_temp.login('owner');
select is(public.outlet_pilihan()->>'mode', 'semua', 'Owner mendapat mode semua');
select pg_temp.login('purchasing');
select is(public.outlet_pilihan()->>'mode', 'semua', 'Purchasing mendapat mode semua');
select throws_ok($$select public.outlet_daftar()$$, '42501', 'AKSES_DITOLAK', 'Purchasing ditolak membuka Daftar Outlet');
select throws_ok($$select public.outlet_simpan('{"kode":"07","nama":"Coba"}'::jsonb)$$, '42501', 'AKSES_DITOLAK', 'Purchasing ditolak mengubah outlet');
select throws_ok($$select public.outlet_hapus('{"kode":"01"}'::jsonb)$$, '42501', 'AKSES_DITOLAK', 'Purchasing ditolak menghapus outlet');

select pg_temp.login('finance');
select is(public.outlet_pilihan()->>'mode', 'semua', 'Finance mendapat mode semua');
select throws_ok($$select public.outlet_daftar()$$, '42501', 'AKSES_DITOLAK', 'Finance ditolak membuka Daftar Outlet');

select pg_temp.login('crew02');
select is(public.outlet_pilihan()->>'mode', 'terkunci', 'Crew aktif mendapat mode terkunci');
select is(public.outlet_pilihan()->>'outlet_id', '02', 'Crew outlet 02 terkunci ke 02');
select is(jsonb_array_length(public.outlet_pilihan()->'pilihan'), 1, 'Crew hanya menerima outletnya sendiri');
select throws_ok($$select public.outlet_simpan('{"id_lama":"02","kode":"02","nama":"Ubah Crew"}'::jsonb)$$, '42501', 'AKSES_DITOLAK', 'Crew ditolak mengubah outlet');

select pg_temp.login('hrd');
select throws_ok($$select public.outlet_simpan('{"kode":"08","nama":"Coba HRD"}'::jsonb)$$, '42501', 'AKSES_DITOLAK', 'HRD ditolak mengubah outlet');
select throws_ok($$select public.outlet_pilihan()$$, '42501', 'AKSES_DITOLAK', 'HRD ditolak pilihan outlet');

select pg_temp.login('logistik');
select throws_ok($$select public.outlet_pilihan()$$, '42501', 'AKSES_DITOLAK', 'Logistik ditolak pilihan outlet');

select pg_temp.login('inventory');
select throws_ok($$select public.outlet_pilihan()$$, '42501', 'AKSES_DITOLAK', 'Inventory ditolak pilihan outlet');

select pg_temp.login('crewresign');
select throws_ok($$select public.outlet_pilihan()$$, '42501', 'AKSES_DITOLAK', 'Crew resign ditolak pilihan outlet');

select pg_temp.login('freelance');
select throws_ok($$select public.outlet_pilihan()$$, '42501', 'AKSES_DITOLAK', 'Freelance ditolak pilihan outlet');

reset role;
select ok(
  (select count(*) >= 4 from hrd.outlet_riwayat where outlet_id in ('01', '06', '06B')),
  'Audit mencatat tambah, ubah, dan hapus outlet'
);
select ok(
  exists(select 1 from hrd.outlet_riwayat where outlet_id = '06B' and aksi = 'hapus' and sebelum is not null and sesudah is null),
  'Audit hapus menyimpan nilai sebelum dan tetap ada setelah baris outlet dihapus'
);

select * from finish();
rollback;
