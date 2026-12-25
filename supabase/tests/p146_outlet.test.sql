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
  ('crew01', 'crew'),
  ('crewresign', 'crew')
) as u(nama, peran);

insert into auth.users(id, email, raw_app_meta_data)
select md5('p146-' || nama)::uuid, pg_temp.mail(nama), '{"provider":"google"}'
from unnest(array['owner','manager','purchasing','finance','hrd','logistik','inventory','crew01','crew02','crewresign','freelance']) as nama;

insert into hrd.karyawan(id, akun_id, outlet_id, nama_lengkap, jabatan, tampil_di_web, wajib_absen, tanggal_tercatat, tanggal_keluar) values
  ('P146-CREW-02', md5('p146-crew02')::uuid, '02', 'Crew Uji Outlet Dua', 'Kasir', true, true, (now() at time zone 'Asia/Jakarta')::date - 10, null),
  ('P146-RESIGN', md5('p146-crewresign')::uuid, '02', 'Crew Resign Uji', 'Staff', true, true, (now() at time zone 'Asia/Jakarta')::date - 10, current_date - 2),
  ('P146-EMP-01', md5('p146-crew01')::uuid, '01', 'Karyawan Uji Outlet Satu', 'Staff', true, true, (now() at time zone 'Asia/Jakarta')::date - 10, null);

insert into hrd.p54_slip_resmi(bulan, karyawan_id, versi, terbit_pada, isi)
values (
  date_trunc('month', (now() at time zone 'Asia/Jakarta')::date)::date,
  'P146-EMP-01',
  1,
  now(),
  '{"hasil":{"komponen":{"tf2":100000}}}'::jsonb
);

insert into fin.wallet_akun_diizinkan(id_akun, nama, tersedia, diizinkan)
values ('p146-akun-01', 'Akun Uji 01', true, true)
on conflict (id_akun) do nothing;
insert into hrd.wallet_outlet(outlet_id, akun)
values ('01', 'p146-akun-01')
on conflict (outlet_id) do update set akun = excluded.akun;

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
  (select (o->>'aktif')::boolean from jsonb_array_elements(public.outlet_daftar()) o where o->>'kode' = '06'),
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

-- Kode 'semua' ditolak tanpa membedakan huruf besar/kecil.
select throws_ok(
  $$select public.outlet_simpan('{"kode":"semua","nama":"Outlet Semua Uji"}'::jsonb)$$,
  'P0001',
  'Kode "semua" tidak bisa dipakai.',
  'Kode semua huruf kecil ditolak'
);
select throws_ok(
  $$select public.outlet_simpan('{"kode":"SEMUA","nama":"Outlet Semua Dua"}'::jsonb)$$,
  'P0001',
  'Kode "semua" tidak bisa dipakai.',
  'Kode SEMUA huruf besar ditolak'
);

-- Email tanpa titik di domain ditolak, dan outlet baru tidak boleh langsung ditutup.
select throws_ok(
  $$select public.outlet_simpan('{"kode":"10","nama":"Outlet Email Salah","email":"a@abc"}'::jsonb)$$,
  'P0001',
  'Periksa format email outlet.',
  'Email tanpa titik di domain ditolak'
);
select throws_ok(
  $$select public.outlet_simpan('{"kode":"10","nama":"Outlet Baru Tutup","status":"Tutup"}'::jsonb)$$,
  'P0001',
  'Outlet yang belum lengkap dan belum pernah Buka tidak bisa ditutup.',
  'Membuat outlet baru dengan status Tutup ditolak'
);

