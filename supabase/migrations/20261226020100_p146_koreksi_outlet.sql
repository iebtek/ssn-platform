-- Koreksi 1 P146:
-- (1) Outlet Belum lengkap (selain 00/HO dan bukan yang ditutup) boleh baca/simpan jam kerja.
-- (3) Identitas stabil outlet_uid agar riwayat mengikuti outlet saat kode diganti dan tidak diwarisi kode baru.
-- (5) Tolak kode 'semua' (tanpa membedakan huruf besar/kecil).
-- Kolom ditutup membedakan outlet yang ditutup eksplisit dari outlet baru Belum lengkap.

alter table hrd.outlet
  add column outlet_uid uuid not null default gen_random_uuid() unique,
  add column ditutup boolean not null default false;

alter table hrd.outlet_riwayat
  add column outlet_uid uuid;

update hrd.outlet_riwayat r
set outlet_uid = o.outlet_uid
from hrd.outlet o
where r.outlet_uid is null and r.outlet_id = o.id;

create index hrd_outlet_riwayat_uid on hrd.outlet_riwayat (outlet_uid, id desc);

create function hrd.outlet_boleh_jam_kerja(o hrd.outlet) returns boolean
language sql stable set search_path='' as $$
  select o.id <> 'HO'
    and (
      o.aktif
      or (
        o.id <> '00'
        and not o.ditutup
        and not (
          exists(select 1 from hrd.titik_logistik t where t.outlet_id = o.id and t.radius_meter > 0)
          and exists(select 1 from hrd.jam_kerja_outlet j where j.outlet_id = o.id)
          and exists(select 1 from hrd.wallet_outlet w where w.outlet_id = o.id and nullif(btrim(w.akun), '') is not null)
        )
      )
    )
$$;
revoke all on function hrd.outlet_boleh_jam_kerja(hrd.outlet) from public, anon, authenticated;

create or replace function public.hrd_baca_jam_kerja_jadwal() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare hari date := hrd.hari_pengaturan_jadwal();
begin
  perform hrd.periksa(array['owner','hrd','manager']::public.peran[]);
  return jsonb_build_object(
    'hari_ini',hari,
    'boleh_ubah',public.peran_saya() in ('owner','hrd','manager'),
    'outlet',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',o.id,
        'nama',o.nama,
        'aktif',(select to_jsonb(j)-'diubah_oleh' from hrd.jam_kerja_efektif(o.id,hari) j where j.outlet_id is not null),
        'mendatang',coalesce((select jsonb_agg(to_jsonb(j)-'diubah_oleh' order by j.berlaku_mulai)
          from hrd.jam_kerja_outlet j where j.outlet_id=o.id and j.berlaku_mulai>hari),'[]'::jsonb)
      ) order by o.id)
      from hrd.outlet o where hrd.outlet_boleh_jam_kerja(o)
    ),'[]'::jsonb)
  );
end $$;

create or replace function public.hrd_simpan_jam_kerja_jadwal(data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare outlet text := data->>'outlet_id';
declare teks_tanggal text := data->>'berlaku_mulai';
declare alasan_tulis text := btrim(data->>'alasan');
declare masuk text := data->>'jam_masuk';
declare pulang text := data->>'jam_pulang';
declare mode text := data->>'mode_lembur';
declare tanggal date;
declare toleransi integer;
declare batas integer;
declare nominal integer;
declare lama hrd.jam_kerja_outlet;
declare baru hrd.jam_kerja_outlet;
declare sebelum jsonb;
declare waktu timestamptz;
begin
  perform hrd.periksa(array['owner','hrd','manager']::public.peran[]);
  if not exists (select from hrd.outlet o where o.id=outlet and hrd.outlet_boleh_jam_kerja(o)) then
    raise exception 'Pilih Outlet aktif.';
  end if;
  if coalesce(teks_tanggal,'') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
    raise exception 'Isi tanggal berlaku yang valid.';
  end if;
  begin
    tanggal := teks_tanggal::date;
  exception when datetime_field_overflow or invalid_datetime_format then
    raise exception 'Isi tanggal berlaku yang valid.';
  end;
  if tanggal < hrd.hari_pengaturan_jadwal() then
    raise exception 'Tanggal berlaku paling awal adalah hari ini.';
  end if;
  if coalesce(masuk,'') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
    or coalesce(pulang,'') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
    raise exception 'Isi jam masuk dan jam pulang yang valid.';
  end if;
  if pulang::time <= masuk::time then
    raise exception 'Jam pulang harus setelah jam masuk pada hari yang sama.';
  end if;
  if mode is null or mode not in ('per_hari','per_jam') then
    raise exception 'Pilih cara menghitung lembur.';
  end if;
  if coalesce(length(alasan_tulis),0) not between 1 and 480 then
    raise exception 'Isi alasan perubahan hingga 480 karakter.';
  end if;
  toleransi := hrd.jadwal_angka(data->'toleransi_telat_menit',0,1439);
  batas := hrd.jadwal_angka(data->'batas_pulang_cepat_menit',0,1439);
  nominal := hrd.jadwal_angka(data->'nominal_lembur',0,2147483647);

  perform pg_advisory_xact_lock(hashtextextended('hrd.jam_kerja_outlet:'||outlet,0));
  select j.* into lama from hrd.jam_kerja_outlet j where j.outlet_id=outlet and j.berlaku_mulai=tanggal;
  if (lama.jam_masuk,lama.jam_pulang,lama.toleransi_telat_menit,lama.batas_pulang_cepat_menit,lama.mode_lembur,lama.nominal_lembur)
    is not distinct from (masuk::time,pulang::time,toleransi,batas,mode,nominal) then
    return;
  end if;
  if data->>'revisi' is distinct from (to_jsonb(lama.diubah_pada)#>>'{}') then
    raise exception 'Jam kerja pada tanggal ini sudah diubah. Muat ulang sebelum menyimpan.';
  end if;
  select to_jsonb(j)-array['diubah_oleh','diubah_pada'] into sebelum
    from hrd.jam_kerja_efektif(outlet,tanggal) j where j.outlet_id is not null;
  waktu := clock_timestamp();
  insert into hrd.jam_kerja_outlet (
    outlet_id,berlaku_mulai,jam_masuk,jam_pulang,toleransi_telat_menit,
    batas_pulang_cepat_menit,mode_lembur,nominal_lembur,diubah_oleh,diubah_pada
  ) values (
    outlet,tanggal,masuk::time,pulang::time,toleransi,batas,mode,nominal,auth.uid(),waktu
  ) on conflict (outlet_id,berlaku_mulai) do update set
    jam_masuk=excluded.jam_masuk,jam_pulang=excluded.jam_pulang,toleransi_telat_menit=excluded.toleransi_telat_menit,
    batas_pulang_cepat_menit=excluded.batas_pulang_cepat_menit,mode_lembur=excluded.mode_lembur,
    nominal_lembur=excluded.nominal_lembur,diubah_oleh=excluded.diubah_oleh,diubah_pada=excluded.diubah_pada
  returning * into baru;

  insert into hrd.jam_kerja_outlet_audit(outlet_id,berlaku_mulai,dicatat_pada,alasan,sebelum,sesudah)
  values (outlet,tanggal,waktu,alasan_tulis,sebelum,to_jsonb(baru)-array['diubah_oleh','diubah_pada']);
end $$;

create or replace function public.outlet_daftar() returns jsonb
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
          where r.outlet_uid = o.outlet_uid
        ), '[]'::jsonb)
      )
      order by o.id
    )
    from hrd.outlet o
    where o.id not in ('00', 'HO')
  ), '[]'::jsonb);
