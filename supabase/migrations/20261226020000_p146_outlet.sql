-- P146 tahap 1a: data outlet di atas hrd.outlet, riwayat perubahan, pilihan outlet, dan Daftar Outlet.
-- Hanya menambah kolom/tabel/fungsi; tidak mengubah data outlet, jam kerja, titik absen, wallet_outlet, atau stok CK.

alter table hrd.outlet
  add column telepon text,
  add column whatsapp text,
  add column email text,
  add column provinsi text,
  add column kota text,
  add column alamat text;

-- Jaga bentuk publik hrd_outlet() agar kolom kontak/alamat baru tidak terbuka ke pendaftar atau peran lain.
create or replace function public.hrd_outlet() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not hrd.pendaftar(auth.uid()) then
    perform hrd.periksa(array['crew','owner','hrd','manager']::public.peran[]);
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', o.id, 'nama', o.nama) order by o.id)
    from hrd.outlet o where o.aktif
  ), '[]'::jsonb);
end $$;

create table hrd.outlet_riwayat (
  id bigint generated always as identity primary key,
  outlet_id text not null,
  pelaku uuid references auth.users(id) on delete set null default auth.uid(),
  pelaku_peran public.peran default public.peran_saya(),
  aksi text not null check (aksi in ('tambah', 'ubah', 'hapus')),
  sebelum jsonb,
  sesudah jsonb,
  waktu timestamptz not null default statement_timestamp()
);
create index hrd_outlet_riwayat_outlet on hrd.outlet_riwayat (outlet_id, id desc);
alter table hrd.outlet_riwayat enable row level security;
revoke all on table hrd.outlet_riwayat from public, anon, authenticated;

create function hrd.outlet_dipakai(p_outlet text) returns boolean
language sql stable set search_path='' as $$
  select
    exists(select 1 from hrd.karyawan where outlet_id = p_outlet)
    or exists(select 1 from hrd.pengajuan_data where outlet_id = p_outlet)
    or exists(select 1 from hrd.pengajuan where outlet_id = p_outlet)
    or exists(select 1 from hrd.kerusakan where outlet_id = p_outlet)
    or exists(select 1 from hrd.absen_kejadian where outlet_id = p_outlet)
    or exists(select 1 from hrd.jam_kerja_outlet where outlet_id = p_outlet)
    or exists(select 1 from hrd.wallet_outlet where outlet_id = p_outlet)
    or exists(select 1 from hrd.log_checkpoint where outlet_id = p_outlet)
    or exists(select 1 from hrd.ambil_barang where outlet_id = p_outlet)
    or exists(select 1 from hrd.titipan where asal_id = p_outlet)
    or exists(select 1 from hrd.freelance where outlet_daftar_id = p_outlet)
    or exists(select 1 from hrd.freelance_shift where outlet_id = p_outlet)
    or exists(select 1 from hrd.jadwal_omzet where outlet_id = p_outlet)
    or exists(select 1 from hrd.jadwal_outlet_versi where outlet_id = p_outlet)
    or exists(select 1 from hrd.berkah_outlet where outlet_id = p_outlet)
    or exists(select 1 from hrd.berkah_hasil where outlet_id = p_outlet)
    or exists(select 1 from hrd.p55_pembagian where outlet_id = p_outlet)
    or exists(select 1 from hrd.p57_transfer where outlet_id = p_outlet)
    or exists(select 1 from ck.pembeli where outlet_id = p_outlet)
    or exists(select 1 from hrd.rute_param where p_outlet = any(outlet))
    or exists(select 1 from hrd.rute_pengecualian where p_outlet = any(outlet))
$$;

create function hrd.outlet_snapshot(o hrd.outlet) returns jsonb
language sql stable set search_path='' as $$
  with info as (
    select
      t.lintang,
      t.bujur,
      t.radius_meter,
      (t.outlet_id is not null and t.radius_meter > 0) as lokasi_terisi,
      exists(select 1 from hrd.jam_kerja_outlet j where j.outlet_id = o.id) as jam_terisi,
      exists(select 1 from hrd.wallet_outlet w where w.outlet_id = o.id and nullif(btrim(w.akun), '') is not null) as wallet_terisi
    from (select 1) s
    left join hrd.titik_logistik t on t.outlet_id = o.id
  )
  select jsonb_build_object(
    'kode', o.id,
    'nama', o.nama,
    'aktif', o.aktif,
    'status', case
      when not (info.lokasi_terisi and info.jam_terisi and info.wallet_terisi) then 'Belum lengkap'
      when o.aktif then 'Buka'
      else 'Tutup'
    end,
    'telepon', coalesce(o.telepon, ''),
    'whatsapp', coalesce(o.whatsapp, ''),
    'email', coalesce(o.email, ''),
    'provinsi', coalesce(o.provinsi, ''),
    'kota', coalesce(o.kota, ''),
    'alamat', coalesce(o.alamat, ''),
    'lintang', info.lintang,
    'bujur', info.bujur,
    'radius_meter', coalesce(info.radius_meter, 100),
    'lokasi_terisi', info.lokasi_terisi,
    'jam_terisi', info.jam_terisi,
    'wallet_terisi', info.wallet_terisi,
    'dipakai', hrd.outlet_dipakai(o.id)
  )
  from info