-- Outlet baru Belum lengkap bisa dibaca dan disimpan jam kerjanya.
select is(
  public.outlet_simpan('{"kode":"09","nama":"Outlet Uji Jam Kerja"}'::jsonb)->>'status',
  'Belum lengkap',
  'Tambah outlet 09 Belum lengkap untuk uji jam kerja'
);
select ok(
  exists(select 1 from jsonb_array_elements(public.hrd_baca_jam_kerja_jadwal()->'outlet') o where o->>'id' = '09'),
  'Outlet baru Belum lengkap tampil di pembacaan jam kerja'
);
select lives_ok(
  $$select public.hrd_simpan_jam_kerja_jadwal(jsonb_build_object(
    'outlet_id', '09',
    'berlaku_mulai', public.hrd_baca_jam_kerja_jadwal()->>'hari_ini',
    'jam_masuk', '09:00',
    'jam_pulang', '17:00',
    'toleransi_telat_menit', 5,
    'batas_pulang_cepat_menit', 30,
    'mode_lembur', 'per_hari',
    'nominal_lembur', 10000,
    'alasan', 'Jam kerja awal outlet 09',
    'revisi', null
  ))$$,
  'Jam kerja bisa disimpan untuk outlet baru Belum lengkap'
);
select is(
  (select (o->>'jam_terisi')::boolean from jsonb_array_elements(public.outlet_daftar()) o where o->>'kode' = '09'),
  true,
  'Kelengkapan jam kerja outlet 09 langsung terdeteksi'
);

-- Outlet Belum lengkap yang ditutup tidak lagi ikut jam kerja.
reset role;
insert into hrd.karyawan(id, akun_id, outlet_id, nama_lengkap, jabatan, tampil_di_web, wajib_absen, tanggal_tercatat, tanggal_keluar)
values ('P146-EMP-09', null, '09', 'Karyawan Uji Belum Lengkap', 'Staff', true, true, (now() at time zone 'Asia/Jakarta')::date, null);
set local role authenticated;
select pg_temp.login('manager');
select is(
  (select (k->>'outlet_ditutup')::boolean from jsonb_array_elements(public.hrd_daftar_karyawan()->'karyawan') k where k->>'id' = 'P146-EMP-09'),
  false,
  'Karyawan di outlet Belum lengkap (belum ditutup eksplisit) tidak ditandai outlet_ditutup'
);
select is(
  (public.hrd_detail_karyawan('{"id":"P146-EMP-09"}'::jsonb)->>'outlet_ditutup')::boolean,
  false,
  'Detail karyawan di outlet Belum lengkap tidak ditandai outlet_ditutup'
);
reset role;
delete from hrd.karyawan where id = 'P146-EMP-09';
set local role authenticated;
select pg_temp.login('manager');
select throws_ok(
  $$select public.outlet_simpan('{"id_lama":"09","kode":"09","nama":"Outlet Uji Jam Kerja","status":"Tutup"}'::jsonb)$$,
  'P0001',
  'Outlet yang belum lengkap dan belum pernah Buka tidak bisa ditutup.',
  'Menutup outlet Belum lengkap yang belum pernah Buka ditolak'
);
reset role;
update hrd.outlet set ditutup = true where id = '09';
set local role authenticated;
select pg_temp.login('manager');
select ok(
  not exists(select 1 from jsonb_array_elements(public.hrd_baca_jam_kerja_jadwal()->'outlet') o where o->>'id' = '09'),
  'Outlet Belum lengkap yang berstatus ditutup tidak tampil di pembacaan jam kerja'
);
select throws_ok(
  $$select public.hrd_simpan_jam_kerja_jadwal(jsonb_build_object(
    'outlet_id', '09',
    'berlaku_mulai', (public.hrd_baca_jam_kerja_jadwal()->>'hari_ini')::date + 1,
    'jam_masuk', '10:00',
    'jam_pulang', '18:00',
    'toleransi_telat_menit', 5,
    'batas_pulang_cepat_menit', 30,
    'mode_lembur', 'per_hari',
    'nominal_lembur', 10000,
    'alasan', 'Ubah setelah tutup',
    'revisi', null
  ))$$,
  'P0001',
  'Pilih Outlet aktif.',
  'Simpan jam kerja untuk outlet yang ditutup ditolak'
);
select ok(
  not exists(select 1 from jsonb_array_elements(public.hrd_baca_jam_kerja_jadwal()->'outlet') o where o->>'id' = 'HO'),
  'HO tetap tidak tampil di pembacaan jam kerja'
);

