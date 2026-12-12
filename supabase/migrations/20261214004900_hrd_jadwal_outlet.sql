create table hrd.jadwal_outlet_versi (
  id bigint generated always as identity primary key,
  outlet_id text not null references hrd.outlet(id),
  berlaku_mulai date not null,
  alasan text not null check (length(btrim(alasan)) between 1 and 480),
  disimpan_pada timestamptz not null default clock_timestamp(),
  disimpan_oleh uuid,
  peran_penyimpan text not null,
  perubahan jsonb not null default '[]'::jsonb
);
create index jadwal_outlet_versi_efektif
  on hrd.jadwal_outlet_versi (outlet_id, berlaku_mulai desc, id desc);

create table hrd.jadwal_outlet_anggota (
  versi_id bigint not null references hrd.jadwal_outlet_versi(id),
  posisi integer not null check (posisi > 0),
  karyawan_id text not null check (length(btrim(karyawan_id)) between 1 and 40),
  nama text not null,
  jabatan text not null,
  outlet_asal text not null,
  jenis_kelamin text,
  tampil boolean not null,
  pola text not null check (pola ~ '^[01]{7}$'),
  primary key (versi_id, posisi)
);
create index jadwal_outlet_anggota_karyawan on hrd.jadwal_outlet_anggota (versi_id, karyawan_id);

alter table hrd.jadwal_outlet_versi enable row level security;
alter table hrd.jadwal_outlet_anggota enable row level security;
revoke all on hrd.jadwal_outlet_versi, hrd.jadwal_outlet_anggota from public, anon, authenticated;
revoke all on sequence hrd.jadwal_outlet_versi_id_seq from public, anon, authenticated;

create function hrd.jadwal_versi_pada(p_outlet text, p_tanggal date) returns bigint
language sql stable set search_path='' as $$
  select v.id from hrd.jadwal_outlet_versi v
  where v.outlet_id=p_outlet and v.berlaku_mulai<=p_tanggal
  order by v.berlaku_mulai desc, v.id desc limit 1
$$;

create function hrd.jadwal_tanggal_berikutnya(p_outlet text, p_mulai date) returns date
language sql stable set search_path='' as $$
  select min(v.berlaku_mulai) from hrd.jadwal_outlet_versi v
  where v.outlet_id=p_outlet and v.berlaku_mulai>p_mulai
$$;

-- Pembaca internal untuk kejadian yang memiliki Outlet. Null berarti belum ada penugasan yang diketahui.
create function hrd.jadwal_efektif_karyawan(p_karyawan text, p_outlet text, p_tanggal date) returns text
language sql stable set search_path='' as $$
  select case substring(a.pola, extract(isodow from p_tanggal)::integer, 1)
    when '1' then 'masuk' when '0' then 'libur' end
  from hrd.jadwal_outlet_anggota a
  where a.versi_id=hrd.jadwal_versi_pada(p_outlet,p_tanggal) and a.karyawan_id=p_karyawan
  order by a.posisi limit 1
$$;

-- Keputusan 134: ikuti Outlet absen masuk, atau Outlet absen pulang bila masuk belum dicatat.
-- Tanpa kejadian, Masuk di salah satu Outlet mengungguli Libur; roster kosong tetap NULL.
create or replace function hrd.riwayat_jadwal(p_karyawan text,p_tanggal date) returns text
language plpgsql stable set search_path='' as $$
declare
  outlet_kejadian text;
begin
  select a.outlet_id into outlet_kejadian
  from hrd.absen_kejadian a
  where a.subjek_id=p_karyawan and a.tanggal=p_tanggal
  order by (a.jenis='masuk') desc
  limit 1;

  if found then
    return hrd.jadwal_efektif_karyawan(p_karyawan,outlet_kejadian,p_tanggal);
  end if;

  return (select case bool_or(jadwal='masuk') when true then 'masuk' when false then 'libur' end
    from hrd.outlet o
    cross join lateral hrd.jadwal_efektif_karyawan(p_karyawan,o.id,p_tanggal) j(jadwal));
end $$;

create function hrd.jadwal_snapshot(p_versi bigint) returns jsonb
language sql stable set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',a.karyawan_id, 'nama',a.nama, 'jabatan',a.jabatan, 'pola',a.pola,
    'outlet_asal',a.outlet_asal, 'jenis_kelamin',a.jenis_kelamin, 'tampil',a.tampil
  ) order by a.posisi), '[]'::jsonb)
  from hrd.jadwal_outlet_anggota a where a.versi_id=p_versi