end $$;

create or replace function public.outlet_simpan(data jsonb) returns jsonb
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
  ditutup_baru boolean;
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
  if lower(kode_baru) = 'semua' then
    raise exception 'Kode "semua" tidak bisa dipakai.';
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
    if coalesce(data->>'status', '') = 'Tutup' or (data ? 'buka' and not coalesce((data->>'buka')::boolean, false)) then
      raise exception 'Outlet yang belum lengkap dan belum pernah Buka tidak bisa ditutup.';
    end if;

    v_telepon := nullif(btrim(coalesce(data->>'telepon', '')), '');
    v_whatsapp := nullif(btrim(coalesce(data->>'whatsapp', '')), '');
    v_provinsi := nullif(btrim(coalesce(data->>'provinsi', '')), '');
    v_kota := nullif(btrim(coalesce(data->>'kota', '')), '');
    v_alamat := nullif(btrim(coalesce(data->>'alamat', '')), '');

    insert into hrd.outlet(id, nama, aktif, ditutup, telepon, whatsapp, email, provinsi, kota, alamat)
    values (kode_baru, nama_baru, false, false, v_telepon, v_whatsapp, v_email, v_provinsi, v_kota, v_alamat)
    returning * into hasil;

    if ada_titik then
      insert into hrd.titik_logistik(outlet_id, lintang, bujur, radius_meter)
      values (hasil.id, lintang_baru, bujur_baru, coalesce(radius_baru, 100));
    end if;

    sesudah := hrd.outlet_snapshot(hasil) - 'dipakai';
    insert into hrd.outlet_riwayat(outlet_id, outlet_uid, aksi, sebelum, sesudah)
    values (hasil.id, hasil.outlet_uid, 'tambah', null, sesudah);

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
    if not awal.aktif and not awal.ditutup and not (lokasi_baru and jam_terisi and wallet_terisi) then
      raise exception 'Outlet yang belum lengkap dan belum pernah Buka tidak bisa ditutup.';
    end if;
    aktif_baru := false;
    ditutup_baru := true;
  elsif ada_status_input and ingin_buka then
    if not (lokasi_baru and jam_terisi and wallet_terisi) then
      if not awal.aktif then
        raise exception 'Lengkapi lokasi, jam kerja, dan akun Wallet sebelum memilih Buka.';
      end if;
      aktif_baru := true;
      ditutup_baru := false;
    else
      aktif_baru := true;
      ditutup_baru := false;
    end if;
  else
    aktif_baru := awal.aktif;
    ditutup_baru := awal.ditutup;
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
      ditutup = ditutup_baru,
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
    insert into hrd.outlet_riwayat(outlet_id, outlet_uid, aksi, sebelum, sesudah)
    values (hasil.id, hasil.outlet_uid, 'ubah', sebelum, sesudah);
  end if;

  return hrd.outlet_snapshot(hasil);
end $$;

create or replace function public.outlet_hapus(data jsonb) returns void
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

  insert into hrd.outlet_riwayat(outlet_id, outlet_uid, aksi, sebelum, sesudah)
  values (awal.id, awal.outlet_uid, 'hapus', sebelum, null);
end $$;

revoke all on function public.hrd_baca_jam_kerja_jadwal(), public.hrd_simpan_jam_kerja_jadwal(jsonb),
  public.outlet_daftar(), public.outlet_simpan(jsonb), public.outlet_hapus(jsonb)
  from public, anon, authenticated;
grant execute on function public.hrd_baca_jam_kerja_jadwal(), public.hrd_simpan_jam_kerja_jadwal(jsonb),
  public.outlet_daftar(), public.outlet_simpan(jsonb), public.outlet_hapus(jsonb)
  to authenticated;
