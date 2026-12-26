-- P167: absen pulang tetap tersedia untuk shift yang berjalan saat outlet ditutup.
-- P167 hanya membuka akses Crew yang masih punya shift berjalan saat outlet ditutup.
create function hrd.p167_shift_terbuka(p_karyawan text, p_outlet text, p_hari date) returns boolean
language sql stable set search_path='' as $$
  select exists(
    select from hrd.absen_kejadian a
    where a.subjek_id=p_karyawan and a.outlet_id=p_outlet and a.tanggal=p_hari and a.jenis='masuk'
      and not exists(
        select from hrd.absen_kejadian p
        where p.subjek_id=a.subjek_id and p.outlet_id=a.outlet_id and p.tanggal=a.tanggal and p.jenis='pulang'
      )
  )
$$;

revoke all on function hrd.p167_shift_terbuka(text,text,date) from public,anon,authenticated;

create function hrd.p167_pelaku_absen() returns hrd.karyawan
language plpgsql stable set search_path='' as $$
declare
  karyawan hrd.karyawan;
  hari date := (statement_timestamp() at time zone 'Asia/Jakarta')::date;
begin
  if public.peran_saya() in ('crew','owner','manager','hrd') then
    select k.* into karyawan
    from hrd.karyawan k join hrd.outlet o on o.id=k.outlet_id
    where k.id=hrd.karyawan_komunikasi() and k.outlet_id<>'HO'
      and (o.aktif or (o.ditutup and hrd.p167_shift_terbuka(k.id,k.outlet_id,hari)));
  end if;
  if karyawan.id is null then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  return karyawan;
end $$;
revoke all on function hrd.p167_pelaku_absen() from public,anon,authenticated;

create function hrd.p167_pelaku_catat() returns hrd.karyawan
language plpgsql stable set search_path='' as $$
declare karyawan hrd.karyawan;
begin
  if public.peran_saya() in ('crew','owner','manager','hrd') then
    select k.* into karyawan from hrd.karyawan k
    where k.id=hrd.karyawan_komunikasi() and k.outlet_id<>'HO';
  end if;
  if karyawan.id is null then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  return karyawan;
end $$;
revoke all on function hrd.p167_pelaku_catat() from public,anon,authenticated;

create or replace function public.hrd_absen_hari() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  pelaku hrd.karyawan := hrd.p167_pelaku_absen();
  sekarang timestamptz := statement_timestamp();
  hari date := (sekarang at time zone 'Asia/Jakarta')::date;
  ditutup boolean := (select o.ditutup from hrd.outlet o where o.id=pelaku.outlet_id);
begin
  return jsonb_build_object(
    'sekarang',sekarang,'tanggal',hari,'id',pelaku.id,
    'nama',pelaku.nama_lengkap,'outlet_id',pelaku.outlet_id,
    'outlet',(select nama from hrd.outlet where id=pelaku.outlet_id),
    'outlet_ditutup',ditutup,
    'libur',coalesce(hrd.jadwal_efektif_karyawan(pelaku.id,pelaku.outlet_id,hari)='libur',false),
    'jam_kerja',public.hrd_jam_kerja_efektif(pelaku.outlet_id,hari),
    'titik',(select jsonb_build_object('lintang',t.lintang,'bujur',t.bujur,'radius_meter',t.radius_meter)
      from hrd.titik_logistik t where t.outlet_id=pelaku.outlet_id),
    'tahan_pulang',hrd.p104_pengumuman_wajib(pelaku.id),
    'masuk',(select a.waktu from hrd.absen_kejadian a where a.subjek_id=pelaku.id and a.tanggal=hari and a.jenis='masuk'),
    'pulang',(select a.waktu from hrd.absen_kejadian a where a.subjek_id=pelaku.id and a.tanggal=hari and a.jenis='pulang'),
    'teman',coalesce((select jsonb_agg(jsonb_build_object('id',k.id,'nama',k.nama_lengkap,'jabatan',k.jabatan,
      'jenis',case when m.id is null then 'masuk' else 'pulang' end,
      'tahan_pulang',hrd.p104_pengumuman_wajib(k.id)-'id') order by k.nama_lengkap,k.id)
      from hrd.karyawan k
      left join hrd.absen_kejadian m on m.subjek_id=k.id and m.tanggal=hari and m.jenis='masuk'
      where public.peran_saya() in ('crew','owner') and k.outlet_id=pelaku.outlet_id and k.id<>pelaku.id and k.tampil_di_web
        and (k.tanggal_keluar is null or k.tanggal_keluar>=hari) and not exists
        (select from hrd.absen_kejadian p where p.subjek_id=k.id and p.tanggal=hari and p.jenis='pulang')
        and (not ditutup or (m.id is not null and m.outlet_id=pelaku.outlet_id))), '[]'::jsonb));
end $$;