$$;

create function hrd.jadwal_jam(p_outlet text, p_tanggal date) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('jam_masuk',j.jam_masuk,'jam_pulang',j.jam_pulang)
  from hrd.jam_kerja_efektif(p_outlet,p_tanggal) j where j.outlet_id is not null
$$;

create function hrd.jadwal_karyawan_aktif(k hrd.karyawan, p_tanggal date) returns boolean
language sql immutable set search_path='' as $$
  select coalesce(k.tampil_di_web
    and (k.tanggal_tercatat is null or k.tanggal_tercatat<=p_tanggal)
    and (k.tanggal_keluar is null or k.tanggal_keluar>=p_tanggal),false)
$$;

create function public.hrd_jadwal_pengelola(p_outlet text default null, p_tanggal date default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  peran text := public.peran_saya()::text;
  hari date := hrd.hari_pengaturan_jadwal();
  tanggal_draf date := coalesce(p_tanggal,hari);
  outlet text := p_outlet;
  versi bigint;
begin
  if not coalesce(peran in ('owner','manager','hrd'),false) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if outlet is null then
    select o.id into outlet from hrd.outlet o where o.aktif and o.id<>'HO'
    order by (o.id='00'),o.id limit 1;
  elsif not exists (select from hrd.outlet o where o.id=outlet and o.aktif and o.id<>'HO') then
    raise exception 'Outlet jadwal tidak tersedia.';
  end if;
  versi := hrd.jadwal_versi_pada(outlet,tanggal_draf);
  return jsonb_build_object(
    'hari_ini',hari, 'boleh_ubah',peran in ('owner','manager','hrd'), 'outlet_id',outlet,
    'outlet', (select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama) order by o.id),'[]'::jsonb)
      from hrd.outlet o where o.aktif and o.id<>'HO'),
    'versi', (select jsonb_build_object('id',v.id,'berlaku_mulai',v.berlaku_mulai)
      from hrd.jadwal_outlet_versi v where v.id=versi),
    'versi_berikutnya', hrd.jadwal_tanggal_berikutnya(outlet,tanggal_draf),
    'revisi', (select max(v.id) from hrd.jadwal_outlet_versi v where v.outlet_id=outlet),
    'jam', hrd.jadwal_jam(outlet,tanggal_draf),
    'anggota', (select coalesce(jsonb_agg(jsonb_build_object(
      'id',a.karyawan_id,'nama',coalesce(k.nama_lengkap,''),'jabatan',coalesce(k.jabatan,a.jabatan),
      'outlet_asal',coalesce(k.outlet_id,a.outlet_asal),'jenis_kelamin',k.jenis_kelamin,'pola',a.pola,
      'tampil',hrd.jadwal_karyawan_aktif(k,tanggal_draf)
    ) order by a.posisi),'[]'::jsonb) from hrd.jadwal_outlet_anggota a
      left join hrd.karyawan k on k.id=a.karyawan_id where a.versi_id=versi),
    'calon', (select coalesce(jsonb_agg(jsonb_build_object(
      'id',k.id,'nama',k.nama_lengkap,'jabatan',k.jabatan,'outlet_asal',k.outlet_id,
      'jenis_kelamin',k.jenis_kelamin,'tampil',true
    ) order by k.nama_lengkap,k.id),'[]'::jsonb) from hrd.karyawan k
      where k.outlet_id<>'HO' and hrd.jadwal_karyawan_aktif(k,tanggal_draf))
  );
end $$;

