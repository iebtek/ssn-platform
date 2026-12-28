begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

create function pg_temp.login(nama text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', md5('p146p-' || nama)::uuid::text, true)::text
$$;
create function pg_temp.mail(nama text) returns text language sql immutable as $$
  select 'uji.p146p.' || nama || chr(64) || 'gmail.com'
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
  ('crew02', 'crew')
) as u(nama, peran);

insert into auth.users(id, email, raw_app_meta_data)
select md5('p146p-' || nama)::uuid, pg_temp.mail(nama), '{"provider":"google"}'
from unnest(array['owner','manager','purchasing','finance','hrd','logistik','inventory','crew02','freelance']) as nama;

insert into hrd.karyawan(id, akun_id, outlet_id, nama_lengkap, jabatan, tampil_di_web, wajib_absen, tanggal_tercatat, tanggal_keluar)
values ('P146P-CREW-02', md5('p146p-crew02')::uuid, '02', 'Crew Uji Produk', 'Kasir', true, true, (now() at time zone 'Asia/Jakarta')::date - 5, null);

-- Pastikan outlet 01 dan 02 layak; pakai outlet 05 sebagai outlet Tutup lengkap (wallet_outlet membatasi 00-05/HO).
insert into fin.wallet_akun_diizinkan(id_akun, nama, tersedia, diizinkan)
values ('p146p-akun-05', 'Akun Uji 05', true, true)
on conflict (id_akun) do nothing;

update hrd.outlet set aktif = false, ditutup = true where id = '05';
insert into hrd.titik_logistik(outlet_id, lintang, bujur, radius_meter)
values ('05', -7.6, 112.0, 100)
on conflict (outlet_id) do update set lintang = excluded.lintang, bujur = excluded.bujur, radius_meter = excluded.radius_meter;
insert into hrd.jam_kerja_outlet(
  outlet_id, berlaku_mulai, jam_masuk, jam_pulang,
  toleransi_telat_menit, batas_pulang_cepat_menit, mode_lembur, nominal_lembur
)
values ('05', date '2026-01-01', '08:00', '22:00', 5, 0, 'per_jam', 6500)
on conflict (outlet_id, berlaku_mulai) do nothing;
insert into hrd.wallet_outlet(outlet_id, akun)
values ('05', 'p146p-akun-05')
on conflict (outlet_id) do update set akun = excluded.akun;

-- 1. Skema, RLS, bucket privat, dan penolakan hak langsung.
select has_table('outlet', 'kategori_produk', 'Tabel kategori_produk tersedia');
select has_table('outlet', 'satuan_produk', 'Tabel satuan_produk tersedia');
select has_table('outlet', 'master_resep', 'Tabel master_resep tersedia');
select has_table('outlet', 'produk_ekstra', 'Tabel produk_ekstra tersedia');
select has_table('outlet', 'produk_utama', 'Tabel produk_utama tersedia');
select has_table('outlet', 'produk_paket', 'Tabel produk_paket tersedia');
select has_table('outlet', 'resep_baris', 'Tabel resep_baris tersedia');
select has_table('outlet', 'produk_riwayat', 'Tabel produk_riwayat tersedia');
select ok(
  exists (select 1 from pg_constraint where conname = 'outlet_resep_baris_bahan_fk')
  and exists (select 1 from pg_constraint where conname = 'outlet_resep_baris_bahan_satuan_fk'),
  'Foreign key resep_baris ke outlet.bahan dan outlet.bahan_satuan aktif'
);
select ok(
  not has_table_privilege('authenticated', 'outlet.produk_utama', 'SELECT')
  and not has_table_privilege('authenticated', 'outlet.resep_baris', 'SELECT')
  and not has_table_privilege('authenticated', 'outlet.produk_riwayat', 'SELECT'),
  'Tabel produk dan resep tidak bisa dibaca langsung oleh authenticated'
);
select ok(
  not has_function_privilege('anon', 'public.outlet_produk_muat()', 'EXECUTE')
  and not has_function_privilege('anon', 'public.outlet_produk_simpan(jsonb)', 'EXECUTE'),
  'Anon tidak bisa memanggil RPC produk'
);
select is(
  (select public from storage.buckets where id = 'outlet-produk'),
  false,
  'Bucket outlet-produk bersifat privat'
);

-- 2. Riwayat hanya-tambah (tolak UPDATE, DELETE, TRUNCATE).
insert into outlet.produk_riwayat(entitas_tipe, entitas_id, pelaku, pelaku_peran, aksi, perubahan)
values ('utama', gen_random_uuid(), 'Uji', 'owner', 'tambah', '[]'::jsonb);
select throws_ok(
  $$update outlet.produk_riwayat set pelaku = 'Ubah'$$,
  'P0001',
  'RIWAYAT_PRODUK_HANYA_TAMBAH',
  'UPDATE langsung ke produk_riwayat ditolak'
);
select throws_ok(
  $$delete from outlet.produk_riwayat$$,
  'P0001',
  'RIWAYAT_PRODUK_HANYA_TAMBAH',
  'DELETE langsung ke produk_riwayat ditolak'
);
select throws_ok(
  $$truncate outlet.produk_riwayat$$,
  'P0001',
  'RIWAYAT_PRODUK_HANYA_TAMBAH',
  'TRUNCATE langsung ke produk_riwayat ditolak'
);

-- 3. Penolakan peran yang tidak berhak (baca dan tulis).
set local role authenticated;
do $$
declare
  v_peran text;
begin
  foreach v_peran in array array['crew02', 'finance', 'hrd', 'logistik', 'inventory', 'freelance'] loop
    perform pg_temp.login(v_peran);
    begin
      perform public.outlet_produk_muat();
      raise exception 'Peran % seharusnya ditolak baca produk', v_peran;
    exception when sqlstate '42501' then
      null;
    end;
    begin
      perform public.outlet_kategori_simpan('{"nama":"Uji Tolak"}'::jsonb);
      raise exception 'Peran % seharusnya ditolak tulis kategori', v_peran;
    exception when sqlstate '42501' then
      null;
    end;
  end loop;
end $$;
select pass('Crew, Finance, HRD, Logistik, Inventory CK, dan Freelance ditolak baca maupun tulis Produk/Resep');

create function pg_temp.memegang_kunci_produk(p_sql text) returns boolean language plpgsql as $$
declare
  terkunci boolean;
begin
  begin
    execute p_sql;
    select exists (
      select from pg_locks
      where pid = pg_backend_pid() and locktype = 'advisory' and granted
        and objsubid = 1 and objid::bigint = (hashtext('outlet.produk')::bigint & 4294967295)
    ) into terkunci;
    raise sqlstate 'P1460';
  exception when sqlstate 'P1460' then
    return terkunci;
  end;
end $$;

