create table hrd.jam_kerja_outlet (
  outlet_id text not null references hrd.outlet(id),
  berlaku_mulai date not null,
  jam_masuk time(0) not null check (extract(second from jam_masuk)=0),
  jam_pulang time(0) not null check (extract(second from jam_pulang)=0 and jam_pulang>jam_masuk and jam_pulang<'24:00'),
  toleransi_telat_menit integer not null check (toleransi_telat_menit between 0 and 1439),
  batas_pulang_cepat_menit integer not null check (batas_pulang_cepat_menit between 0 and 1439),
  mode_lembur text not null check (mode_lembur in ('per_hari','per_jam')),
  nominal_lembur integer not null check (nominal_lembur>=0),
  diubah_oleh uuid references auth.users(id) on delete set null,
  diubah_pada timestamptz not null default statement_timestamp(),
  primary key (outlet_id, berlaku_mulai)
);
alter table hrd.jam_kerja_outlet enable row level security;
revoke all on hrd.jam_kerja_outlet from public, anon, authenticated;

insert into hrd.jam_kerja_outlet(outlet_id,berlaku_mulai,jam_masuk,jam_pulang,
  toleransi_telat_menit,batas_pulang_cepat_menit,mode_lembur,nominal_lembur)
select id,date '1900-01-01',
  case id when '00' then '07:00' when '03' then '10:15' else '09:45' end::time,
  case id when '00' then '15:00' when '03' then '22:15' else '21:45' end::time,
  5,case when id='00' then 0 else 30 end,
  case when id='00' then 'per_jam' else 'per_hari' end,case when id='00' then 6500 else 10000 end
from hrd.outlet where id in ('00','01','02','03','04','05');

create function hrd.jam_kerja_efektif(outlet text, tanggal date) returns hrd.jam_kerja_outlet
language sql stable set search_path='' as $$
  select j.* from hrd.jam_kerja_outlet j
  where j.outlet_id=outlet and j.berlaku_mulai<=tanggal
  order by j.berlaku_mulai desc limit 1
$$;