create function public.hrd_jadwal_crew(p_outlet text default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  karyawan hrd.karyawan := hrd.pelaku_absen();
  hari date := hrd.hari_pengaturan_jadwal();
  versi bigint := hrd.jadwal_versi_pada(karyawan.outlet_id,hari);
begin
  if p_outlet is not null and p_outlet<>karyawan.outlet_id then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  return jsonb_build_object(
    'outlet_id',karyawan.outlet_id,
    'outlet',(select o.nama from hrd.outlet o where o.id=karyawan.outlet_id),
    'berlaku_mulai',(select v.berlaku_mulai from hrd.jadwal_outlet_versi v where v.id=versi),
    'jam',hrd.jadwal_jam(karyawan.outlet_id,hari),
    'anggota',(select coalesce(jsonb_agg(jsonb_build_object(
      'id',a.posisi,'nama',a.nama,'jabatan',a.jabatan,'pola',a.pola
    ) order by a.posisi),'[]'::jsonb)
      from hrd.jadwal_outlet_anggota a
      join hrd.karyawan anggota on anggota.id=a.karyawan_id
      where a.versi_id=versi and hrd.jadwal_karyawan_aktif(anggota,hari))
  );
end $$;

create function public.hrd_jadwal_lintas(p_outlet text, p_mulai date) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not coalesce(public.peran_saya()::text in ('owner','manager','hrd'),false) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  return (with revisi as (
    select distinct on (v.outlet_id,v.berlaku_mulai) v.id,v.outlet_id,v.berlaku_mulai
    from hrd.jadwal_outlet_versi v join hrd.outlet o on o.id=v.outlet_id and o.aktif
    where v.outlet_id<>p_outlet and v.outlet_id<>'HO'
    order by v.outlet_id,v.berlaku_mulai,v.id desc
  ), rentang as (
    select r.*,lead(r.berlaku_mulai) over (partition by r.outlet_id order by r.berlaku_mulai) as akhir
    from revisi r
  ), akhir_draf as (
    select hrd.jadwal_tanggal_berikutnya(p_outlet,p_mulai) as tanggal
  ), masukan as (
    select a.karyawan_id,r.outlet_id,h.tanggal,extract(isodow from h.tanggal)::integer as hari
    from rentang r join hrd.jadwal_outlet_anggota a on a.versi_id=r.id
    cross join generate_series(0,6) d(offset_hari)
    cross join lateral (select greatest(r.berlaku_mulai,p_mulai)+d.offset_hari as tanggal) h
    cross join akhir_draf batas
    where (r.akhir is null or h.tanggal<r.akhir)
      and (batas.tanggal is null or h.tanggal<batas.tanggal)
      and substring(a.pola,extract(isodow from h.tanggal)::integer,1)='1'
  ), bentrok as (
    select distinct on (karyawan_id,outlet_id,hari) karyawan_id,outlet_id,tanggal
    from masukan order by karyawan_id,outlet_id,hari,tanggal
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',b.karyawan_id,'outlet_id',b.outlet_id,'tanggal',b.tanggal
  ) order by b.tanggal,b.outlet_id,b.karyawan_id),'[]'::jsonb) from bentrok b);
end $$;

create function public.hrd_jadwal_riwayat(p_outlet text, p_versi bigint default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not coalesce(public.peran_saya()::text in ('owner','manager','hrd'),false) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if p_versi is not null then
    return (select jsonb_build_object(
      'id',v.id,'berlaku_mulai',v.berlaku_mulai,'anggota',hrd.jadwal_snapshot(v.id)
    ) from hrd.jadwal_outlet_versi v where v.id=p_versi and v.outlet_id=p_outlet);
  end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
    'id',v.id,'berlaku_mulai',v.berlaku_mulai,'peran_penyimpan',v.peran_penyimpan,
    'disimpan_pada',v.disimpan_pada,'perubahan',v.perubahan,'alasan',v.alasan,
    'diganti',exists (select from hrd.jadwal_outlet_versi revisi
      where revisi.outlet_id=v.outlet_id and revisi.berlaku_mulai=v.berlaku_mulai and revisi.id>v.id)
  ) order by v.berlaku_mulai desc,v.id desc),'[]'::jsonb)
    from hrd.jadwal_outlet_versi v where v.outlet_id=p_outlet);
end $$;

create function public.hrd_jadwal_simpan(data jsonb) returns bigint
language plpgsql security definer set search_path='' as $$
declare
  peran text := public.peran_saya()::text;
  outlet text := data->>'outlet_id';
  berlaku date;
  alasan text := btrim(coalesce(data->>'alasan',''));
  anggota jsonb := data->'anggota';
  versi_lama bigint;
  revisi bigint;
  baru bigint;
