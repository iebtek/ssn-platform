alter table hrd.jadwal_outlet_versi
  add column dibatalkan_pada timestamptz,
  add column dibatalkan_oleh uuid,
  add column peran_pembatal text,
  add column alasan_pembatalan text,
  add column revisi_pembatalan bigint,
  add constraint jadwal_audit_pembatalan_lengkap check (
    (dibatalkan_pada is null and dibatalkan_oleh is null and peran_pembatal is null
      and alasan_pembatalan is null and revisi_pembatalan is null)
    or (dibatalkan_pada is not null and dibatalkan_oleh is not null
      and peran_pembatal in ('owner','manager','hrd') and peran_pembatal is not null
      and alasan_pembatalan is not null and length(btrim(alasan_pembatalan)) between 1 and 240
      and revisi_pembatalan is not null)
  );

-- Pilih pemenang tiap tanggal dahulu. Pembatalan pemenang tidak menghidupkan versi Diganti.
create view hrd.jadwal_versi_sah with (security_invoker=true) as
  select id,outlet_id,berlaku_mulai
  from (
    select distinct on (outlet_id,berlaku_mulai) id,outlet_id,berlaku_mulai,dibatalkan_pada
    from hrd.jadwal_outlet_versi
    order by outlet_id,berlaku_mulai desc,id desc
  ) terbaru where dibatalkan_pada is null;
revoke all on hrd.jadwal_versi_sah from public,anon,authenticated;

-- Pemilihan satu tanggal memakai indeks yang sama dengan jalur pembaca lama.
create or replace function hrd.jadwal_versi_pada(p_outlet text, p_tanggal date) returns bigint
language sql stable set search_path='' as $$
  select v.id from hrd.jadwal_versi_sah v
  where v.outlet_id=p_outlet and v.berlaku_mulai<=p_tanggal
  order by v.berlaku_mulai desc limit 1
$$;

create or replace function hrd.jadwal_tanggal_berikutnya(p_outlet text, p_mulai date) returns date
language sql stable set search_path='' as $$
  select min(v.berlaku_mulai) from hrd.jadwal_versi_sah v
  where v.outlet_id=p_outlet and v.berlaku_mulai>p_mulai
$$;

create function hrd.jadwal_revisi_outlet(p_outlet text) returns bigint
language sql stable set search_path='' as $$
  select max(greatest(v.id,v.revisi_pembatalan)) from hrd.jadwal_outlet_versi v
  where v.outlet_id=p_outlet
$$;

create function hrd.p86_celah_jadwal(p_hari date) returns jsonb
language sql stable set search_path='' as $$
  with pertama as (
    select o.id,hrd.jadwal_tanggal_berikutnya(o.id,'-infinity'::date) versi_mulai
    from hrd.outlet o where o.aktif and o.id<>'HO'
  ), celah as (
    select p.id,p.versi_mulai-1 sampai,min(v.berlaku_mulai) mulai
    from pertama p join hrd.jadwal_outlet_versi v on v.outlet_id=p.id
    where v.dibatalkan_pada is not null
      and (p.versi_mulai is null or (p.versi_mulai>p_hari and v.berlaku_mulai<p.versi_mulai))
    group by p.id,p.versi_mulai
  )
  select coalesce(jsonb_agg(jsonb_build_object('outlet',c.id,'mulai',c.mulai,'sampai',c.sampai)
    order by c.mulai,c.id),'[]'::jsonb) from celah c
$$;

alter function public.hrd_p86_beranda() rename to hrd_p86_beranda_dasar;
revoke all on function public.hrd_p86_beranda_dasar() from public,anon,authenticated;
create function public.hrd_p86_beranda() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare data jsonb;
begin
  perform hrd.periksa(array['owner','manager','hrd']::public.peran[]);
  data := public.hrd_p86_beranda_dasar();
  return data || jsonb_build_object('celah',hrd.p86_celah_jadwal((data->>'hari')::date));
end $$;
revoke all on function public.hrd_p86_beranda() from public,anon,authenticated;
grant execute on function public.hrd_p86_beranda() to authenticated;

create or replace function public.hrd_jadwal_pengelola(p_outlet text default null, p_tanggal date default null) returns jsonb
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
    'hari_ini',hari,
    'paling_cepat',hari + case when hrd.jadwal_versi_pada(outlet,hari) is null then 0 else 1 end, 'boleh_ubah',peran in ('owner','manager','hrd'), 'outlet_id',outlet,
    'outlet', (select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'nama',o.nama) order by o.id),'[]'::jsonb)
      from hrd.outlet o where o.aktif and o.id<>'HO'),
    'versi', (select jsonb_build_object('id',v.id,'berlaku_mulai',v.berlaku_mulai)
      from hrd.jadwal_outlet_versi v where v.id=versi),
    'versi_berikutnya', hrd.jadwal_tanggal_berikutnya(outlet,tanggal_draf),
    'versi_berikutnya_id', hrd.jadwal_versi_pada(outlet,hrd.jadwal_tanggal_berikutnya(outlet,tanggal_draf)),
    'revisi', hrd.jadwal_revisi_outlet(outlet),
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