$$;

create function public.outlet_pilihan() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  v_peran public.peran := public.peran_saya();
  v_outlet text;
begin
  if v_peran in ('purchasing', 'manager', 'finance', 'owner') then
    return jsonb_build_object(
      'mode', 'semua',
      'outlet_id', null,
      'pilihan', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', o.id,
          'nama', o.nama,
          'aktif', o.aktif,
          'status', hrd.outlet_snapshot(o)->>'status'
        ) order by o.id)
        from hrd.outlet o
        where o.id not in ('00', 'HO')
      ), '[]'::jsonb)
    );
  end if;

  if v_peran = 'crew' then
    select k.outlet_id into v_outlet
    from hrd.karyawan k
    where k.id = hrd.karyawan_komunikasi()
      and k.jabatan in ('Staff', 'Kasir', 'Wakil SPV', 'SPV');
    if v_outlet is null then
      raise exception using errcode = '42501', message = 'AKSES_DITOLAK';
    end if;
    if v_outlet in ('00', 'HO') then
      return jsonb_build_object('mode', 'terkunci', 'outlet_id', null, 'pilihan', '[]'::jsonb);
    end if;
    return jsonb_build_object(
      'mode', 'terkunci',
      'outlet_id', v_outlet,
      'pilihan', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', o.id,
          'nama', o.nama,
          'aktif', o.aktif,
          'status', hrd.outlet_snapshot(o)->>'status'
        ))
        from hrd.outlet o
        where o.id = v_outlet and o.id not in ('00', 'HO')
      ), '[]'::jsonb)
    );
  end if;

  raise exception using errcode = '42501', message = 'AKSES_DITOLAK';
end $$;

create function public.outlet_daftar() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform hrd.periksa(array['owner', 'manager']::public.peran[]);
  return coalesce((
    select jsonb_agg(
      hrd.outlet_snapshot(o) || jsonb_build_object(
        'riwayat', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', r.id,
            'waktu', r.waktu,
            'pelaku', r.pelaku,
            'pelaku_peran', r.pelaku_peran,
            'aksi', r.aksi,
            'sebelum', r.sebelum,
            'sesudah', r.sesudah
          ) order by r.id desc)
          from hrd.outlet_riwayat r
          where r.outlet_id = o.id
        ), '[]'::jsonb)
      )
      order by o.id
    )
    from hrd.outlet o
    where o.id not in ('00', 'HO')
  ), '[]'::jsonb);
end $$;