create or replace function public.hrd_catat_absen(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  pelaku hrd.karyawan := hrd.p167_pelaku_catat();
  waktu timestamptz := statement_timestamp();
begin
  if public.peran_saya() not in ('crew','owner') and (data->>'subjek_id') is distinct from pelaku.id then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if exists (select from hrd.absen_kejadian where id=(data->>'id')::uuid) then
    return hrd.p54_catat_absen_p46(data);
  end if;
  if coalesce((data->>'offline')::boolean,false) then
    waktu:=least((data->>'waktu_hp')::timestamptz,waktu);
  end if;
  -- Jangan ambil kunci untuk waktu offline yang pasti ditolak oleh P46.
  if waktu>=statement_timestamp()-interval '72 hours' then
    perform hrd.p48_kunci_periode((waktu at time zone 'Asia/Jakarta')::date);
  end if;
  return hrd.p54_catat_absen_p46(data);
end $$;


create or replace function hrd.p54_catat_absen_p46(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  pelaku hrd.karyawan := hrd.p167_pelaku_catat();
  subjek hrd.karyawan;
  id_baru uuid := (data->>'id')::uuid;
  jenis_baru text := data->>'jenis';
  subjek_baru text := data->>'subjek_id';
  sekarang timestamptz := statement_timestamp();
  offline_baru boolean := coalesce((data->>'offline')::boolean,false);
  jam_hp timestamptz;
  waktu_baru timestamptz;
  hari date;
  jadwal hrd.jam_kerja_outlet;
  titik hrd.titik_logistik;
  lokasi_baru text;
  lintang_baru double precision := (data->>'lintang')::double precision;
  bujur_baru double precision := (data->>'bujur')::double precision;
  akurasi_baru double precision := (data->>'akurasi')::double precision;
  jarak double precision;
  wakil boolean;
  cepat boolean := false;
  alasan_lokasi_baru text := btrim(coalesce(data->>'alasan_lokasi',''));
  alasan_wakil_baru text := btrim(coalesce(data->>'alasan_wakil',''));
  sebab_cepat_baru text := data->>'sebab_cepat';
  alasan_cepat_baru text := btrim(coalesce(data->>'alasan_cepat',''));
  foto_baru text := auth.uid()::text||'/'||id_baru::text||'.jpg';
  hasil hrd.absen_kejadian;
  masuk timestamptz;
  pengumuman jsonb;
  outlet hrd.outlet;
  kunci_pelaku integer := hashtext(pelaku.id);
  kunci_subjek integer := hashtext(subjek_baru);
begin
  if id_baru is null or subjek_baru is null or jenis_baru is null or jenis_baru not in ('masuk','pulang') then
    raise exception 'Jenis dan subjek absen belum valid.';
  end if;

  -- ID kiriman dan subjek dikunci terpisah, dalam urutan yang sama untuk semua kiriman.
  perform pg_advisory_xact_lock(4601,hashtext(id_baru::text));
  select * into hasil from hrd.absen_kejadian a where a.id=id_baru;
  if found then
    select * into outlet from hrd.outlet o where o.id=pelaku.outlet_id for share;
    if hasil.akun_pelaku is distinct from auth.uid() or hasil.subjek_id<>subjek_baru or hasil.jenis<>jenis_baru
      or not coalesce(outlet.aktif or (outlet.ditutup and hasil.jenis='pulang' and hasil.outlet_id=outlet.id),false) then
      raise exception using errcode='42501',message='AKSES_DITOLAK';
    end if;
    return hrd.hasil_absen(hasil);
  end if;

  if offline_baru then
    jam_hp := (data->>'waktu_hp')::timestamptz;
    if jam_hp is null or not isfinite(jam_hp) or jam_hp<=timestamptz '1970-01-01 00:00:00+00' then
      raise exception 'Jam absen offline tidak valid.';
    end if;
    if jam_hp < sekarang-interval '72 hours' then
      raise exception 'Absen offline sudah lewat 3 hari. Hubungi HRD untuk mengisi manual.';
    end if;
  end if;
  waktu_baru := case when offline_baru then least(jam_hp,sekarang) else sekarang end;
  hari := (waktu_baru at time zone 'Asia/Jakarta')::date;
  -- Pulang sendiri dan pulang sebagai wakil memakai kunci karyawan dalam urutan yang sama.
  perform pg_advisory_xact_lock(4602,least(kunci_pelaku,kunci_subjek));
  if kunci_pelaku<>kunci_subjek then
    perform pg_advisory_xact_lock(4602,greatest(kunci_pelaku,kunci_subjek));
  end if;
  select * into subjek from hrd.karyawan k where k.id=subjek_baru and k.outlet_id=pelaku.outlet_id
    and k.tampil_di_web and (k.tanggal_keluar is null or k.tanggal_keluar>=hari);
  if not found then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  select * into outlet from hrd.outlet o where o.id=pelaku.outlet_id for share;
  if not outlet.aktif and (
    not outlet.ditutup or jenis_baru<>'pulang'
    or not hrd.p167_shift_terbuka(subjek.id,outlet.id,hari)
    or (pelaku.id<>subjek.id and (
      not exists (select from hrd.absen_kejadian a where a.subjek_id=pelaku.id and a.outlet_id=outlet.id
        and a.tanggal=hari and a.jenis='masuk' and a.waktu<=waktu_baru)
      or exists (select from hrd.absen_kejadian p where p.subjek_id=pelaku.id
        and p.tanggal=hari and p.jenis='pulang' and p.waktu<=waktu_baru)
    ))
  ) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  wakil := pelaku.id<>subjek.id;
  if exists(select from hrd.absen_kejadian a where a.subjek_id=subjek.id and a.tanggal=hari and a.jenis=jenis_baru) then
    raise exception 'Absen ini sudah tercatat hari itu.';
  end if;
  if jenis_baru='pulang' then
    select a.waktu into masuk from hrd.absen_kejadian a where a.subjek_id=subjek.id and a.tanggal=hari
      and a.jenis='masuk' and a.outlet_id=pelaku.outlet_id;
    if masuk is null then raise exception 'Belum ada absen masuk pada tanggal dan Outlet ini.'; end if;
    if masuk>waktu_baru then raise exception 'Jam pulang lebih awal dari jam masuk. Hubungi HRD.'; end if;
    pengumuman := hrd.p104_pengumuman_wajib(subjek.id);
    if pengumuman is not null then
      raise exception using errcode='P4601',
        message=case when wakil then 'Teman belum mengonfirmasi pengumuman wajib melalui akunnya.'
          else 'Konfirmasi pengumuman wajib sebelum absen pulang.' end,
        detail=(case when wakil then (pengumuman-'id') || jsonb_build_object('teman',subjek.nama_lengkap)
          else pengumuman end)::text;
    end if;
  end if;
  jadwal := hrd.jam_kerja_efektif(pelaku.outlet_id,hari);
  if jadwal.outlet_id is null then raise exception 'Jam kerja Outlet belum tersedia. Hubungi HRD.'; end if;

  if (lintang_baru is null)<>(bujur_baru is null) or lintang_baru not between -90 and 90 or bujur_baru not between -180 and 180
    or (akurasi_baru is not null and not (akurasi_baru>=0 and akurasi_baru<'Infinity'::double precision)) then
    raise exception 'Koordinat GPS belum valid.';
  end if;
  select * into titik from hrd.titik_logistik t where t.outlet_id=pelaku.outlet_id;
  if not found then lokasi_baru:='titik_belum_ada';
  elsif lintang_baru is null then lokasi_baru:='gps_gagal';
  else
    jarak:=12742000*asin(sqrt(least(1,power(sin(radians(lintang_baru-titik.lintang)/2),2) +
      cos(radians(lintang_baru))*cos(radians(titik.lintang))*power(sin(radians(bujur_baru-titik.bujur)/2),2))));
    lokasi_baru:=case when jarak>titik.radius_meter+0.0000001 then 'luar_radius' else 'dalam_radius' end;
  end if;
  if lokasi_baru<>'dalam_radius' and alasan_lokasi_baru='' then
    raise exception using errcode='P4602',message='Isi alasan lokasi.';
  end if;
  if wakil and alasan_wakil_baru='' then raise exception 'Isi alasan absenkan teman.'; end if;
  cepat := jenis_baru='pulang' and
    date_trunc('minute',waktu_baru at time zone 'Asia/Jakarta')::time <
      jadwal.jam_pulang-make_interval(mins=>least(jadwal.batas_pulang_cepat_menit,extract(epoch from jadwal.jam_pulang)::integer/60));
  if cepat and (sebab_cepat_baru is null or sebab_cepat_baru not in ('Sakit','Izin') or
    (sebab_cepat_baru='Izin' and length(alasan_cepat_baru)<3)) then
    raise exception using errcode='P4603',message='Pilih Sakit atau Izin. Untuk Izin, isi alasan minimal 3 karakter.';
  end if;
  if greatest(length(alasan_lokasi_baru),length(alasan_wakil_baru),length(alasan_cepat_baru))>500 then
    raise exception 'Alasan maksimal 500 karakter.';
  end if;
  if not exists(select from storage.objects o where o.bucket_id='hrd-absensi' and o.name=foto_baru) then
    raise exception 'Selfie wajib diunggah.';
  end if;
  insert into hrd.absen_kejadian(id,jenis,pelaku_id,akun_pelaku,subjek_id,outlet_id,tanggal,waktu,diterima_pada,
    waktu_hp,offline,lintang,bujur,akurasi,jarak_meter,radius_meter,lokasi,alasan_lokasi,alasan_wakil,sebab_cepat,alasan_cepat,foto,perlu_dicek)
  values (id_baru,jenis_baru,pelaku.id,auth.uid(),subjek.id,pelaku.outlet_id,hari,waktu_baru,sekarang,jam_hp,offline_baru,
    lintang_baru,bujur_baru,akurasi_baru,jarak,titik.radius_meter,lokasi_baru,
    case when lokasi_baru<>'dalam_radius' then alasan_lokasi_baru end,case when wakil then alasan_wakil_baru end,
    case when cepat then sebab_cepat_baru end,case when cepat and sebab_cepat_baru='Izin' then alasan_cepat_baru end,
    foto_baru,offline_baru or wakil or lokasi_baru<>'dalam_radius' or cepat)
  returning * into hasil;
  return hrd.hasil_absen(hasil);
end $$;