create or replace function public.hrd_jadwal_lintas(p_outlet text, p_mulai date) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not coalesce(public.peran_saya()::text in ('owner','manager','hrd'),false) then
    raise exception using errcode='42501',message='AKSES_DITOLAK';
  end if;
  return (with revisi as (
    select v.id,v.outlet_id,v.berlaku_mulai
    from hrd.jadwal_versi_sah v join hrd.outlet o on o.id=v.outlet_id and o.aktif
    where v.outlet_id<>p_outlet and v.outlet_id<>'HO'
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


create or replace function public.hrd_jadwal_riwayat(p_outlet text, p_versi bigint default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  hari date := hrd.hari_pengaturan_jadwal();
  revisi bigint;
  aktif bigint;
begin
  perform hrd.periksa(array['owner','manager','hrd']::public.peran[]);
  if p_versi is not null then
    return (select jsonb_build_object(
      'id',v.id,'berlaku_mulai',v.berlaku_mulai,'anggota',hrd.jadwal_snapshot(v.id)
    ) from hrd.jadwal_outlet_versi v where v.id=p_versi and v.outlet_id=p_outlet);
  end if;
  revisi := hrd.jadwal_revisi_outlet(p_outlet);
  aktif := hrd.jadwal_versi_pada(p_outlet,hari);
  return (select coalesce(jsonb_agg(jsonb_build_object(
    'id',v.id,'berlaku_mulai',v.berlaku_mulai,'peran_penyimpan',v.peran_penyimpan,
    'disimpan_pada',v.disimpan_pada,'perubahan',v.perubahan,'alasan',v.alasan,
    'diganti',s.id is null and v.dibatalkan_pada is null,
    'status',case when v.dibatalkan_pada is not null then 'Dibatalkan'
      when s.id is null then 'Diganti' when v.id=aktif then 'Aktif'
      when v.berlaku_mulai>hari then 'Direncanakan' else 'Berakhir' end,
    'revisi',revisi,'dibatalkan_pada',v.dibatalkan_pada,'peran_pembatal',v.peran_pembatal,
    'alasan_pembatalan',v.alasan_pembatalan
  ) order by v.berlaku_mulai desc,v.id desc),'[]'::jsonb)
    from hrd.jadwal_outlet_versi v
    left join hrd.jadwal_versi_sah s on s.id=v.id and s.outlet_id=v.outlet_id
    where v.outlet_id=p_outlet);
end $$;

create or replace function public.hrd_jadwal_simpan(data jsonb) returns bigint
language plpgsql security definer set search_path='' as $$
declare
  peran text := public.peran_saya()::text;
  outlet text := data->>'outlet_id';
  berlaku date;
  alasan text := btrim(coalesce(data->>'alasan',''));
  anggota jsonb := data->'anggota';
  versi_lama bigint;
  hari date;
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
  if length(alasan) not between 1 and 480 then raise exception 'Isi alasan perubahan hingga 480 karakter.'; end if;
  if jsonb_typeof(anggota) is distinct from 'array' then raise exception 'Isi daftar anggota jadwal.'; end if;
  if exists (select from jsonb_array_elements(anggota) a
    where length(btrim(coalesce(a->>'id',''))) not between 1 and 40 or coalesce(a->>'pola','') !~ '^[01]{7}$') then
    raise exception 'Isi Masuk atau Libur untuk ketujuh hari setiap anggota.';
  end if;

  perform pg_advisory_xact_lock(4900,hashtext(outlet));
  hari := (clock_timestamp() at time zone 'Asia/Jakarta')::date;
  if hrd.jadwal_revisi_outlet(outlet) is distinct from (data->>'revisi')::bigint then
    raise exception 'Jadwal sudah diubah. Muat ulang sebelum menyimpan.';
  end if;
  if berlaku<hari then raise exception 'Tanggal berlaku paling awal adalah hari ini.'; end if;
  if berlaku=hari and hrd.jadwal_versi_pada(outlet,hari) is not null then
    raise exception 'Revisi jadwal aktif paling cepat besok WIB.';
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


create function public.hrd_p86_jadwal_batal(p_outlet text,p_versi bigint,p_revisi bigint,p_alasan text) returns void
language plpgsql security definer set search_path='' as $$
declare
  hari date;
  mulai date;
  alasan_bersih text := regexp_replace(coalesce(p_alasan,''),'^[[:space:]]+|[[:space:]]+$','','g');
  pelaku uuid := auth.uid();
  peran public.peran := public.peran_saya();
begin
  perform hrd.periksa(array['owner','manager','hrd']::public.peran[]);
  if length(alasan_bersih) not between 1 and 240 then raise exception 'Isi alasan pembatalan hingga 240 karakter.'; end if;

  perform pg_advisory_xact_lock(4900,hashtext(p_outlet));
  hari := (clock_timestamp() at time zone 'Asia/Jakarta')::date;
  if p_revisi is null or hrd.jadwal_revisi_outlet(p_outlet) is distinct from p_revisi then
    raise exception 'Jadwal sudah diubah. Muat ulang sebelum membatalkan.';
  end if;
  select v.berlaku_mulai into mulai from hrd.jadwal_versi_sah v
  join hrd.outlet o on o.id=v.outlet_id and o.aktif and o.id<>'HO'
  where v.id=p_versi and v.outlet_id=p_outlet;
  if not found or mulai<=hari then
    raise exception 'Hanya rencana yang berlaku setelah hari ini WIB yang dapat dibatalkan.';
  end if;

  update hrd.jadwal_outlet_versi v set
    dibatalkan_pada=clock_timestamp(),dibatalkan_oleh=pelaku,peran_pembatal=peran::text,
    alasan_pembatalan=alasan_bersih,revisi_pembatalan=nextval('hrd.jadwal_outlet_versi_id_seq')
  where v.id=p_versi and v.outlet_id=p_outlet;
end $$;

revoke all on function hrd.jadwal_revisi_outlet(text),hrd.p86_celah_jadwal(date),
  public.hrd_p86_jadwal_batal(text,bigint,bigint,text) from public,anon,authenticated;
grant execute on function public.hrd_p86_jadwal_batal(text,bigint,bigint,text) to authenticated;