create function public.outlet_simpan(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  id_lama text := nullif(btrim(coalesce(data->>'id_lama', '')), '');
  kode_baru text := btrim(coalesce(data->>'kode', ''));
  nama_baru text := btrim(coalesce(data->>'nama', ''));
  v_email text;
  v_telepon text;
  v_whatsapp text;
  v_provinsi text;
  v_kota text;
  v_alamat text;
  awal hrd.outlet;
  hasil hrd.outlet;
  titik_lama hrd.titik_logistik;
  sebelum jsonb;
  sesudah jsonb;
  dipakai boolean := false;
  ada_titik boolean := false;
  lintang_baru double precision;
  bujur_baru double precision;
  radius_raw text;
  radius_baru integer;
  ada_radius boolean := false;
  lokasi_baru boolean := false;
  jam_terisi boolean := false;
  wallet_terisi boolean := false;
  ingin_buka boolean;
  aktif_baru boolean;
  ada_status_input boolean := false;
begin
  perform hrd.periksa(array['owner', 'manager']::public.peran[]);
  perform pg_advisory_xact_lock(hashtext('hrd.outlet_simpan'));

  if jsonb_typeof(data) is distinct from 'object' then
    raise exception 'Data outlet tidak valid.';
  end if;
  if kode_baru = '' then
    raise exception 'Kode outlet wajib diisi.';
  end if;
  if length(kode_baru) > 20 then
    raise exception 'Kode outlet maksimal 20 karakter.';
  end if;
  if kode_baru in ('00', 'HO') or id_lama in ('00', 'HO') then
    raise exception 'Outlet 00 dan HO tidak dikelola lewat Daftar Outlet.';
  end if;
  if nama_baru = '' then
    raise exception 'Nama outlet wajib diisi.';
  end if;

  if data ? 'email' then
    v_email := nullif(lower(btrim(coalesce(data->>'email', ''))), '');
    if v_email is not null and v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
      raise exception 'Periksa format email outlet.';
    end if;
  end if;

  if data ? 'radius_meter' and nullif(btrim(coalesce(data->>'radius_meter', '')), '') is not null then
    radius_raw := btrim(data->>'radius_meter');
    if radius_raw !~ '^[0-9]+$' then
      raise exception 'Isi radius bilangan bulat lebih dari 0 meter.';
    end if;
    radius_baru := radius_raw::integer;
    if radius_baru <= 0 then
      raise exception 'Isi radius lebih dari 0 meter.';
    end if;
    ada_radius := true;
  end if;

  if data ? 'titik' and jsonb_typeof(data->'titik') = 'object' then
    if jsonb_typeof(data->'titik'->'lintang') is distinct from 'number'
      or jsonb_typeof(data->'titik'->'bujur') is distinct from 'number' then
      raise exception 'Koordinat lokasi tidak valid.';
    end if;
    lintang_baru := (data->'titik'->>'lintang')::double precision;
    bujur_baru := (data->'titik'->>'bujur')::double precision;
    if lintang_baru not between -90 and 90 or bujur_baru not between -180 and 180 then
      raise exception 'Koordinat lokasi di luar rentang yang sah.';
    end if;
    ada_titik := true;
  end if;

  if id_lama is null then
    if exists(select 1 from hrd.outlet o where lower(o.id) = lower(kode_baru)) then
      raise exception 'Kode sudah dipakai outlet lain. Gunakan kode lain.';
    end if;
    if exists(select 1 from hrd.outlet o where lower(o.nama) = lower(nama_baru)) then
      raise exception 'Nama sudah dipakai outlet lain. Gunakan nama lain.';
    end if;
    if coalesce(data->>'status', '') = 'Buka' or coalesce((data->>'buka')::boolean, false) then
      raise exception 'Lengkapi lokasi, jam kerja, dan akun Wallet sebelum memilih Buka.';
    end if;

    v_telepon := nullif(btrim(coalesce(data->>'telepon', '')), '');
    v_whatsapp := nullif(btrim(coalesce(data->>'whatsapp', '')), '');
    v_provinsi := nullif(btrim(coalesce(data->>'provinsi', '')), '');
    v_kota := nullif(btrim(coalesce(data->>'kota', '')), '');
    v_alamat := nullif(btrim(coalesce(data->>'alamat', '')), '');

    insert into hrd.outlet(id, nama, aktif, telepon, whatsapp, email, provinsi, kota, alamat)
    values (kode_baru, nama_baru, false, v_telepon, v_whatsapp, v_email, v_provinsi, v_kota, v_alamat)
    returning * into hasil;

    if ada_titik then
      insert into hrd.titik_logistik(outlet_id, lintang, bujur, radius_meter)
      values (hasil.id, lintang_baru, bujur_baru, coalesce(radius_baru, 100));
    end if;

    sesudah := hrd.outlet_snapshot(hasil) - 'dipakai';
    insert into hrd.outlet_riwayat(outlet_id, aksi, sebelum, sesudah)
    values (hasil.id, 'tambah', null, sesudah);

    return hrd.outlet_snapshot(hasil);
  end if;

  select * into awal from hrd.outlet where id = id_lama for update;
  if awal.id is null then
    raise exception 'Outlet tidak ditemukan.';
  end if;

  dipakai := hrd.outlet_dipakai(awal.id);
  if kode_baru <> awal.id and dipakai then
    raise exception 'Kode terkunci karena outlet sudah dipakai.';
  end if;
  if exists(select 1 from hrd.outlet o where o.id <> awal.id and lower(o.id) = lower(kode_baru)) then
    raise exception 'Kode sudah dipakai outlet lain. Gunakan kode lain.';
  end if;
  if exists(select 1 from hrd.outlet o where o.id <> awal.id and lower(o.nama) = lower(nama_baru)) then
    raise exception 'Nama sudah dipakai outlet lain. Gunakan nama lain.';
  end if;

  select * into titik_lama from hrd.titik_logistik where outlet_id = awal.id;
  sebelum := hrd.outlet_snapshot(awal) - 'dipakai';

  lokasi_baru := ada_titik or (titik_lama.outlet_id is not null and coalesce(radius_baru, titik_lama.radius_meter) > 0);
  jam_terisi := exists(select 1 from hrd.jam_kerja_outlet j where j.outlet_id = awal.id);
  wallet_terisi := exists(select 1 from hrd.wallet_outlet w where w.outlet_id = awal.id and nullif(btrim(w.akun), '') is not null);

  if data ? 'status' then
    ada_status_input := true;
    ingin_buka := (data->>'status') = 'Buka';
  elsif data ? 'buka' then
    ada_status_input := true;
    ingin_buka := coalesce((data->>'buka')::boolean, false);
  else
    ingin_buka := awal.aktif;
  end if;

  if ada_status_input and not ingin_buka then
    aktif_baru := false;
  elsif ada_status_input and ingin_buka then
    if not (lokasi_baru and jam_terisi and wallet_terisi) then
      if not awal.aktif then
        raise exception 'Lengkapi lokasi, jam kerja, dan akun Wallet sebelum memilih Buka.';
      end if;
      aktif_baru := true;
    else
      aktif_baru := true;
    end if;
  else
    aktif_baru := awal.aktif;
  end if;

  v_telepon := case when data ? 'telepon' then nullif(btrim(coalesce(data->>'telepon', '')), '') else awal.telepon end;
  v_whatsapp := case when data ? 'whatsapp' then nullif(btrim(coalesce(data->>'whatsapp', '')), '') else awal.whatsapp end;
  v_email := case when data ? 'email' then v_email else awal.email end;
  v_provinsi := case when data ? 'provinsi' then nullif(btrim(coalesce(data->>'provinsi', '')), '') else awal.provinsi end;
  v_kota := case when data ? 'kota' then nullif(btrim(coalesce(data->>'kota', '')), '') else awal.kota end;
  v_alamat := case when data ? 'alamat' then nullif(btrim(coalesce(data->>'alamat', '')), '') else awal.alamat end;

  if kode_baru <> awal.id and titik_lama.outlet_id is not null then
    delete from hrd.titik_logistik where outlet_id = awal.id;
  end if;

  update hrd.outlet
  set id = kode_baru,
      nama = nama_baru,
      aktif = aktif_baru,
      telepon = v_telepon,
      whatsapp = v_whatsapp,
      email = v_email,
      provinsi = v_provinsi,
      kota = v_kota,
      alamat = v_alamat
  where id = awal.id
  returning * into hasil;

  if ada_titik then
    insert into hrd.titik_logistik(outlet_id, lintang, bujur, radius_meter)
    values (hasil.id, lintang_baru, bujur_baru, coalesce(radius_baru, titik_lama.radius_meter, 100))
    on conflict (outlet_id) do update
      set lintang = excluded.lintang,
          bujur = excluded.bujur,
          radius_meter = excluded.radius_meter;
  elsif titik_lama.outlet_id is not null then
    insert into hrd.titik_logistik(outlet_id, lintang, bujur, radius_meter)
    values (hasil.id, titik_lama.lintang, titik_lama.bujur, case when ada_radius then radius_baru else titik_lama.radius_meter end)
    on conflict (outlet_id) do update
      set radius_meter = excluded.radius_meter;
  end if;

  sesudah := hrd.outlet_snapshot(hasil) - 'dipakai';
  if sesudah is distinct from sebelum then
    insert into hrd.outlet_riwayat(outlet_id, aksi, sebelum, sesudah)
    values (hasil.id, 'ubah', sebelum, sesudah);
  end if;

  return hrd.outlet_snapshot(hasil);
end $$;

create function public.outlet_hapus(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  kode text := btrim(coalesce(data->>'kode', ''));
  awal hrd.outlet;
  sebelum jsonb;
begin
  perform hrd.periksa(array['owner', 'manager']::public.peran[]);
  perform pg_advisory_xact_lock(hashtext('hrd.outlet_simpan'));

  if kode = '' or kode in ('00', 'HO') then
    raise exception 'Outlet tidak bisa dihapus.';
  end if;

  select * into awal from hrd.outlet where id = kode for update;
  if awal.id is null then
    raise exception 'Outlet tidak ditemukan.';
  end if;

  if hrd.outlet_dipakai(awal.id) then
    raise exception 'Outlet sudah dipakai sehingga tidak bisa dihapus. Ubah status menjadi Tutup.';
  end if;

  sebelum := hrd.outlet_snapshot(awal) - 'dipakai';
  delete from hrd.titik_logistik where outlet_id = awal.id;
  delete from hrd.outlet where id = awal.id;

  insert into hrd.outlet_riwayat(outlet_id, aksi, sebelum, sesudah)
  values (awal.id, 'hapus', sebelum, null);
end $$;

revoke all on function hrd.outlet_dipakai(text), hrd.outlet_snapshot(hrd.outlet)
  from public, anon, authenticated;
revoke all on function public.outlet_pilihan(), public.outlet_daftar(), public.outlet_simpan(jsonb), public.outlet_hapus(jsonb)
  from public, anon, authenticated;
grant execute on function public.outlet_pilihan(), public.outlet_daftar(), public.outlet_simpan(jsonb), public.outlet_hapus(jsonb)
  to authenticated;