-- Jalur riwayat saat kode diganti dan saat kode dipakai ulang.
select lives_ok(
  $$select public.outlet_simpan('{"kode":"08","nama":"Outlet Riwayat Awal"}'::jsonb)$$,
  'Tambah outlet 08 untuk uji riwayat'
);
select is(
  (select o->>'kode' from jsonb_array_elements(public.outlet_daftar()) o where o->>'kode' = '08'),
  '08',
  'Outlet 08 terdaftar'
);
select is(
  public.outlet_simpan('{"id_lama":"08","kode":"08B","nama":"Outlet Riwayat Ganti Kode"}'::jsonb)->>'kode',
  '08B',
  'Ganti kode outlet 08 ke 08B'
);
select is(
  (select jsonb_array_length(o->'riwayat') from jsonb_array_elements(public.outlet_daftar()) o where o->>'kode' = '08B'),
  2,
  'Riwayat tambah dan ubah ikut ke outlet 08B setelah ganti kode'
);
select lives_ok(
  $$select public.outlet_simpan('{"kode":"08","nama":"Outlet Kode Ulang"}'::jsonb)$$,
  'Kode 08 dipakai ulang oleh outlet baru'
);
select is(
  (select jsonb_array_length(o->'riwayat') from jsonb_array_elements(public.outlet_daftar()) o where o->>'kode' = '08'),
  1,
  'Outlet 08 baru tidak mewarisi riwayat outlet sebelumnya'
);
select lives_ok(
  $$select public.outlet_hapus('{"kode":"08"}'::jsonb)$$,
  'Hapus outlet 08 baru'
);
select lives_ok(
  $$select public.outlet_simpan('{"kode":"08","nama":"Outlet Kode Ulang Dua"}'::jsonb)$$,
  'Kode 08 dipakai ulang setelah dihapus'
);
select is(
  (select jsonb_array_length(o->'riwayat') from jsonb_array_elements(public.outlet_daftar()) o where o->>'kode' = '08'),
  1,
  'Outlet 08 baru tidak mewarisi riwayat outlet 08 yang sudah dihapus'
);