select pg_temp.login('manager');
select ok(pg_temp.memegang_kunci_produk($$select public.outlet_simpan_bahan('{
    "sku":"P146P-KUNCI","nama":"Bahan Uji Kunci","satuan":[{"satuan":"g","konversi_ke_dasar":1}]
  }')$$), 'Penulis bahan mengambil kunci yang sama dengan penulis resep');

-- 4. Purchasing hanya lihat saja.
select pg_temp.login('purchasing');
select ok(pg_temp.memegang_kunci_produk($$select public.outlet_produk_muat()$$),
  'Pembacaan yang mengevaluasi jadwal mengambil kunci penulis Produk');
select lives_ok($$select public.outlet_produk_muat()$$, 'Purchasing bisa membaca daftar produk dan resep');
select throws_ok($$select public.outlet_kategori_simpan('{"nama":"Kat P"}'::jsonb)$$, '42501', 'AKSES_DITOLAK', 'Purchasing ditolak tambah kategori');
select throws_ok($$select public.outlet_satuan_simpan('{"nama":"Sat P"}'::jsonb)$$, '42501', 'AKSES_DITOLAK', 'Purchasing ditolak tambah satuan');
select throws_ok($$select public.outlet_produk_simpan('{"tipe":"utama","mode":"simpan","versi":{"nama":"Menu P"}}'::jsonb)$$, '42501', 'AKSES_DITOLAK', 'Purchasing ditolak simpan produk');

-- 5. Manager membuat Kategori, Satuan, Master Resep, Produk Ekstra, Produk Utama, dan Paket.
select pg_temp.login('manager');
select set_config('test.kat_id', (public.outlet_kategori_simpan('{"nama":"Seblak Uji"}'::jsonb)->>'id'), true);
select set_config('test.sat_id', (public.outlet_satuan_simpan('{"nama":"porsi uji"}'::jsonb)->>'id'), true);

select is(
  (select (public.outlet_produk_muat()->>'terhubung_bahan')::boolean),
  true,
  'outlet_produk_muat melaporkan terhubung_bahan = true'
);

-- Fixture bahan baku 1b untuk sambungan resep, US-9 bahan_outlet, HPP stok_saldo, dan cek balik hapus.
select set_config('test.bahan_kuah_json', (public.outlet_simpan_bahan(jsonb_build_object(
  'sku', 'BHN-P146P-01',
  'nama', 'Bumbu Kuah Uji',
  'status', 'aktif',
  'satuan', jsonb_build_array(
    jsonb_build_object('satuan', 'g', 'konversi_ke_dasar', 1),
    jsonb_build_object('satuan', 'kg', 'konversi_ke_dasar', 1000)
  ),
  'outlet', jsonb_build_array(
    jsonb_build_object('outlet_id', '01', 'berlaku', true, 'harga_modal_awal', 100),
    jsonb_build_object('outlet_id', '02', 'berlaku', true, 'harga_modal_awal', 150),
    jsonb_build_object('outlet_id', '03', 'berlaku', true, 'harga_modal_awal', null),
    jsonb_build_object('outlet_id', '04', 'berlaku', true, 'harga_modal_awal', 120)
  )
)))::text, true);
select set_config('test.bahan_kuah_id', (current_setting('test.bahan_kuah_json')::jsonb->>'id'), true);
select set_config('test.bahan_kuah_sat_g', (current_setting('test.bahan_kuah_json')::jsonb#>>'{satuan,0,id}'), true);
select set_config('test.bahan_kuah_sat_kg', (current_setting('test.bahan_kuah_json')::jsonb#>>'{satuan,1,id}'), true);

select set_config('test.bahan_02_json', (public.outlet_simpan_bahan(jsonb_build_object(
  'sku', 'BHN-P146P-02',
  'nama', 'Kerupuk Khusus 02',
  'status', 'aktif',
  'satuan', jsonb_build_array(
    jsonb_build_object('satuan', 'g', 'konversi_ke_dasar', 1)
  ),
  'outlet', jsonb_build_array(
    jsonb_build_object('outlet_id', '02', 'berlaku', true, 'harga_modal_awal', 50),
    jsonb_build_object('outlet_id', '04', 'berlaku', false)
  )
)))::text, true);
select set_config('test.bahan_02_id', (current_setting('test.bahan_02_json')::jsonb->>'id'), true);
select set_config('test.bahan_02_sat_g', (current_setting('test.bahan_02_json')::jsonb#>>'{satuan,0,id}'), true);

select is(
  (select (b->'harga_modal'->>'02')::numeric
   from jsonb_array_elements(public.outlet_produk_muat()->'bahan') b
   where b->>'id' = current_setting('test.bahan_kuah_id')),
  150::numeric,
  'outlet_produk_muat membaca harga_modal per outlet dari outlet.stok_saldo'
);
select is(
  (select jsonb_typeof(b->'harga_modal'->'03')
   from jsonb_array_elements(public.outlet_produk_muat()->'bahan') b
   where b->>'id' = current_setting('test.bahan_kuah_id')),
  'null',
  'Harga modal kosong pada stok_saldo tetap null (tidak menjadi 0)'
);

select throws_ok(
  $$select public.outlet_kategori_simpan('{"nama":"seblak uji"}'::jsonb)$$,
  'P0001',
  'Nama kategori ini sudah dipakai.',
  'Kategori duplikat case-insensitive ditolak'
);

-- Outlet 05 Tutup tidak masuk daftar layak dan ditolak saat dipilih.
select ok(
  not exists (
    select 1 from jsonb_array_elements(public.outlet_produk_muat()->'outlets') o
    where o->>'id' = '05'
  ),
  'Outlet berstatus Tutup tidak tampil di pilihan outlet Produk'
);

-- Master Resep tanpa bahan ditolak saat diterapkan.
select throws_ok(
  format($$select public.outlet_produk_simpan(%L::jsonb)$$, jsonb_build_object(
    'tipe', 'master_resep',
    'mode', 'sekarang',
    'versi', jsonb_build_object(
      'nama', 'Kuah Kosong',
      'hasil_jumlah', 1,
      'satuan_id', current_setting('test.sat_id'),
      'resep', '{"master":[],"bahan":[]}'::jsonb
    )
  )),
  'P0001',
  'Tambahkan minimal satu bahan sebelum menerapkan resep.',
  'Master Resep tanpa bahan ditolak diterapkan saat terhubung 1b'
);

-- Master Resep otomatis RS-001 dan menolak referensi ke Master Resep lain.
select set_config('test.mr_id', (
  public.outlet_produk_simpan(jsonb_build_object(
    'tipe', 'master_resep',
    'mode', 'sekarang',
    'versi', jsonb_build_object(
      'nama', 'Kuah Uji',
      'hasil_jumlah', 1,
      'satuan_id', current_setting('test.sat_id'),
      'resep', jsonb_build_object(
        'master', '[]'::jsonb,
        'bahan', jsonb_build_array(jsonb_build_object(
          'bahan_id', current_setting('test.bahan_kuah_id'),
          'bahan_satuan_id', current_setting('test.bahan_kuah_sat_kg'),
          'jumlah', 0.05
        ))
      )
    )
  ))->>'id'
), true);

select throws_ok(
  format($$select public.outlet_produk_simpan(%L::jsonb)$$, jsonb_build_object(
    'tipe', 'master_resep',
    'mode', 'simpan',
    'versi', jsonb_build_object(
      'nama', 'Resep Satuan Salah',
      'hasil_jumlah', 1,
      'satuan_id', current_setting('test.sat_id'),
      'resep', jsonb_build_object(
        'master', '[]'::jsonb,
        'bahan', jsonb_build_array(jsonb_build_object(
          'bahan_id', current_setting('test.bahan_kuah_id'),
          'bahan_satuan_id', current_setting('test.bahan_02_sat_g'),
          'jumlah', 1
        ))
      )
    )
  )),
  'P0001',
  'Satuan bahan tidak cocok dengan Bumbu Kuah Uji.',
  'Satuan bahan yang bukan milik bahan tersebut ditolak'
);

select throws_ok(
  format($$select public.outlet_produk_simpan(%L::jsonb)$$, jsonb_build_object(
    'tipe', 'utama',
    'mode', 'sekarang',
    'versi', jsonb_build_object(
      'nama', 'Seblak Tanpa Resep',
      'kategori_id', current_setting('test.kat_id'),
      'satuan_id', current_setting('test.sat_id'),
      'harga', jsonb_build_object('kasir', 12000),
      'jual_semua', true,
      'resep', '{"master":[],"bahan":[]}'::jsonb
    )
  )),
  'P0001',
  'Tambahkan bahan atau master resep sebelum menampilkan produk di menu.',
  'Produk Utama tanpa resep dasar ditolak tampil saat terhubung 1b'
);

select throws_ok(
  format($$select public.outlet_produk_simpan(%L::jsonb)$$, jsonb_build_object(
    'tipe', 'master_resep',
    'mode', 'simpan',
    'versi', jsonb_build_object(
      'nama', 'Resep Bersarang',
      'hasil_jumlah', 1,
      'satuan_id', current_setting('test.sat_id'),
      'resep', jsonb_build_object('master', jsonb_build_array(jsonb_build_object('id', current_setting('test.mr_id'), 'jumlah', 1)), 'bahan', '[]'::jsonb)
    )
  )),
  'P0001',
  'Master Resep tidak boleh berisi Master Resep lain.',
  'Master Resep menolak referensi ke Master Resep lain'
);

-- Produk Utama dengan harga GrabFood null (ikut Kasir) dan GoFood 0 (gratis).
select set_config('test.pu_semua_id', (
  public.outlet_produk_simpan(jsonb_build_object(
    'tipe', 'utama',
    'mode', 'sekarang',
    'versi', jsonb_build_object(
      'nama', 'Seblak Ori Uji',
      'kategori_id', current_setting('test.kat_id'),
      'satuan_id', current_setting('test.sat_id'),
      'harga', jsonb_build_object('kasir', 12000, 'grabfood', null, 'gofood', 0, 'shopeefood', null, 'qpon', null, 'tiktok', null),
      'harga_saluran_aktif', true,
      'jual_semua', true,
      'outlet_ids', '[]'::jsonb,
      'ekstra_ids', '[]'::jsonb,
      'resep', jsonb_build_object('master', jsonb_build_array(jsonb_build_object('id', current_setting('test.mr_id'), 'jumlah', 1)), 'bahan', '[]'::jsonb)
    )
  ))->>'id'
), true);

select is(
  (select jsonb_typeof(p->'berlaku'->'harga'->'grabfood')
   from jsonb_array_elements(public.outlet_produk_muat()->'utama') p
   where p->>'id' = current_setting('test.pu_semua_id')),
  'null',
  'Harga saluran kosong tersimpan sebagai null (ikut Kasir)'
);
select is(
  (select (p->'berlaku'->'harga'->>'gofood')::numeric
   from jsonb_array_elements(public.outlet_produk_muat()->'utama') p
   where p->>'id' = current_setting('test.pu_semua_id')),
  0::numeric,
  'Harga saluran 0 tersimpan eksplisit sebagai 0 (gratis)'
);
select is(
  (select (p->'berlaku'->>'jual_semua')::boolean
   from jsonb_array_elements(public.outlet_produk_muat()->'utama') p
   where p->>'id' = current_setting('test.pu_semua_id')),
  true,
  'Produk baru tersimpan dengan penanda jual_semua = true'
);
select is(
  (select (p->'berlaku'->>'harga_saluran_aktif')::boolean
   from jsonb_array_elements(public.outlet_produk_muat()->'utama') p
   where p->>'id' = current_setting('test.pu_semua_id')),
  true,
  'Produk Utama menyimpan dan memuat flag harga saluran'
);

-- Outlet Tutup atau terhapus dibuang, dengan minimal satu outlet tersisa.
select throws_ok(
  format($$select public.outlet_produk_simpan(%L::jsonb)$$, jsonb_build_object(
    'tipe', 'utama',
    'mode', 'simpan',
    'versi', jsonb_build_object(
      'nama', 'Menu Outlet Tutup',
      'jual_semua', false,
      'outlet_ids', jsonb_build_array('05')
    )
  )),
  'P0001',
  'Pilih minimal satu outlet.',
  'Server menolak ketika semua outlet terpilih sudah Tutup'
);
select set_config('test.pu_outlet_lama', (public.outlet_produk_simpan(
  '{"tipe":"utama","mode":"simpan","versi":{"nama":"Menu Outlet Lama","jual_semua":false,"outlet_ids":["01","05","hilang"]}}'
)->>'id'), true);
select is(
  (select p#>'{berlaku,outlet_ids}' from jsonb_array_elements(public.outlet_produk_muat()->'utama') p
   where p->>'id' = current_setting('test.pu_outlet_lama')),
  '["01"]'::jsonb,
  'Simpan membuang ID Tutup dan terhapus, lalu menyimpan ID yang masih layak'
);

-- Kategori, Satuan, dan Master Resep yang sedang dipakai tidak bisa dihapus.
select throws_ok(
  format($$select public.outlet_kategori_hapus(%L::jsonb)$$, jsonb_build_object('id', current_setting('test.kat_id'))),
  'P0001',
  'Kategori masih dipakai. Pindahkan dulu produknya ke kategori lain.',
  'Kategori yang masih dipakai ditolak dihapus'
);
select throws_ok(
  format($$select public.outlet_satuan_hapus(%L::jsonb)$$, jsonb_build_object('id', current_setting('test.sat_id'))),
  'P0001',
  'Satuan masih dipakai. Ganti dulu satuannya.',
  'Satuan yang masih dipakai ditolak dihapus'
);
select throws_ok(
  format($$select public.outlet_produk_hapus(%L::jsonb)$$, jsonb_build_object('tipe', 'master_resep', 'id', current_setting('test.mr_id'))),
  'P0001',
  'Master Resep masih dipakai di: Seblak Ori Uji.',
  'Master Resep yang masih dipakai produk ditolak dihapus'
);

-- 6. Produk Ekstra wajib + Salin kelompok + US-9.
select set_config('test.ek_wajib_id', (
  public.outlet_produk_simpan(jsonb_build_object(
    'tipe', 'ekstra',
    'mode', 'sekarang',
    'versi', jsonb_build_object(
      'nama', 'Level Uji',
      'wajib', true,
      'beberapa', false,
      'jual_semua', false,
      'outlet_ids', jsonb_build_array('02'),
      'pilihan', jsonb_build_array(jsonb_build_object(
        'nama', 'Level 1',
        'tipe', 'baru',
        'harga_saluran_aktif', true,
        'harga', jsonb_build_object('kasir', 0, 'grabfood', null, 'gofood', null, 'shopeefood', null, 'qpon', null, 'tiktok', 1000)
      ))
    )
  ))->>'id'
), true);

select throws_ok(
  format($$select public.outlet_produk_simpan(%L::jsonb)$$, jsonb_build_object(
    'tipe', 'utama',
    'mode', 'sekarang',
    'id', current_setting('test.pu_semua_id'),
    'versi', jsonb_build_object(
      'nama', 'Seblak Ori Uji',
      'kategori_id', current_setting('test.kat_id'),
      'satuan_id', current_setting('test.sat_id'),
      'harga', jsonb_build_object('kasir', 12000),
      'jual_semua', true,
      'outlet_ids', '[]'::jsonb,
      'ekstra_ids', jsonb_build_array(current_setting('test.ek_wajib_id')),
      'resep', jsonb_build_object('master', jsonb_build_array(jsonb_build_object('id', current_setting('test.mr_id'), 'jumlah', 1)), 'bahan', '[]'::jsonb)
    )
  )),
  'P0001',
  'Ekstra wajib Level Uji tidak dijual di diatur Semua Outlet (termasuk outlet baru).',
  'Memasang ekstra wajib yang tidak dijual di semua outlet produk ditolak'
);

select set_config('test.pu_ek_id', (
  public.outlet_produk_simpan(jsonb_build_object(
    'tipe', 'utama',
    'mode', 'sekarang',
    'versi', jsonb_build_object(
      'nama', 'Menu Ekstra 02',
      'kategori_id', current_setting('test.kat_id'),
      'satuan_id', current_setting('test.sat_id'),
      'harga', jsonb_build_object('kasir', 14000),
      'jual_semua', false,
      'outlet_ids', jsonb_build_array('02'),
      'ekstra_ids', jsonb_build_array(current_setting('test.ek_wajib_id')),
      'resep', jsonb_build_object('master', jsonb_build_array(jsonb_build_object('id', current_setting('test.mr_id'), 'jumlah', 1)), 'bahan', '[]'::jsonb)
    )
  ))->>'id'
), true);

select throws_ok(
  format($$select public.outlet_produk_simpan(%L::jsonb)$$, jsonb_build_object(
    'tipe', 'ekstra',
    'mode', 'sekarang',
    'id', current_setting('test.ek_wajib_id'),
    'versi', jsonb_build_object(
      'nama', 'Level Uji',
      'wajib', true,
      'beberapa', false,
      'jual_semua', false,
      'outlet_ids', jsonb_build_array('01'),
      'pilihan', jsonb_build_array(jsonb_build_object(
        'nama', 'Level 1',
        'tipe', 'baru',
        'harga', jsonb_build_object('kasir', 0)
      ))
    )
  )),
  'P0001',
  'Ekstra wajib masih dipasang di produk: Menu Ekstra 02 (02). Bereskan dulu di Produk Utama.',
  'Melepas outlet dari ekstra wajib yang masih dipasang pada produk ditolak'
);

-- Salin kelompok Ekstra -> nonaktif dan belum terpasang di menu mana pun.
select set_config('test.ek_salin_id', (
  public.outlet_produk_ekstra_salin(jsonb_build_object('id', current_setting('test.ek_wajib_id')))->>'id'
), true);
select is(
  (select (e->'berlaku'->'pilihan'->0->>'harga_saluran_aktif')::boolean from jsonb_array_elements(public.outlet_produk_muat()->'ekstra') e where e->>'id' = current_setting('test.ek_wajib_id')),
  true,
  'Produk Ekstra menyimpan dan memuat flag harga saluran'
);
select is(
  (select e->>'status' from jsonb_array_elements(public.outlet_produk_muat()->'ekstra') e where e->>'id' = current_setting('test.ek_salin_id')),
  'nonaktif',
  'Salin kelompok Ekstra menghasilkan salinan nonaktif (belum tampil)'
);
select is(
  (select e->'berlaku'->>'nama' from jsonb_array_elements(public.outlet_produk_muat()->'ekstra') e where e->>'id' = current_setting('test.ek_salin_id')),
  'Level Uji (salinan)',
  'Nama salinan kelompok Ekstra diberi penanda (salinan)'
);
select is(
  (select (e->'berlaku'->'pilihan'->0->>'harga_saluran_aktif')::boolean from jsonb_array_elements(public.outlet_produk_muat()->'ekstra') e where e->>'id' = current_setting('test.ek_salin_id')),
  true,
  'Salin kelompok Ekstra mempertahankan flag harga saluran'
);

-- 7. Produk Paket hanya boleh di outlet yang menjual seluruh isinya; melepas outlet isi paket ditolak.
select set_config('test.pu_02_id', (
  public.outlet_produk_simpan(jsonb_build_object(
    'tipe', 'utama',
    'mode', 'simpan',
    'versi', jsonb_build_object(
      'nama', 'Menu Khusus 02',
      'kategori_id', current_setting('test.kat_id'),
      'satuan_id', current_setting('test.sat_id'),
      'harga', jsonb_build_object('kasir', 15000),
      'harga_saluran_aktif', true,
      'jual_semua', false,
      'outlet_ids', jsonb_build_array('02'),
      'ekstra_ids', '[]'::jsonb,
      'resep', jsonb_build_object('master', jsonb_build_array(jsonb_build_object('id', current_setting('test.mr_id'), 'jumlah', 1)), 'bahan', '[]'::jsonb)
    )
  ))->>'id'
), true);

select throws_ok(
  format($$select public.outlet_produk_simpan(%L::jsonb)$$, jsonb_build_object(
    'tipe', 'paket',
    'mode', 'sekarang',
    'versi', jsonb_build_object(
      'nama', 'Paket Gagal',
      'kategori_id', current_setting('test.kat_id'),
      'harga', jsonb_build_object('kasir', 25000),
      'jual_semua', false,
      'outlet_ids', jsonb_build_array('01', '02'),
      'isi', jsonb_build_array(jsonb_build_object('produk_utama_id', current_setting('test.pu_02_id'), 'jumlah', 1))
    )
  )),
  'P0001',
  'Paket hanya bisa dijual di outlet yang menjual seluruh isinya: Menu Khusus 02 tidak dijual di 01.',
  'Paket ditolak di outlet yang tidak menjual seluruh isinya'
);

select set_config('test.pk_02_id', (
  public.outlet_produk_simpan(jsonb_build_object(
    'tipe', 'paket',
    'mode', 'sekarang',
    'versi', jsonb_build_object(
      'nama', 'Paket 02',
      'kategori_id', current_setting('test.kat_id'),
      'harga', jsonb_build_object('kasir', 25000, 'gofood', 26000),
      'harga_saluran_aktif', true,
      'jual_semua', false,
      'outlet_ids', jsonb_build_array('02'),
      'isi', jsonb_build_array(jsonb_build_object('produk_utama_id', current_setting('test.pu_02_id'), 'jumlah', 1))
    )
  ))->>'id'
), true);
select is(
  (select (p->'berlaku'->>'harga_saluran_aktif')::boolean from jsonb_array_elements(public.outlet_produk_muat()->'paket') p where p->>'id' = current_setting('test.pk_02_id')),
  true,
  'Produk Paket menyimpan dan memuat flag harga saluran'
);

-- Simulasi baris lama dengan harga tambahan lalu jalankan aturan backfill yang dipakai migrasi.
set local role postgres;
update outlet.produk_utama_versi set harga_saluran_aktif = false
where produk_id = current_setting('test.pu_semua_id')::uuid;
update outlet.produk_paket_versi set harga_saluran_aktif = false
where paket_id = current_setting('test.pk_02_id')::uuid;
update outlet.produk_ekstra_pilihan set harga_saluran_aktif = false
where harga_grabfood is not null or harga_gofood is not null or harga_shopeefood is not null
   or harga_qpon is not null or harga_tiktok is not null;
update outlet.produk_utama_versi set harga_saluran_aktif = true
where harga_grabfood is not null or harga_gofood is not null or harga_shopeefood is not null
   or harga_qpon is not null or harga_tiktok is not null;
update outlet.produk_paket_versi set harga_saluran_aktif = true
where harga_grabfood is not null or harga_gofood is not null or harga_shopeefood is not null
   or harga_qpon is not null or harga_tiktok is not null;
update outlet.produk_ekstra_pilihan set harga_saluran_aktif = true
where harga_grabfood is not null or harga_gofood is not null or harga_shopeefood is not null
   or harga_qpon is not null or harga_tiktok is not null;
select is((select harga_saluran_aktif from outlet.produk_utama_versi where produk_id = current_setting('test.pu_semua_id')::uuid limit 1), true, 'Backfill Produk Utama mengaktifkan harga lama');
select is((select harga_saluran_aktif from outlet.produk_paket_versi where paket_id = current_setting('test.pk_02_id')::uuid limit 1), true, 'Backfill Produk Paket mengaktifkan harga lama');
select is((select harga_saluran_aktif from outlet.produk_ekstra_pilihan where harga_tiktok is not null limit 1), true, 'Backfill pilihan Ekstra mengaktifkan harga lama');
set local role authenticated;
select pg_temp.login('owner');

select set_config('test.pu_02_versi', (p->'berlaku')::text, true)
from jsonb_array_elements(public.outlet_produk_muat()->'utama') p
where p->>'id' = current_setting('test.pu_02_id');
select throws_ok(
  format($$select public.outlet_produk_simpan(%L::jsonb)$$, jsonb_build_object(
    'tipe', 'utama', 'mode', mode, 'id', current_setting('test.pu_02_id'),
    'versi', current_setting('test.pu_02_versi')::jsonb || '{"outlet_ids":["01"]}'::jsonb
  )),
  'P0001', 'Outlet masih dipakai paket: Paket 02 (02). Bereskan dulu di Produk Paket.',
  mode || ' tidak bisa melepas outlet produk tersembunyi yang masih dijual paket'
)
from unnest(array['simpan', 'mati']) mode;
select lives_ok(
  format($$select public.outlet_produk_simpan(%L::jsonb)$$, jsonb_build_object(
    'tipe', 'utama', 'mode', 'mati', 'id', current_setting('test.pu_02_id'),
    'versi', current_setting('test.pu_02_versi')::jsonb
  )),
  'Produk tersembunyi masih bisa disimpan jika outlet paket tetap tercakup'
);

select throws_ok(
  format($$select public.outlet_produk_simpan(%L::jsonb)$$, jsonb_build_object(
    'tipe', 'utama',
    'mode', 'sekarang',
    'id', current_setting('test.pu_02_id'),
    'versi', jsonb_build_object(
      'nama', 'Menu Khusus 02',
      'kategori_id', current_setting('test.kat_id'),
      'satuan_id', current_setting('test.sat_id'),
      'harga', jsonb_build_object('kasir', 15000),
      'jual_semua', false,
      'outlet_ids', jsonb_build_array('01'),
      'ekstra_ids', '[]'::jsonb,
      'resep', jsonb_build_object('master', jsonb_build_array(jsonb_build_object('id', current_setting('test.mr_id'), 'jumlah', 1)), 'bahan', '[]'::jsonb)
    )
  )),
  'P0001',
  'Outlet masih dipakai paket: Paket 02 (02). Bereskan dulu di Produk Paket.',
  'Melepas outlet dari produk yang masih menjadi isi paket ditolak'
);

-- 8. Jadwal WIB: tolak waktu lampau, simpan versi terpisah, edit tetap menjaga jadwal, mati batalkan jadwal.
select throws_ok(
  format($$select public.outlet_produk_simpan(%L::jsonb)$$, jsonb_build_object(
    'tipe', 'utama',
    'mode', 'jadwal',
    'waktu', '2020-01-01T08:00',
    'id', current_setting('test.pu_semua_id'),
    'versi', jsonb_build_object(
      'nama', 'Seblak Ori Uji',
      'kategori_id', current_setting('test.kat_id'),
      'satuan_id', current_setting('test.sat_id'),
      'harga', jsonb_build_object('kasir', 13000),
      'jual_semua', true,
      'resep', jsonb_build_object('master', jsonb_build_array(jsonb_build_object('id', current_setting('test.mr_id'), 'jumlah', 1)), 'bahan', '[]'::jsonb)
    )
  )),
  'P0001',
  'Waktu itu sudah lewat. Pilih tanggal dan jam WIB yang belum lewat.',
  'Menjadwalkan waktu WIB yang sudah lewat ditolak'
);

select set_config('test.waktu_depan', to_char((now() at time zone 'Asia/Jakarta') + interval '2 days', 'YYYY-MM-DD"T"10:00'), true);
select lives_ok(
  format($$select public.outlet_produk_simpan(%L::jsonb)$$, jsonb_build_object(
    'tipe', 'utama',
    'mode', 'jadwal',
    'waktu', current_setting('test.waktu_depan'),
    'id', current_setting('test.pu_semua_id'),
    'versi', jsonb_build_object(
      'nama', 'Seblak Ori Uji',
      'kategori_id', current_setting('test.kat_id'),
      'satuan_id', current_setting('test.sat_id'),
      'harga', jsonb_build_object('kasir', 13000),
      'jual_semua', true,
      'resep', jsonb_build_object('master', jsonb_build_array(jsonb_build_object('id', current_setting('test.mr_id'), 'jumlah', 1)), 'bahan', '[]'::jsonb)
    )
  )),
  'Menjadwalkan perubahan produk yang sedang tampil berhasil'
);
select is(
  (select (p->'berlaku'->'harga'->>'kasir')::numeric from jsonb_array_elements(public.outlet_produk_muat()->'utama') p where p->>'id' = current_setting('test.pu_semua_id')),
  12000::numeric,
  'Versi berlaku tetap 12000 selama jadwal belum tiba'
);
select lives_ok(
  format($$select public.outlet_produk_simpan(%L::jsonb)$$, jsonb_build_object(
    'tipe', 'utama',
    'mode', 'tetap',
    'id', current_setting('test.pu_semua_id'),
    'versi', jsonb_build_object(
      'nama', 'Seblak Ori Uji',
      'kategori_id', current_setting('test.kat_id'),
      'satuan_id', current_setting('test.sat_id'),
      'harga', jsonb_build_object('kasir', 14000),
      'jual_semua', true,
      'resep', jsonb_build_object('master', jsonb_build_array(jsonb_build_object('id', current_setting('test.mr_id'), 'jumlah', 1)), 'bahan', '[]'::jsonb)
    )
  )),
  'Menyunting isi versi terjadwal tetap menjaga jadwal'
);
select is(
  (select p->'jadwal'->>'waktu' from jsonb_array_elements(public.outlet_produk_muat()->'utama') p where p->>'id' = current_setting('test.pu_semua_id')),
  current_setting('test.waktu_depan'),
  'Waktu jadwal tidak berubah saat isi terjadwal disunting'
);
select is(
  (select (p->'jadwal'->'versi'->'harga'->>'kasir')::numeric from jsonb_array_elements(public.outlet_produk_muat()->'utama') p where p->>'id' = current_setting('test.pu_semua_id')),
  14000::numeric,
  'Isi versi terjadwal terbarui menjadi 14000'
);

-- Simulasi waktu jadwal tiba: versi berlaku otomatis berganti ke 14000 saat data dibaca.
reset role;
update outlet.produk_utama_versi
set jual_semua = false, outlet_ids = array['01', '05', 'hilang']
where id = (select jadwal_versi_id from outlet.produk_utama where id = current_setting('test.pu_semua_id')::uuid);
update outlet.produk_utama
set jadwal_waktu = (now() at time zone 'Asia/Jakarta')::timestamp - interval '1 minute'
where id = current_setting('test.pu_semua_id')::uuid;
set local role authenticated;
select pg_temp.login('purchasing');
select is(
  (select (p->'berlaku'->'harga'->>'kasir')::numeric from jsonb_array_elements(public.outlet_produk_muat()->'utama') p where p->>'id' = current_setting('test.pu_semua_id')),
  14000::numeric,
  'Jadwal jatuh tempo otomatis mempromosikan versi terjadwal menjadi versi berlaku'
);
select is(
  (select p#>'{berlaku,outlet_ids}' from jsonb_array_elements(public.outlet_produk_muat()->'utama') p
   where p->>'id' = current_setting('test.pu_semua_id')),
  '["01"]'::jsonb,
  'Jadwal menyimpan outlet yang masih layak saat dijalankan'
);

-- Matikan Tampil di kasir membatalkan jadwal aktif tanpa menghapus isi.
select pg_temp.login('manager');
select lives_ok(
  format($$select public.outlet_produk_simpan(%L::jsonb)$$, jsonb_build_object(
    'tipe', 'utama',
    'mode', 'jadwal',
    'waktu', current_setting('test.waktu_depan'),
    'id', current_setting('test.pu_semua_id'),
    'versi', jsonb_build_object(
      'nama', 'Seblak Ori Uji',
      'kategori_id', current_setting('test.kat_id'),
      'satuan_id', current_setting('test.sat_id'),
      'harga', jsonb_build_object('kasir', 14500),
      'jual_semua', true,
      'resep', jsonb_build_object('master', jsonb_build_array(jsonb_build_object('id', current_setting('test.mr_id'), 'jumlah', 1)), 'bahan', '[]'::jsonb)
    )
  )),
  'Jadwal baru dibuat sebelum mematikan sakelar Tampil di kasir'
);
select lives_ok(
  format($$select public.outlet_produk_simpan(%L::jsonb)$$, jsonb_build_object(
    'tipe', 'utama',
    'mode', 'mati',
    'id', current_setting('test.pu_semua_id'),
    'versi', jsonb_build_object(
      'nama', 'Seblak Ori Uji',
      'kategori_id', current_setting('test.kat_id'),
      'satuan_id', current_setting('test.sat_id'),
      'harga', jsonb_build_object('kasir', 14500),
      'jual_semua', true
    )
  )),
  'Mematikan Tampil di kasir berhasil dan membatalkan jadwal'
);
select is(
  (select (p->>'tampil')::boolean from jsonb_array_elements(public.outlet_produk_muat()->'utama') p where p->>'id' = current_setting('test.pu_semua_id')),
  false,
  'Produk tidak tampil di kasir setelah sakelar dimatikan'
);
select is(
  (select p->'jadwal' from jsonb_array_elements(public.outlet_produk_muat()->'utama') p where p->>'id' = current_setting('test.pu_semua_id')),
  'null'::jsonb,
  'Jadwal aktif dibatalkan saat Tampil di kasir dimatikan'
);

-- Ubah dan batalkan jadwal secara eksplisit + simulasi jadwal gagal US-9.
select set_config('test.waktu_ubah', to_char((now() at time zone 'Asia/Jakarta') + interval '3 days', 'YYYY-MM-DD"T"11:00'), true);
select lives_ok(
  format($$select public.outlet_produk_simpan(%L::jsonb)$$, jsonb_build_object(
    'tipe', 'utama',
    'mode', 'jadwal',
    'waktu', current_setting('test.waktu_depan'),
    'id', current_setting('test.pu_semua_id'),
    'versi', jsonb_build_object(
      'nama', 'Seblak Ori Uji',
      'kategori_id', current_setting('test.kat_id'),
      'satuan_id', current_setting('test.sat_id'),
      'harga', jsonb_build_object('kasir', 15000),
      'jual_semua', true,
      'resep', jsonb_build_object('master', jsonb_build_array(jsonb_build_object('id', current_setting('test.mr_id'), 'jumlah', 1)), 'bahan', '[]'::jsonb)
    )
  )),
  'Jadwal ulang dibuat untuk uji ubah dan batal jadwal'
);
select lives_ok(
  format($$select public.outlet_produk_jadwal_ubah(%L::jsonb)$$, jsonb_build_object(
    'tipe', 'utama',
    'id', current_setting('test.pu_semua_id'),
    'waktu', current_setting('test.waktu_ubah')
  )),
  'Ubah waktu jadwal berhasil'
);
select is(
  (select p->'jadwal'->>'waktu' from jsonb_array_elements(public.outlet_produk_muat()->'utama') p where p->>'id' = current_setting('test.pu_semua_id')),
  current_setting('test.waktu_ubah'),
  'Waktu jadwal diperbarui setelah ubah jadwal'
);
select lives_ok(
  format($$select public.outlet_produk_jadwal_batal(%L::jsonb)$$, jsonb_build_object(
    'tipe', 'utama',
    'id', current_setting('test.pu_semua_id')
  )),
  'Batalkan jadwal berhasil'
);
select is(
  (select p->'jadwal' from jsonb_array_elements(public.outlet_produk_muat()->'utama') p where p->>'id' = current_setting('test.pu_semua_id')),
  'null'::jsonb,
  'Jadwal menjadi null setelah dibatalkan'
);

-- Simulasi jadwal gagal saat waktu tiba: produk dijadwalkan memakai outlet yang kemudian ditutup.
reset role;
update outlet.produk_utama set tampil = true
where id = current_setting('test.pu_semua_id')::uuid;
set local role authenticated;
select pg_temp.login('manager');
select lives_ok(
  format($$select public.outlet_produk_simpan(%L::jsonb)$$, jsonb_build_object(
    'tipe', 'utama', 'mode', 'simpan', 'id', current_setting('test.pu_semua_id'),
    'versi', jsonb_build_object(
      'nama', 'Draf lama sebelum jadwal gagal',
      'kategori_id', current_setting('test.kat_id'),
      'satuan_id', current_setting('test.sat_id'),
      'harga', jsonb_build_object('kasir', 15500),
      'jual_semua', true,
      'resep', jsonb_build_object('master', jsonb_build_array(jsonb_build_object('id', current_setting('test.mr_id'), 'jumlah', 1)), 'bahan', '[]'::jsonb)
    )
  )),
  'Draf lama dibuat sebelum jadwal baru'
);
select lives_ok(
  format($$select public.outlet_produk_simpan(%L::jsonb)$$, jsonb_build_object(
    'tipe', 'utama',
    'mode', 'jadwal',
    'waktu', current_setting('test.waktu_depan'),
    'id', current_setting('test.pu_semua_id'),
    'versi', jsonb_build_object(
      'nama', 'Seblak Ori Uji',
      'kategori_id', current_setting('test.kat_id'),
      'satuan_id', current_setting('test.sat_id'),
      'harga', jsonb_build_object('kasir', 16000),
      'jual_semua', false,
      'outlet_ids', jsonb_build_array('01'),
      'resep', jsonb_build_object('master', jsonb_build_array(jsonb_build_object('id', current_setting('test.mr_id'), 'jumlah', 1)), 'bahan', '[]'::jsonb)
    )
  )),
  'Jadwal valid dibuat untuk outlet 01'
);
reset role;
update outlet.produk_utama_versi
set outlet_ids = array['05']
where id = (select jadwal_versi_id from outlet.produk_utama where id = current_setting('test.pu_semua_id')::uuid);
update outlet.produk_utama
set jadwal_waktu = (now() at time zone 'Asia/Jakarta')::timestamp - interval '1 minute'
where id = current_setting('test.pu_semua_id')::uuid;
set local role authenticated;
select pg_temp.login('manager');
select is(
  (select p->'jadwal'->>'gagal' from jsonb_array_elements(public.outlet_produk_muat()->'utama') p where p->>'id' = current_setting('test.pu_semua_id')),
  'Pilih minimal satu outlet.',
  'Evaluasi jadwal menandai jadwal_gagal beserta sebab saat validasi US-9 gagal'
);
select is(
  (select count(*) from jsonb_array_elements(p->'riwayat') r where r->>'aksi' = 'jadwal_gagal'),
  1::bigint,
  'Jadwal gagal tidak mencatat riwayat baru ketika dibaca lagi'
)
from jsonb_array_elements(public.outlet_produk_muat()->'utama') p
where p->>'id' = current_setting('test.pu_semua_id');
select is(
  (select p->'draf' from jsonb_array_elements(public.outlet_produk_muat()->'utama') p
   where p->>'id' = current_setting('test.pu_semua_id')),
  'null'::jsonb,
  'Draf lama tidak muncul lagi sesudah jadwal baru gagal'
);

-- 9. Produk pernah terjual tidak bisa dihapus.
reset role;
update outlet.produk_utama set terjual = true where id = current_setting('test.pu_semua_id')::uuid;
set local role authenticated;
select pg_temp.login('manager');
select throws_ok(
  format($$select public.outlet_produk_hapus(%L::jsonb)$$, jsonb_build_object('tipe', 'utama', 'id', current_setting('test.pu_semua_id'))),
  'P0001',
  'Produk pernah terjual sehingga tidak bisa dihapus. Matikan Tampil di kasir untuk menyembunyikannya.',
  'Produk yang pernah terjual tidak bisa dihapus'
);

-- 10. Sambungan 1b: US-9 bahan_outlet (langsung & ekstra inventori) dan cek balik hapus/nonaktif/satuan/lepas outlet.
select throws_ok(
  format($$select public.outlet_produk_simpan(%L::jsonb)$$, jsonb_build_object(
    'tipe', 'utama',
    'mode', 'sekarang',
    'versi', jsonb_build_object(
      'nama', 'Menu Bahan Khusus 04',
      'kategori_id', current_setting('test.kat_id'),
      'satuan_id', current_setting('test.sat_id'),
      'harga', jsonb_build_object('kasir', 12000),
      'jual_semua', false,
      'outlet_ids', jsonb_build_array('04'),
      'resep', jsonb_build_object(
        'master', '[]'::jsonb,
        'bahan', jsonb_build_array(jsonb_build_object(
          'bahan_id', current_setting('test.bahan_02_id'),
          'bahan_satuan_id', current_setting('test.bahan_02_sat_g'),
          'jumlah', 10
        ))
      )
    )
  )),
  'P0001',
  'Bahan Kerupuk Khusus 02 belum berlaku di 04.',
  'Produk memakai bahan yang belum berlaku di outlet 04 ditolak tampil di 04'
);

select throws_ok(
  format($$select public.outlet_produk_simpan(%L::jsonb)$$, jsonb_build_object(
    'tipe', 'ekstra',
    'mode', 'sekarang',
    'versi', jsonb_build_object(
      'nama', 'Topping Opsional 04',
      'wajib', false,
      'beberapa', true,
      'jual_semua', false,
      'outlet_ids', jsonb_build_array('04'),
      'pilihan', jsonb_build_array(jsonb_build_object(
        'nama', 'Kerupuk',
        'tipe', 'inventori',
        'harga', jsonb_build_object('kasir', 3000),
        'resep', jsonb_build_object(
          'master', '[]'::jsonb,
          'bahan', jsonb_build_array(jsonb_build_object(
            'bahan_id', current_setting('test.bahan_02_id'),
            'bahan_satuan_id', current_setting('test.bahan_02_sat_g'),
            'jumlah', 5
          ))
        )
      ))
    )
  )),
  'P0001',
  'Bahan Kerupuk Khusus 02 belum berlaku di 04.',
  'Ekstra opsional inventori memakai bahan belum berlaku di 04 ditolak tampil di 04'
);

-- Hapus, nonaktif, hapus satuan, dan lepas outlet bahan yang masih dipakai resep ditolak oleh fungsi 1b.
select throws_ok(
  format($$select public.outlet_hapus_bahan(%L::jsonb)$$, jsonb_build_object('id', current_setting('test.bahan_kuah_id'))),
  'P0001',
  'MASIH_DIPAKAI',
  'Hapus bahan di 1b ditolak saat masih dipakai resep Produk'
);
select throws_ok(
  format($$select public.outlet_simpan_bahan(%L::jsonb)$$, jsonb_build_object(
    'id', current_setting('test.bahan_kuah_id'),
    'sku', 'BHN-P146P-01',
    'nama', 'Bumbu Kuah Uji',
    'status', 'nonaktif',
    'satuan', jsonb_build_array(
      jsonb_build_object('id', current_setting('test.bahan_kuah_sat_g'), 'satuan', 'g', 'konversi_ke_dasar', 1),
      jsonb_build_object('id', current_setting('test.bahan_kuah_sat_kg'), 'satuan', 'kg', 'konversi_ke_dasar', 1000)
    )
  )),
  'P0001',
  'Bahan masih dipakai di resep: Master Resep Kuah Uji, Produk Utama Menu Ekstra 02, Produk Utama Menu Khusus 02, Produk Utama Seblak Ori Uji. Bereskan dulu sebelum menonaktifkan.',
  'Menonaktifkan bahan di 1b ditolak saat masih dipakai resep'
);
select throws_ok(
  format($$select public.outlet_simpan_bahan(%L::jsonb)$$, jsonb_build_object(
    'id', current_setting('test.bahan_kuah_id'),
    'sku', 'BHN-P146P-01',
    'nama', 'Bumbu Kuah Uji',
    'status', 'aktif',
    'satuan', jsonb_build_array(
      jsonb_build_object('id', current_setting('test.bahan_kuah_sat_g'), 'satuan', 'g', 'konversi_ke_dasar', 1)
    )
  )),
  'P0001',
  'Satuan kg masih dipakai di resep: Master Resep Kuah Uji, Produk Utama Menu Ekstra 02, Produk Utama Menu Khusus 02, Produk Utama Seblak Ori Uji.',
  'Menghapus satuan bahan yang masih dipakai resep ditolak'
);
select throws_ok(
  format($$select public.outlet_simpan_bahan(%L::jsonb)$$, jsonb_build_object(
    'id', current_setting('test.bahan_kuah_id'),
    'sku', 'BHN-P146P-01',
    'nama', 'Bumbu Kuah Uji',
    'status', 'aktif',
    'satuan', jsonb_build_array(
      jsonb_build_object('id', current_setting('test.bahan_kuah_sat_g'), 'satuan', 'g', 'konversi_ke_dasar', 1),
      jsonb_build_object('id', current_setting('test.bahan_kuah_sat_kg'), 'satuan', 'kg', 'konversi_ke_dasar', 1000)
    ),
    'outlet', jsonb_build_array(
      jsonb_build_object('outlet_id', '02', 'berlaku', false)
    )
  )),
  'P0001',
  'Outlet 02 masih dipakai resep: Produk Utama Menu Ekstra 02, Produk Utama Menu Khusus 02, Produk Utama Seblak Ori Uji. Bereskan dulu di menu Produk.',
  'Melepas outlet dari bahan yang masih dipakai resep di outlet tersebut ditolak'
);
-- Jadwal Master Resep dibuat sebelum produk dan ekstra outlet 04 memakainya.
select set_config('test.master_koreksi', jsonb_build_object(
  'nama', 'Kuah Uji Koreksi', 'hasil_jumlah', 1, 'satuan_id', current_setting('test.sat_id')
)::text, true);
select set_config('test.id_master_koreksi', (public.outlet_produk_simpan(jsonb_build_object(
  'tipe', 'master_resep', 'mode', 'sekarang',
  'versi', current_setting('test.master_koreksi')::jsonb || jsonb_build_object(
    'resep', jsonb_build_object('bahan', jsonb_build_array(jsonb_build_object(
      'bahan_id', current_setting('test.bahan_kuah_id'), 'jumlah', 1
    )))
  )
))->>'id'), true);
select set_config('test.master_revisi', (current_setting('test.master_koreksi')::jsonb || jsonb_build_object(
  'resep', jsonb_build_object('bahan', jsonb_build_array(jsonb_build_object(
    'bahan_id', current_setting('test.bahan_02_id'), 'jumlah', 1
  )))
))::text, true);
select lives_ok(format($$select public.outlet_produk_simpan(%L::jsonb)$$, jsonb_build_object(
  'tipe', 'master_resep', 'mode', 'jadwal', 'id', current_setting('test.id_master_koreksi'),
  'waktu', current_setting('test.waktu_depan'), 'versi', current_setting('test.master_revisi')::jsonb
)), 'Revisi Master Resep bisa dijadwalkan sebelum ada pemakai di outlet 04');

select set_config('test.resep_pemakai', jsonb_build_object('master', jsonb_build_array(jsonb_build_object(
  'id', current_setting('test.id_master_koreksi'), 'jumlah', 1
)))::text, true);
select lives_ok(format($$select public.outlet_produk_simpan(%L::jsonb)$$, jsonb_build_object(
  'tipe', 'utama', 'mode', 'sekarang',
  'versi', jsonb_build_object(
    'nama', 'Menu Uji Koreksi', 'kategori_id', current_setting('test.kat_id'),
    'satuan_id', current_setting('test.sat_id'), 'harga', '{"kasir":12000}'::jsonb,
    'jual_semua', false, 'outlet_ids', '["04"]'::jsonb, 'resep', current_setting('test.resep_pemakai')::jsonb
  )
)), 'Produk tampil di 04 memakai Master Resep versi berlaku');
select lives_ok(format($$select public.outlet_produk_simpan(%L::jsonb)$$, jsonb_build_object(
  'tipe', 'ekstra', 'mode', 'jadwal', 'waktu', current_setting('test.waktu_depan'),
  'versi', jsonb_build_object(
    'nama', 'Ekstra Uji Koreksi', 'jual_semua', false, 'outlet_ids', '["04"]'::jsonb,
    'pilihan', jsonb_build_array(jsonb_build_object(
      'nama', 'Kuah', 'tipe', 'inventori', 'harga', '{"kasir":0}'::jsonb, 'resep', current_setting('test.resep_pemakai')::jsonb
    ))
  )
)), 'Ekstra terjadwal di 04 memakai Master Resep versi berlaku');

select set_config('test.master_galat', 'Master Resep tidak bisa diterapkan: '
  || 'Ekstra Ekstra Uji Koreksi (Kuah) · Bahan Kerupuk Khusus 02 belum berlaku di 04.; '
  || 'Produk Utama Menu Uji Koreksi · Bahan Kerupuk Khusus 02 belum berlaku di 04.', true);
select throws_ok(format($$select public.outlet_produk_simpan(%L::jsonb)$$, jsonb_build_object(
  'tipe', 'master_resep', 'mode', 'sekarang', 'id', current_setting('test.id_master_koreksi'),
  'versi', current_setting('test.master_revisi')::jsonb
)), 'P0001', current_setting('test.master_galat'), 'Terapkan menolak dan menyebut semua pemakai yang terdampak');

reset role;
update outlet.master_resep set jadwal_waktu = outlet.sekarang_wib() - interval '1 minute'
where id = current_setting('test.id_master_koreksi')::uuid;
set local role authenticated;
select is(
  (select r#>>'{jadwal,gagal}' from jsonb_array_elements(public.outlet_produk_muat()->'master_resep') r
   where r->>'id' = current_setting('test.id_master_koreksi')),
  current_setting('test.master_galat'),
  'Saat jadwal dijalankan, Master Resep mengecek ulang semua pemakai'
);
select is(
  (select r#>>'{berlaku,resep,bahan,0,bahan_id}' from jsonb_array_elements(public.outlet_produk_muat()->'master_resep') r
   where r->>'id' = current_setting('test.id_master_koreksi')),
  current_setting('test.bahan_kuah_id'),
  'Jadwal Master Resep yang gagal tidak mengganti versi yang sedang berlaku'
);
select lives_ok(format($$select public.outlet_produk_simpan(%L::jsonb)$$, jsonb_build_object(
  'tipe', 'master_resep', 'mode', 'simpan', 'id', current_setting('test.id_master_koreksi'),
  'versi', current_setting('test.master_koreksi')::jsonb || jsonb_build_object(
    'resep', jsonb_build_object('bahan', jsonb_build_array(jsonb_build_object(
      'bahan_id', current_setting('test.bahan_kuah_id'), 'jumlah', 2
    )))
  )
)), 'Draf Master Resep baru bisa disimpan setelah jadwal gagal');
select lives_ok(format($$select public.outlet_produk_jadwal_batal(%L::jsonb)$$, jsonb_build_object(
  'tipe', 'master_resep', 'id', current_setting('test.id_master_koreksi')
)), 'Jadwal Master Resep yang gagal bisa dibatalkan');
select is(
  (select r#>>'{draf,resep,bahan,0,bahan_id}' from jsonb_array_elements(public.outlet_produk_muat()->'master_resep') r
   where r->>'id' = current_setting('test.id_master_koreksi')),
  current_setting('test.bahan_kuah_id'),
  'Membatalkan jadwal gagal tidak menimpa draf yang lebih baru'
);
select lives_ok(
  format($$select public.outlet_hapus_bahan(%L::jsonb)$$, jsonb_build_object('id', current_setting('test.bahan_02_id'))),
  'Bahan yang tidak dipakai versi resep berlaku, draf, atau terjadwal tetap bisa dihapus'
);

select * from finish();
rollback;