begin
  if not coalesce(peran in ('owner','manager','hrd'),false) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  if not exists (select from hrd.outlet o where o.id=outlet and o.aktif and o.id<>'HO') then
    raise exception 'Outlet jadwal tidak tersedia.';
  end if;
  if coalesce(data->>'berlaku_mulai','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
    raise exception 'Isi tanggal berlaku jadwal.';
  end if;
  berlaku := (data->>'berlaku_mulai')::date;
  if berlaku<hrd.hari_pengaturan_jadwal() then raise exception 'Tanggal berlaku paling awal adalah hari ini.'; end if;
  if length(alasan) not between 1 and 480 then raise exception 'Isi alasan perubahan hingga 480 karakter.'; end if;
  if jsonb_typeof(anggota) is distinct from 'array' then raise exception 'Isi daftar anggota jadwal.'; end if;
  if exists (select from jsonb_array_elements(anggota) a
    where length(btrim(coalesce(a->>'id',''))) not between 1 and 40 or coalesce(a->>'pola','') !~ '^[01]{7}$') then
    raise exception 'Isi Masuk atau Libur untuk ketujuh hari setiap anggota.';
  end if;

  perform pg_advisory_xact_lock(4900,hashtext(outlet));
  select max(v.id) into revisi from hrd.jadwal_outlet_versi v where v.outlet_id=outlet;
  if revisi is distinct from (data->>'revisi')::bigint then
    raise exception 'Jadwal sudah diubah. Muat ulang sebelum menyimpan.';
  end if;
  versi_lama := hrd.jadwal_versi_pada(outlet,berlaku);
  insert into hrd.jadwal_outlet_versi(outlet_id,berlaku_mulai,alasan,disimpan_oleh,peran_penyimpan)
    values(outlet,berlaku,alasan,auth.uid(),peran) returning id into baru;
  insert into hrd.jadwal_outlet_anggota(versi_id,posisi,karyawan_id,nama,jabatan,outlet_asal,jenis_kelamin,tampil,pola)
    select baru,a.urutan::int,btrim(a.data->>'id'),coalesce(k.nama_lengkap,''),coalesce(k.jabatan,''),
      coalesce(k.outlet_id,outlet),k.jenis_kelamin,
      hrd.jadwal_karyawan_aktif(k,berlaku),a.data->>'pola'
    from jsonb_array_elements(anggota) with ordinality a(data,urutan)
    left join hrd.karyawan k on k.id=btrim(a.data->>'id');

  with baris as (
    select a.*,row_number() over (partition by a.versi_id,a.karyawan_id order by a.posisi) as kejadian
    from hrd.jadwal_outlet_anggota a where a.versi_id in (versi_lama,baru)
  ), lama as (
    select * from baris where versi_id=versi_lama
  ), kini as (
    select * from baris where versi_id=baru
  )
  update hrd.jadwal_outlet_versi v set perubahan=(
    select coalesce(jsonb_agg(jsonb_build_object(
      'id',coalesce(kini.karyawan_id,lama.karyawan_id),
      'sebelum',case when lama.posisi is not null then jsonb_build_object('nama',lama.nama,'pola',lama.pola) end,
      'sesudah',case when kini.posisi is not null then jsonb_build_object('nama',kini.nama,'pola',kini.pola) end
    ) order by coalesce(kini.posisi,lama.posisi),coalesce(kini.karyawan_id,lama.karyawan_id)),'[]'::jsonb)
    from lama full join kini using (karyawan_id,kejadian)
    where (lama.karyawan_id,lama.pola) is distinct from (kini.karyawan_id,kini.pola)
  ) where v.id=baru;
  return baru;
end $$;

revoke all on function hrd.jadwal_versi_pada(text,date), hrd.jadwal_efektif_karyawan(text,text,date),
  hrd.jadwal_tanggal_berikutnya(text,date), hrd.jadwal_snapshot(bigint), hrd.jadwal_jam(text,date), hrd.jadwal_karyawan_aktif(hrd.karyawan,date)
  from public, anon, authenticated;
revoke all on function public.hrd_jadwal_pengelola(text,date), public.hrd_jadwal_crew(text),
  public.hrd_jadwal_lintas(text,date), public.hrd_jadwal_riwayat(text,bigint), public.hrd_jadwal_simpan(jsonb)
  from public, anon, authenticated;
grant execute on function public.hrd_jadwal_pengelola(text,date), public.hrd_jadwal_crew(text),
  public.hrd_jadwal_lintas(text,date), public.hrd_jadwal_riwayat(text,bigint), public.hrd_jadwal_simpan(jsonb)
  to authenticated;