-- Jalur Tutup lalu Buka pada outlet lengkap (01).
select is(
  (select (o->>'karyawan_aktif')::integer from jsonb_array_elements(public.outlet_daftar()) o where o->>'kode' = '01'),
  1,
  'Snapshot outlet 01 memuat jumlah karyawan aktif'
);
select is(
  (select (k->>'outlet_ditutup')::boolean from jsonb_array_elements(public.hrd_daftar_karyawan()->'karyawan') k where k->>'id' = 'P146-EMP-01'),
  false,
  'Sebelum ditutup karyawan outlet 01 memiliki outlet_ditutup false'
);
select pg_temp.login('crew01');
select lives_ok($$select public.hrd_absen_hari()$$, 'Crew outlet 01 bisa membaca absen sebelum ditutup');
select pg_temp.login('logistik');
select ok(
  exists(select 1 from jsonb_array_elements(public.hrd_checkpoint_hari()->'lokasi') l where l->>'id' = '01'),
  'Outlet 01 tampil di lokasi CheckPoint sebelum ditutup'
);
select pg_temp.login('manager');
select is(
  public.outlet_simpan('{"id_lama":"01","kode":"01","nama":"Loceret","status":"Tutup"}'::jsonb)->>'status',
  'Tutup',
  'Outlet lengkap 01 bisa ditutup'
);
reset role;
select ok(
  (select tanggal_keluar is null and jenis_resign is null and tampil_di_web
    from hrd.karyawan where id = 'P146-EMP-01'),
  'Menutup outlet tidak mengubah tanggal_keluar, jenis_resign, atau tampil_di_web karyawan'
);
select ok(
  exists(
    select 1 from jsonb_array_elements(
      public.hrd_p54_sumber(
        date_trunc('month', (now() at time zone 'Asia/Jakarta')::date)::date,
        md5('p146-owner')::uuid
      )->'sumber'->'orang'
    ) o where o->>'id' = 'P146-EMP-01'
  ),
  'Rekap sumber gaji tetap memuat karyawan dari outlet yang ditutup'
);
set local role authenticated;
select pg_temp.login('manager');
select is(
  (select (k->>'outlet_ditutup')::boolean from jsonb_array_elements(public.hrd_daftar_karyawan()->'karyawan') k where k->>'id' = 'P146-EMP-01'),
  true,
  'Daftar karyawan menandai outlet_ditutup true saat outlet 01 ditutup'
);
select is(
  (public.hrd_detail_karyawan('{"id":"P146-EMP-01"}'::jsonb)->>'outlet_ditutup')::boolean,
  true,
  'Detail karyawan menandai outlet_ditutup true saat outlet 01 ditutup'
);
select ok(
  not exists(select 1 from jsonb_array_elements(public.hrd_baca_jam_kerja_jadwal()->'outlet') o where o->>'id' = '01'),
  'Outlet 01 yang ditutup tidak tampil di pembacaan jam kerja'
);
select ok(
  exists(
    select 1 from jsonb_array_elements(
      public.hrd_p48_rekap(date_trunc('month', (now() at time zone 'Asia/Jakarta')::date)::date)->'orang'
    ) k where k->>'id' = 'P146-EMP-01'
  ),
  'Rekap absen tetap memuat karyawan dari outlet yang ditutup'
);
select pg_temp.login('logistik');
select ok(
  not exists(select 1 from jsonb_array_elements(public.hrd_checkpoint_hari()->'lokasi') l where l->>'id' = '01'),
  'Outlet 01 yang ditutup tidak tampil di lokasi CheckPoint'
);
select pg_temp.login('crew01');
select throws_ok(
  $$select public.hrd_absen_hari()$$,
  '42501',
  'AKSES_DITOLAK',
  'Crew outlet 01 tidak bisa absen saat outlet ditutup'
);
select is(
  jsonb_array_length(public.hrd_p58_slip_saya()),
  1,
  'Payslip Crew tetap bisa dibaca saat outlet ditutup'
);
select pg_temp.login('owner');
select lives_ok(
  $$select public.hrd_ubah_karyawan('{"id":"P146-EMP-01","outlet_id":"02"}'::jsonb)$$,
  'Karyawan dari outlet tutup tetap bisa dipindahkan ke outlet lain'
);
select is(
  (public.hrd_detail_karyawan('{"id":"P146-EMP-01"}'::jsonb)->>'outlet_ditutup')::boolean,
  false,
  'Setelah dipindahkan ke outlet buka, outlet_ditutup langsung false'
);
select lives_ok(
  $$select public.hrd_ubah_karyawan('{"id":"P146-EMP-01","outlet_id":"01"}'::jsonb)$$,
  'Karyawan dikembalikan ke outlet 01 untuk uji Buka kembali'
);
select is(
  (public.hrd_detail_karyawan('{"id":"P146-EMP-01"}'::jsonb)->>'outlet_ditutup')::boolean,
  true,
  'Saat kembali ke outlet 01 yang masih tutup, outlet_ditutup kembali true'
);
select pg_temp.login('manager');
select is(
  public.outlet_simpan('{"id_lama":"01","kode":"01","nama":"Loceret","status":"Buka"}'::jsonb)->>'status',
  'Buka',
  'Outlet lengkap 01 bisa dibuka kembali'
);
select is(
  (select (k->>'outlet_ditutup')::boolean from jsonb_array_elements(public.hrd_daftar_karyawan()->'karyawan') k where k->>'id' = 'P146-EMP-01'),
  false,
  'Saat outlet 01 dibuka kembali, outlet_ditutup otomatis kembali false'
);
select is(
  (public.hrd_detail_karyawan('{"id":"P146-EMP-01"}'::jsonb)->>'outlet_ditutup')::boolean,
  false,
  'Detail karyawan otomatis kembali aktif saat outlet 01 dibuka'
);
select ok(
  exists(select 1 from jsonb_array_elements(public.hrd_baca_jam_kerja_jadwal()->'outlet') o where o->>'id' = '01'),
  'Outlet 01 yang dibuka kembali tampil di pembacaan jam kerja'
);
select pg_temp.login('logistik');
select ok(
  exists(select 1 from jsonb_array_elements(public.hrd_checkpoint_hari()->'lokasi') l where l->>'id' = '01'),
  'Outlet 01 yang dibuka kembali tampil lagi di lokasi CheckPoint'
);
select pg_temp.login('crew01');
select lives_ok($$select public.hrd_absen_hari()$$, 'Crew outlet 01 bisa absen kembali setelah outlet dibuka');
select pg_temp.login('manager');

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