create function public.hrd_jam_kerja_efektif(outlet_id text, tanggal date default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare peran text := public.peran_saya()::text;
begin
  if not coalesce(peran in ('owner','manager','hrd') or (peran='crew' and exists (
    select from hrd.karyawan k where k.id=hrd.karyawan_komunikasi() and k.outlet_id=hrd_jam_kerja_efektif.outlet_id
  )),false) then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  return (select to_jsonb(j)-'diubah_oleh'-'diubah_pada' from hrd.jam_kerja_efektif(outlet_id,
    coalesce(tanggal,(statement_timestamp() at time zone 'Asia/Jakarta')::date)) j where j.outlet_id is not null);
end $$;

create table hrd.absen_kejadian (
  id uuid primary key,
  jenis text not null check (jenis in ('masuk','pulang')),
  pelaku_id text not null references hrd.karyawan(id),
  akun_pelaku uuid references auth.users(id) on delete set null,
  subjek_id text not null references hrd.karyawan(id),
  outlet_id text not null references hrd.outlet(id),
  tanggal date not null,
  waktu timestamptz not null,
  diterima_pada timestamptz not null,
  waktu_hp timestamptz,
  offline boolean not null,
  lintang double precision,
  bujur double precision,
  akurasi double precision,
  jarak_meter double precision,
  radius_meter double precision,
  lokasi text not null check (lokasi in ('dalam_radius','luar_radius','gps_gagal','titik_belum_ada')),
  alasan_lokasi text,
  alasan_wakil text,
  sebab_cepat text check (sebab_cepat in ('Sakit','Izin')),
  alasan_cepat text,
  foto text not null unique,
  perlu_dicek boolean not null,
  unique (subjek_id,tanggal,jenis)
);
create index absen_kejadian_tanggal_outlet on hrd.absen_kejadian(tanggal,outlet_id);
alter table hrd.absen_kejadian enable row level security;
revoke all on hrd.absen_kejadian from public, anon, authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('hrd-absensi','hrd-absensi',false,4194304,array['image/jpeg']);

create policy ck_nota_foto_absensi_unggah on storage.objects for insert to authenticated
with check (bucket_id='hrd-absensi' and public.peran_saya()::text='crew' and public.hrd_team_outlet()
  and (storage.foldername(name))[1]=auth.uid()::text and name~'^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$');

create function public.hrd_boleh_baca_foto_absen(jalur text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists (
    select from hrd.absen_kejadian a where a.foto=jalur and
      (public.peran_saya()::text in ('owner','manager','hrd') or
      (public.peran_saya()::text='crew' and hrd.karyawan_komunikasi() in (a.pelaku_id,a.subjek_id)))
  )
$$;
create policy ck_nota_foto_absensi_baca on storage.objects for select to authenticated
using (bucket_id='hrd-absensi' and public.hrd_boleh_baca_foto_absen(name));

create function hrd.pelaku_absen() returns hrd.karyawan
language plpgsql stable set search_path='' as $$
declare pelaku hrd.karyawan;
begin
  if public.peran_saya()::text='crew' then
    select k.* into pelaku from hrd.karyawan k join hrd.outlet o on o.id=k.outlet_id and o.aktif
    where k.id=hrd.karyawan_komunikasi() and k.outlet_id<>'HO';
  end if;
  if pelaku.id is null then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  return pelaku;
end $$;

create function hrd.pengumuman_tahan_pulang(pelaku text) returns integer
language sql stable set search_path='' as $$
  select count(*)::integer from hrd.broadcast_penerima p join hrd.broadcast b on b.id=p.broadcast_id
  where p.karyawan_id=pelaku and b.wajib and b.dikirim<=statement_timestamp() and p.dikonfirmasi is null
$$;

create function public.hrd_absen_hari() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  pelaku hrd.karyawan := hrd.pelaku_absen();
  sekarang timestamptz := statement_timestamp();
  hari date := (sekarang at time zone 'Asia/Jakarta')::date;
begin
  return jsonb_build_object(
    'sekarang',sekarang,'tanggal',hari,'id',pelaku.id,
    'nama',pelaku.nama_lengkap,'outlet_id',pelaku.outlet_id,
    'outlet',(select nama from hrd.outlet where id=pelaku.outlet_id),
    'jam_kerja',public.hrd_jam_kerja_efektif(pelaku.outlet_id,hari),
    'titik',(select jsonb_build_object('lintang',t.lintang,'bujur',t.bujur,'radius_meter',t.radius_meter)
      from hrd.titik_logistik t where t.outlet_id=pelaku.outlet_id),
    'pengumuman',hrd.pengumuman_tahan_pulang(pelaku.id),
    'masuk',(select a.waktu from hrd.absen_kejadian a where a.subjek_id=pelaku.id and a.tanggal=hari and a.jenis='masuk'),
    'pulang',(select a.waktu from hrd.absen_kejadian a where a.subjek_id=pelaku.id and a.tanggal=hari and a.jenis='pulang'),
    'teman',coalesce((select jsonb_agg(jsonb_build_object('id',k.id,'nama',k.nama_lengkap,'jabatan',k.jabatan,
      'jenis',case when m.id is null then 'masuk' else 'pulang' end) order by k.nama_lengkap,k.id)
      from hrd.karyawan k
      left join hrd.absen_kejadian m on m.subjek_id=k.id and m.tanggal=hari and m.jenis='masuk'
      where k.outlet_id=pelaku.outlet_id and k.id<>pelaku.id and k.tampil_di_web
        and (k.tanggal_keluar is null or k.tanggal_keluar>=hari) and not exists
        (select from hrd.absen_kejadian p where p.subjek_id=k.id and p.tanggal=hari and p.jenis='pulang')), '[]'::jsonb));
end $$;

create function hrd.hasil_absen(a hrd.absen_kejadian) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('id',a.id,'jenis',a.jenis,'subjek_id',a.subjek_id,'tanggal',a.tanggal,
    'waktu',a.waktu,'diterima_pada',a.diterima_pada,'offline',a.offline,'lokasi',a.lokasi,
    'masuk',case when a.jenis='pulang' then (select m.waktu from hrd.absen_kejadian m
      where m.subjek_id=a.subjek_id and m.tanggal=a.tanggal and m.jenis='masuk') end)
$$;

create function public.hrd_catat_absen(data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  pelaku hrd.karyawan := hrd.pelaku_absen();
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
begin
  if id_baru is null or subjek_baru is null or jenis_baru is null or jenis_baru not in ('masuk','pulang') then
    raise exception 'Jenis dan subjek absen belum valid.';
  end if;

  -- ID kiriman dan subjek dikunci terpisah, dalam urutan yang sama untuk semua kiriman.
  perform pg_advisory_xact_lock(4601,hashtext(id_baru::text));
  select * into hasil from hrd.absen_kejadian a where a.id=id_baru;
  if found then
    if hasil.akun_pelaku is distinct from auth.uid() or hasil.subjek_id<>subjek_baru or hasil.jenis<>jenis_baru then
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
  perform pg_advisory_xact_lock(4602,hashtext(subjek_baru));
  select * into subjek from hrd.karyawan k where k.id=subjek_baru and k.outlet_id=pelaku.outlet_id
    and k.tampil_di_web and (k.tanggal_keluar is null or k.tanggal_keluar>=hari);
  if not found then raise exception using errcode='42501',message='AKSES_DITOLAK'; end if;
  wakil := pelaku.id<>subjek.id;
  if exists(select from hrd.absen_kejadian a where a.subjek_id=subjek.id and a.tanggal=hari and a.jenis=jenis_baru) then
    raise exception 'Absen ini sudah tercatat hari itu.';
  end if;
  if jenis_baru='pulang' then
    select a.waktu into masuk from hrd.absen_kejadian a where a.subjek_id=subjek.id and a.tanggal=hari
      and a.jenis='masuk' and a.outlet_id=pelaku.outlet_id;
    if masuk is null then raise exception 'Belum ada absen masuk pada tanggal dan Outlet ini.'; end if;
    if masuk>waktu_baru then raise exception 'Jam pulang lebih awal dari jam masuk. Hubungi HRD.'; end if;
    if hrd.pengumuman_tahan_pulang(pelaku.id)>0 then
      raise exception using errcode='P4601',message='Konfirmasi pengumuman wajib sebelum absen pulang.';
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

revoke all on function public.hrd_jam_kerja_efektif(text,date),public.hrd_absen_hari(),public.hrd_catat_absen(jsonb),
  public.hrd_boleh_baca_foto_absen(text) from public,anon;
grant execute on function public.hrd_jam_kerja_efektif(text,date),public.hrd_absen_hari(),public.hrd_catat_absen(jsonb),
  public.hrd_boleh_baca_foto_absen(text) to authenticated;
